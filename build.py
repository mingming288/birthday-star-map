"""Build a static birthday card maker from its bundled, local dependencies."""
import argparse
import base64
import gzip
import json
import mimetypes
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent
SOURCE = ROOT / "src"
HAND = ROOT / "vendor" / "hand"
OUTPUT = ROOT / "dist"
HAND_FILES = (
    "vision_bundle.mjs",
    "wasm/vision_wasm_internal.js",
    "wasm/vision_wasm_internal.wasm",
    "wasm/vision_wasm_nosimd_internal.js",
    "wasm/vision_wasm_nosimd_internal.wasm",
    "hand_landmarker.task",
)


def encoded(data):
    return base64.b64encode(data).decode("ascii")


def inline_image(match):
    path = SOURCE / match["file"]
    mime = mimetypes.guess_type(path.name)[0]
    return f'url("data:{mime};base64,{encoded(path.read_bytes())}")'


def inline_script(match):
    name = match["file"]
    path = (ROOT if name.startswith("vendor/") else SOURCE) / name
    script = re.sub(r"</script", r"<\\/script", path.read_text(encoding="utf-8"), flags=re.I)
    return f"<script>{script}</script>"


def build(offline):
    OUTPUT.mkdir(exist_ok=True)
    page = (SOURCE / "page.template.html").read_text(encoding="utf-8")
    css = (SOURCE / "style.css").read_text(encoding="utf-8")
    css = re.sub(r"""url\(["']?(?P<file>assets/[\w.-]+)["']?\)""", inline_image, css)
    page = page.replace('<link rel="stylesheet" href="style.css">', f"<style>{css}</style>")
    page = re.sub(r'<script src="(?P<file>[^"]+)"></script>', inline_script, page)

    bundle = {}
    for name in HAND_FILES:
        path = HAND / name
        bundle[path.name] = encoded(gzip.compress(path.read_bytes(), compresslevel=8, mtime=0))
    assets = json.dumps(bundle, separators=(",", ":"))

    licenses = ("LICENSE", "THIRD_PARTY.md", "vendor/three.LICENSE", "vendor/hand/LICENSE")
    credits = "\n\n".join((ROOT / file).read_text(encoding="utf-8") for file in licenses)
    marker = "<!-- offline runtime -->"
    assert page.count(marker) == 1, "Missing runtime slot in template"
    page = page.replace(marker, marker + '\n<script type="text/plain" id="licenses">' + credits + "</script>")
    slot = '<script id="hand-assets" type="application/json"'
    (OUTPUT / "hand-assets.json").write_text(assets, encoding="utf-8")
    (OUTPUT / "index.html").write_text(
        page.replace(marker, slot + ' data-url="hand-assets.json"></script>'), encoding="utf-8"
    )
    print("Static site: dist/index.html + dist/hand-assets.json")
    if offline:
        (OUTPUT / "birthday-star-map.html").write_text(
            page.replace(marker, slot + ">" + assets + "</script>"), encoding="utf-8"
        )
        print("Standalone edition: dist/birthday-star-map.html")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--offline", action="store_true", help="Also generate a standalone HTML file")
    build(parser.parse_args().offline)
