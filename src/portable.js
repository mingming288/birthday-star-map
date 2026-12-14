let hostedHandAssets;
function handAssetText() {
  const slot = document.getElementById("hand-assets");
  if (!slot.dataset.url) return Promise.resolve(slot.textContent);
  if (!hostedHandAssets) {
    hostedHandAssets = fetch(slot.dataset.url)
      .then((response) => {
        if (!response.ok) throw Error("手势资源加载失败，请检查网络后重试。");
        return response.text();
      })
      .catch((error) => {
        hostedHandAssets = null;
        throw error;
      });
  }
  return hostedHandAssets;
}
/* Capture the editor before the first scene is drawn. Each download starts clean. */
function makeGiftExporter() {
  const root = document.documentElement.cloneNode(true);
  const slot = root.querySelector("#gift-data");
  slot.textContent = "__BIRTHDAY_PAYLOAD__";
  const runtime = root.querySelector("#hand-assets");
  const external = Boolean(runtime.dataset.url);
  if (external) {
    delete runtime.dataset.url;
    runtime.textContent = "__OFFLINE_HAND_ASSETS__";
  }
  const html = "<!doctype html>\n" + root.outerHTML;
  const offset = html.indexOf("__BIRTHDAY_PAYLOAD__");
  const head = html.slice(0, offset),
    tail = html.slice(offset + "__BIRTHDAY_PAYLOAD__".length);
  return async function downloadGift(payload, filename) {
    const json = JSON.stringify(payload).replace(/</g, "\\u003c");
    const file = new Blob(
      [
        head,
        json,
        external ? tail.replace("__OFFLINE_HAND_ASSETS__", await handAssetText()) : tail,
      ],
      { type: "text/html;charset=utf-8" },
    );
    const url = URL.createObjectURL(file),
      link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  };
}
function asDataURL(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}
async function loadHandModel() {
  const bundle = JSON.parse(await handAssetText());
  if (!window.DecompressionStream)
    throw Error("请使用支持解压手势模型的新版浏览器，或点击画面继续。");
  async function unpack(name, type) {
    const raw = atob(bundle[name]);
    const bytes = Uint8Array.from(raw, (c) => c.charCodeAt(0));
    const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"));
    return new Blob([await new Response(stream).arrayBuffer()], { type });
  }
  const urls = [];
  async function assetURL(name, type) {
    const url = URL.createObjectURL(await unpack(name, type));
    urls.push(url);
    return url;
  }
  try {
    const { HandLandmarker, FilesetResolver } = await import(
      await assetURL("vision_bundle.mjs", "text/javascript")
    );
    const base = (await FilesetResolver.isSimdSupported())
      ? "vision_wasm_internal"
      : "vision_wasm_nosimd_internal";
    const [wasmLoaderPath, wasmBinaryPath, model] = await Promise.all([
      assetURL(base + ".js", "text/javascript"),
      assetURL(base + ".wasm", "application/wasm"),
      unpack("hand_landmarker.task", "application/octet-stream"),
    ]);
    return await HandLandmarker.createFromOptions(
      { wasmLoaderPath, wasmBinaryPath },
      {
        baseOptions: {
          modelAssetBuffer: new Uint8Array(await model.arrayBuffer()),
          delegate: "CPU",
        },
        runningMode: "VIDEO",
        numHands: 1,
        minTrackingConfidence: 0.55,
      },
    );
  } finally {
    urls.forEach((url) => URL.revokeObjectURL(url));
  }
}

// Each card is a little illustrated birthday wish, sized for the floating album.
function wishCards() {
  const cards = [
    [
      "心愿",
      "愿所想，皆有回响。",
      "#613454",
      [
        [0.5, 0.65],
        [0.23, 0.4],
        [0.29, 0.32],
        [0.4, 0.31],
        [0.5, 0.39],
        [0.6, 0.31],
        [0.72, 0.32],
        [0.77, 0.4],
        [0.5, 0.65],
      ],
    ],
    [
      "扬帆",
      "愿前路，总有好风。",
      "#254c61",
      [
        [0.24, 0.58],
        [0.76, 0.58],
        [0.66, 0.66],
        [0.35, 0.66],
        [0.24, 0.58],
        null,
        [0.49, 0.57],
        [0.49, 0.28],
        [0.7, 0.54],
        [0.49, 0.54],
        null,
        [0.45, 0.38],
        [0.29, 0.54],
        [0.45, 0.54],
      ],
    ],
    [
      "山海",
      "愿所往，皆有风景。",
      "#414860",
      [
        [0.13, 0.63],
        [0.38, 0.37],
        [0.51, 0.51],
        [0.63, 0.32],
        [0.88, 0.63],
        null,
        [0.32, 0.43],
        [0.39, 0.47],
        [0.43, 0.43],
      ],
    ],
    [
      "新芽",
      "愿每一天，有新的生长。",
      "#365548",
      [
        [0.51, 0.68],
        [0.51, 0.48],
        [0.37, 0.39],
        [0.24, 0.4],
        [0.31, 0.51],
        [0.51, 0.54],
        [0.63, 0.39],
        [0.77, 0.35],
        [0.7, 0.49],
        [0.51, 0.54],
      ],
    ],
    [
      "星光",
      "愿你一直，眼里有光。",
      "#4d4265",
      [
        [0.5, 0.27],
        [0.58, 0.42],
        [0.74, 0.44],
        [0.62, 0.55],
        [0.65, 0.69],
        [0.5, 0.61],
        [0.35, 0.69],
        [0.38, 0.55],
        [0.26, 0.44],
        [0.42, 0.42],
        [0.5, 0.27],
      ],
    ],
    [
      "好消息",
      "愿喜悦，如约而至。",
      "#664e3b",
      [
        [0.23, 0.37],
        [0.77, 0.37],
        [0.77, 0.61],
        [0.23, 0.61],
        [0.23, 0.37],
        [0.5, 0.52],
        [0.77, 0.37],
        null,
        [0.23, 0.61],
        [0.41, 0.47],
        null,
        [0.59, 0.47],
        [0.77, 0.61],
      ],
    ],
  ];
  return cards.map(([title, wish, accent, points], index) => {
    const c = document.createElement("canvas");
    c.width = 480;
    c.height = 550;
    const g = c.getContext("2d");
    const bg = g.createRadialGradient(255, 245, 10, 240, 260, 365);
    bg.addColorStop(0, accent);
    bg.addColorStop(1, "#0c1428");
    g.fillStyle = bg;
    g.fillRect(0, 0, 480, 550);
    let seed = 203 + index;
    const rand = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    for (let i = 0; i < 205; i++) {
      const x = rand() * 480,
        y = rand() * 550,
        r = rand() * 1.6;
      g.fillStyle = "rgba(248,235,211," + (0.16 + rand() * 0.57) + ")";
      g.beginPath();
      g.arc(x, y, r, 0, 2 * Math.PI);
      g.fill();
    }
    g.strokeStyle = "#e6cda869";
    g.lineWidth = 1;
    g.strokeRect(18, 18, 444, 514);
    g.lineWidth = 2;
    g.strokeStyle = "#efdab8c4";
    g.beginPath();
    let newLine = true;
    for (const point of points) {
      if (!point) {
        newLine = true;
        continue;
      }
      const [x, y] = point;
      g[newLine ? "moveTo" : "lineTo"](x * 480, y * 550);
      newLine = false;
    }
    g.stroke();
    g.fillStyle = "#ffebbf";
    for (const point of points.filter(Boolean)) {
      g.beginPath();
      g.arc(point[0] * 480, point[1] * 550, 3, 0, Math.PI * 2);
      g.fill();
    }
    g.textAlign = "center";
    g.font = "italic 22px Georgia, serif";
    g.fillText("Birthday wishes", 240, 86);
    g.font = '34px "Songti SC",serif';
    g.fillText(title, 240, 446);
    g.font = '18px "PingFang SC",sans-serif';
    g.fillText(wish, 240, 486);
    return { title, src: c.toDataURL("image/jpeg", 0.89) };
  });
}
