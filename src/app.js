"use strict";
const $ = (id) => document.getElementById(id);
const downloadGift = makeGiftExporter();
const embedded = JSON.parse($("gift-data").textContent);
const today = new Date();
const localDate = [
  today.getFullYear(),
  String(today.getMonth() + 1).padStart(2, "0"),
  String(today.getDate()).padStart(2, "0"),
].join("-");
const defaults = {
  name: "",
  age: null,
  date: localDate,
  wish: "愿新的一岁，平安喜乐，眼里有光。",
};
let draft = null;
if (!embedded)
  try {
    draft = JSON.parse(localStorage.getItem("chapter-star-config"));
  } catch {}
let config = { ...defaults, ...(embedded?.config || draft) };
let configured = Boolean(embedded || draft);
const examples = wishCards();
let photos = embedded?.photos?.length ? embedded.photos : examples;
let customUrls = [],
  selection = -1,
  photoEls = [],
  projected = [],
  rotation = 0,
  drag = null,
  handTarget = null;
let stage = 0,
  elapsed = 0,
  word = "",
  manual = false,
  armed = false,
  opening = false,
  wished = false,
  transitionTimer = 0;
let mx = 0,
  my = 0,
  angleVelocity = 0,
  clock = 0,
  noticeTimer,
  restoreExample = false,
  saving = false,
  photoRevision = 0;
const titles = [
  "星空序曲",
  "星轨倒计时",
  "年龄跃迁",
  "生日礼盒",
  "烛光许愿",
  "照片星空",
  "生日尾声",
];
const codes = [
  "PROLOGUE",
  "STAGE 01",
  "STAGE 02",
  "STAGE 03",
  "STAGE 04",
  "STAGE 05",
  "EPILOGUE",
];
const sky = new BirthdaySky($("space")),
  models = new Keepsakes($("objects"));
const icons = {
  hand: '<path d="M8 13V6a1.4 1.4 0 0 1 2.8 0v5-7a1.4 1.4 0 0 1 2.8 0v7-6a1.4 1.4 0 0 1 2.8 0v7-4a1.4 1.4 0 0 1 2.8 0v6c0 4.5-2.2 7-6 7h-1c-2.1 0-3.6-.9-4.9-2.9L4 12.8c-.9-1.6 1-3.1 2.3-1.8z"/>',
  music:
    '<path d="M9 17V6l11-2v11M9 9l11-2"/><ellipse cx="6" cy="17.5" rx="3" ry="2.5"/><ellipse cx="17" cy="15.5" rx="3" ry="2.5"/>',
  sliders:
    '<path d="M3 7h9m5 0h4M3 17h3m5 0h10"/><circle cx="14.5" cy="7" r="2.5"/><circle cx="8.5" cy="17" r="2.5"/>',
  full: '<path d="M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5"/>',
};
document
  .querySelectorAll("[data-icon]")
  .forEach(
    (i) =>
      (i.innerHTML =
        '<svg viewBox="0 0 24 24" aria-hidden="true">' + icons[i.dataset.icon] + "</svg>"),
  );
function announce(msg) {
  $("notice").textContent = msg;
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => ($("notice").textContent = ""), 4400);
}
function ordinal(n) {
  return (
    n + (n % 100 >= 11 && n % 100 <= 13 ? "th" : { 1: "st", 2: "nd", 3: "rd" }[n % 10] || "th")
  );
}
function personalize() {
  const age = config.age;
  const name = config.name;
  $("intro").querySelector("h1 i").textContent = age ? "Chapter" : "Birthday";
  $("ending").querySelector("h1").firstChild.textContent = age ? "CHAPTER " : "HAPPY ";
  document.querySelector(".brand small").firstChild.textContent = age
    ? "CHAPTER "
    : "BIRTHDAY SKY";
  document.querySelectorAll(".age").forEach((n) => (n.textContent = age ?? ""));
  if (!age) $("ending").querySelector(".age").textContent = "BIRTHDAY";
  document
    .querySelectorAll(".date")
    .forEach(
      (n) =>
        (n.textContent = new Date(config.date + "T12:00:00")
          .toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })
          .toUpperCase()),
    );
  $("dedication").textContent = configured
    ? (name ? name + "的" : "送给你的") + (age ? " " + age + " 岁" : "") + "生日星图"
    : "把照片和祝福，装进一片生日星空。";
  $("cakeCopy").querySelector("h2").textContent =
    (name ? "祝" + name : "祝你") + (age ? " " + age + " 岁" : "") + "生日快乐";
  $("ageCopy").querySelector(".age-caption").textContent = age
    ? age + (age === 1 ? " YEAR OLD" : " YEARS OLD") + "　·　CHAPTER " + age
    : "愿新的一岁，闪闪发光";
  $("ending").querySelector(".birthday").textContent = age
    ? "Happy " + ordinal(age) + " Birthday"
    : name
      ? "生日快乐，" + name
      : "生日快乐";
  $("ending").querySelector(".wish").textContent = config.wish;
  document.title = name ? name + "的生日星图" : "生日星图";
  titles[2] = age ? "年龄跃迁" : "生日星愿";
  const ageTab = $("chapters").children[2];
  ageTab.title = titles[2];
  ageTab.setAttribute("aria-label", titles[2]);
  $("create").hidden = configured;
  $("start").textContent = configured ? "✧ 点亮星空" : "预览效果 →";
  $("start").className = configured ? "primary" : "ghost";
}
function action(hint, button) {
  $("hint").textContent = hint;
  $("advance").hidden = !button;
  $("advance").textContent = button || "";
  $("action").hidden = !hint && !button;
}
function setWord(w) {
  w = String(w);
  if (word !== w) {
    word = w;
    sky.form(w);
    $("live").textContent = w;
  }
}
function enter(n, { byHand = false } = {}) {
  clearTimeout(transitionTimer);
  closePhoto();
  stage = n;
  elapsed = 0;
  armed = false;
  opening = false;
  wished = false;
  manual = byHand;
  word = "";
  sky.clearWord();
  sky.stage = n;
  models.stage(n);
  $("sky").dataset.stage = n;
  for (const [id, s] of [
    ["intro", 0],
    ["ageCopy", 2],
    ["cakeCopy", 4],
    ["poems", 4],
    ["album", 5],
    ["ending", 6],
  ])
    $(id).hidden = n !== s;
  $("stageName").textContent = titles[n];
  $("stageNum").textContent = codes[n];
  $("live").textContent = titles[n];
  [...$("chapters").children].forEach((b, i) => {
    if (i === n) b.setAttribute("aria-current", "step");
    else b.removeAttribute("aria-current");
  });
  action("", "");
  if (n === 1) {
    setWord(3);
    action(manual ? "举起两根手指，继续倒数" : "星轨正在倒数", manual ? "继续倒数" : "");
  }
  if (n === 2) {
    setWord(config.age ? Math.max(0, config.age - 1) : "✦");
    action("张开手掌，翻开新的一岁", "前往礼盒 →");
  }
  if (n === 3) action("握拳，再张开手掌拆开礼盒", "拆开礼物 ✧");
  if (n === 4) action("闭上眼许个愿，再捏合指尖熄灭烛光", "许愿熄灯 ✧");
  if (n === 5) {
    buildAlbum();
    action("拖动探索 · 点击或捏合看大图 · V 手势进入尾声", "前往尾声 →");
  }
}
function countdown() {
  if (word === "3") {
    setWord(2);
    tone(554, 0.28);
    action(manual ? "举起一根食指" : "星轨正在倒数", manual ? "继续倒数" : "");
  } else if (word === "2") {
    setWord(1);
    tone(659, 0.28);
    action(manual ? "正在开启新的一岁" : "星轨正在倒数", "");
    transitionTimer = setTimeout(() => {
      if (stage === 1) enter(2);
    }, 1000);
  }
}
function openGift() {
  if (opening) return;
  opening = true;
  models.open();
  sky.burst();
  tone(784, 0.9);
  action("礼物正在展开", "");
  transitionTimer = setTimeout(() => enter(4), 1200);
}
function makeWish() {
  if (wished) return;
  wished = true;
  models.wish();
  sky.burst();
  tone(988, 1.1);
  action("愿望已收藏 · 张开手掌进入相册", "进入照片星空 →");
}
function advance() {
  if (stage === 0 || stage === 6) {
    enter(1);
    tone(440, 0.5);
  } else if (stage === 1) countdown();
  else if (stage === 2) enter(3);
  else if (stage === 3) openGift();
  else if (stage === 4) {
    if (wished) enter(5);
    else makeWish();
  } else if (stage === 5) enter(6);
}
titles.forEach((title, i) => {
  const b = document.createElement("button");
  b.title = title;
  b.setAttribute("aria-label", title);
  b.onclick = () => enter(i);
  $("chapters").append(b);
});
const poems = [
  "岁岁常欢愉",
  "奔赴下一场山海",
  "自由且闪耀",
  "所念皆星河",
  "愿你永远热烈自由",
  "万事皆胜意",
  "永远保持好奇",
  "Make a Wish",
];
[
  [12, 34],
  [8, 53],
  [20, 66],
  [76, 33],
  [75, 43],
  [83, 60],
  [69, 71],
  [14, 74],
].forEach(([x, y], i) => {
  const p = document.createElement("span");
  p.className = "poem";
  p.style.left = x + "%";
  p.style.top = y + "%";
  p.textContent = poems[i];
  $("poems").append(p);
});
$("start").onclick = advance;
$("advance").onclick = advance;
$("replay").onclick = () => enter(0);
function buildAlbum() {
  $("album").replaceChildren();
  projected = [];
  photoEls = photos.map((p, i) => {
    const b = document.createElement("button");
    b.className = "memory";
    b.setAttribute("aria-label", "查看" + p.title);
    const img = document.createElement("img");
    img.src = p.src;
    img.alt = p.title;
    img.draggable = false;
    b.append(img);
    b.onclick = (e) => {
      if (performance.now() - lastDrag > 180 || e.detail === 0) openPhoto(i);
    };
    $("album").append(b);
    return b;
  });
  layoutAlbum();
}
function layoutAlbum() {
  const w = innerWidth,
    h = innerHeight,
    rx = Math.min(w * 0.36, h * 0.7),
    ry = Math.min(h * 0.26, w * 0.34);
  projected = photoEls.map((b, i) => {
    const lat = photos.length === 1 ? 0 : Math.asin(1 - (2 * (i + 0.5)) / photos.length),
      angle = i * 2.399963 + rotation;
    const z = Math.cos(angle) * Math.cos(lat),
      perspective = 1 / (1 - z * 0.29),
      x = rx * Math.sin(angle) * Math.cos(lat) * perspective,
      y = (-Math.sin(lat) * ry + Math.sin(angle + 0.3) * ry * 0.16) * perspective;
    const img = b.firstChild,
      aspect = img.naturalWidth / (img.naturalHeight || 1) || 0.78;
    const size = Math.min(w * 0.21, h * 0.205) * (0.74 + 0.25 * z);
    b.style.width = size * Math.min(1.25, aspect) + "px";
    b.style.height = size * Math.min(1.25, 1 / aspect) + "px";
    b.style.zIndex = Math.round(100 + 40 * z);
    b.style.opacity = 0.72 + (0.28 * (z + 1)) / 2;
    b.style.transform =
      "translate(-50%,-50%) translate(" +
      x.toFixed(1) +
      "px," +
      y.toFixed(1) +
      "px) perspective(650px) rotateY(" +
      -Math.sin(angle) * 54 +
      "deg) rotateZ(" +
      -Math.sin(angle) * 3 +
      "deg)";
    return { x: w * 0.5 + x, y: h * 0.49 + y, z };
  });
}
function openPhoto(i) {
  if (stage !== 5 || i < 0 || i >= photos.length) return;
  selection = i;
  const p = photos[i],
    srcImage = photoEls[i].firstChild;
  const image = $("focus").querySelector("img");
  image.style.setProperty(
    "--ratio",
    srcImage.naturalWidth / (srcImage.naturalHeight || 1) || 1,
  );
  image.onload = () =>
    image.style.setProperty("--ratio", image.naturalWidth / image.naturalHeight || 1);
  image.src = p.src;
  $("focus").querySelector("img").alt = p.title;
  $("focus").querySelector("figcaption").textContent =
    p.title +
    "　·　" +
    String(i + 1).padStart(2, "0") +
    " / " +
    String(photos.length).padStart(2, "0");
  $("focus").hidden = false;
  $("action").hidden = true;
  $("album").inert = true;
  $("closePhoto").focus({ preventScroll: true });
  tone(880, 0.24);
}
function closePhoto() {
  const prev = selection;
  selection = -1;
  $("focus").hidden = true;
  $("album").inert = false;
  if (stage === 5) {
    $("action").hidden = false;
    if (prev >= 0) photoEls[prev]?.focus({ preventScroll: true });
  }
}
function nextPhoto(delta) {
  openPhoto((selection + photos.length + delta) % photos.length);
}
$("closePhoto").onclick = closePhoto;
$("prevPhoto").onclick = () => nextPhoto(-1);
$("nextPhoto").onclick = () => nextPhoto(1);
$("focus").onclick = (e) => {
  if (e.target === $("focus")) closePhoto();
};
let lastDrag = -1000;
$("album").onpointerdown = (e) => {
  drag = { x: e.clientX, previous: e.clientX, moved: false };
  angleVelocity = 0;
};
window.addEventListener("pointermove", (e) => {
  if (!hand.active) {
    mx = (e.clientX / innerWidth) * 2 - 1;
    my = (e.clientY / innerHeight) * 2 - 1;
  }
  if (drag) {
    if (Math.abs(e.clientX - drag.x) > 5) drag.moved = true;
    if (drag.moved) {
      const dx = e.clientX - drag.previous;
      rotation += (dx / innerWidth) * 4;
      angleVelocity = (dx / innerWidth) * 45;
    }
    drag.previous = e.clientX;
  }
});
function endDrag() {
  if (drag?.moved) lastDrag = performance.now();
  drag = null;
}
window.addEventListener("pointerup", endDrag);
window.addEventListener("pointercancel", endDrag);
const poseNames = {
  pinch: "指尖捏合",
  open: "手掌张开",
  fist: "握拳",
  one: "一指",
  two: "两指",
  three: "三指",
  other: "识别中",
  lost: "等待手掌",
};
const cursorDisplay = { x: 0, y: 0, lastSample: 0 };
function displayFingertip(x, y) {
  const cursor = $("cursor");
  if ($("panel").open) {
    cursor.hidden = true;
    return;
  }
  if (x === null) {
    if (performance.now() - cursorDisplay.lastSample > 200) cursor.hidden = true;
    return;
  }
  const now = performance.now(),
    gap = now - cursorDisplay.lastSample;
  cursorDisplay.lastSample = now;
  const px = Math.max(17, Math.min(innerWidth - 17, x * innerWidth)),
    py = Math.max(17, Math.min(innerHeight - 17, y * innerHeight));
  let duration = 0;
  if (cursor.hidden || gap > 250) {
    cursorDisplay.x = px;
    cursorDisplay.y = py;
  } else {
    const dx = px - cursorDisplay.x,
      dy = py - cursorDisplay.y;
    const distance = Math.hypot(dx, dy);
    if (distance <= 1.4) return;
    // Damp tiny corrections. A deliberate movement reaches the measured point.
    const gain = Math.min(1, 0.46 + distance / 15);
    cursorDisplay.x += dx * gain;
    cursorDisplay.y += dy * gain;
    const speed = distance / Math.max(1, gap);
    duration = Math.min(85, Math.max(30, gap * (0.98 - 0.47 * Math.min(speed, 1))));
  }
  cursor.style.transitionDuration = duration + "ms";
  cursor.style.left = cursorDisplay.x + "px";
  cursor.style.top = cursorDisplay.y + "px";
  cursor.hidden = false;
}
function handMove(x, y, pose) {
  $("gestureName").textContent = poseNames[pose];
  displayFingertip(x, y);
  if (x === null) {
    handTarget = null;
    photoEls.forEach((b) => b.classList.remove("target"));
    return;
  }
  mx = x * 2 - 1;
  my = y * 2 - 1;
  if (stage === 5 && selection < 0) {
    const px = x * innerWidth,
      py = y * innerHeight;
    const distances = projected.map((p) => Math.hypot(px - p.x, py - p.y) - p.z * 9);
    handTarget = distances.indexOf(Math.min(...distances));
    photoEls.forEach((b, i) => b.classList.toggle("target", i === handTarget));
  }
}
function handPose(p) {
  if ($("panel").open) return;
  if (stage === 0 && (p === "three" || p === "ok")) {
    enter(1, { byHand: true });
    tone(440, 0.4);
  } else if (
    stage === 1 &&
    manual &&
    ((word === "3" && p === "two") || (word === "2" && p === "one"))
  )
    countdown();
  else if (stage === 2 && p === "open" && elapsed > 0.9) enter(3);
  else if (stage === 3 && p === "fist") {
    armed = true;
    action("现在张开手掌，打开礼盒", "拆开礼物 ✧");
  } else if (stage === 3 && p === "open" && armed) openGift();
  else if (stage === 4 && (p === "pinch" || p === "ok")) makeWish();
  else if (stage === 4 && p === "open" && wished) enter(5);
  else if (stage === 5) {
    if (p === "two" && selection < 0) enter(6);
    else if (selection >= 0 && p === "open") closePhoto();
    else if (selection < 0 && (p === "pinch" || p === "ok") && handTarget !== null)
      openPhoto(handTarget);
  } else if (stage === 6 && p === "fist") enter(0);
}
const hand = new HandInput($("feed"), handMove, handPose, (on) => {
  $("hand").setAttribute("aria-pressed", on);
  $("camera").hidden = !on;
  $("gestureName").textContent = "等待手掌";
  $("cursor").hidden = true;
  handTarget = null;
  if (!on) photoEls.forEach((b) => b.classList.remove("target"));
});
hand.onPreview = () => {
  $("camera").hidden = false;
  $("gestureName").textContent = "加载手势识别中…";
};
hand.onError = announce;
$("hand").onclick = async () => {
  if (hand.active) {
    hand.stop();
    return;
  }
  $("hand").disabled = true;
  $("hand").querySelector("span").textContent = "载入中";
  try {
    await hand.start();
    announce(stage === 0 ? "举起三根手指，开始星轨倒计时。" : "手势已开启。");
  } catch (e) {
    announce(e.message);
  } finally {
    $("hand").disabled = false;
    $("hand").querySelector("span").textContent = "手势";
  }
};
let ac = null,
  music = false,
  beatTimer,
  beat = 0;
function tone(hz, len = 0.6, at = 0, volume = 0.09) {
  if (!music || !ac) return;
  const t = ac.currentTime + at,
    o = ac.createOscillator(),
    g = ac.createGain();
  o.type = "sine";
  o.frequency.value = hz;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(volume, t + 0.025);
  g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g).connect(ac.destination);
  o.start(t);
  o.stop(t + len + 0.01);
}
const tune = [
  [67, 1],
  [67, 0.5],
  [69, 1.5],
  [67, 1.5],
  [72, 1.5],
  [71, 3],
  [67, 1],
  [67, 0.5],
  [69, 1.5],
  [67, 1.5],
  [74, 1.5],
  [72, 3],
  [67, 1],
  [67, 0.5],
  [79, 1.5],
  [76, 1.5],
  [72, 1.5],
  [71, 1.5],
  [69, 2.6],
  [77, 1],
  [77, 0.5],
  [76, 1.5],
  [72, 1.5],
  [74, 1.5],
  [72, 4.5],
];
function playBeat() {
  if (!music) return;
  const [note, duration] = tune[beat];
  tone(440 * 2 ** ((note - 69) / 12), 1.8, 0, 0.065);
  if ([0, 6, 12, 19].includes(beat)) {
    const root = beat === 6 ? 196 : 130.81;
    tone(root, 3.4, 0.03, 0.046);
    tone(root * 1.5, 2.8, 0.24, 0.032);
  }
  beat = (beat + 1) % tune.length;
  beatTimer = setTimeout(playBeat, duration * 410);
}
$("sound").onclick = async () => {
  if (music) {
    music = false;
    clearTimeout(beatTimer);
    await ac.suspend();
  } else {
    try {
      ac ??= new (window.AudioContext || window.webkitAudioContext)();
      await ac.resume();
      music = true;
      playBeat();
    } catch {
      announce("当前浏览器无法播放音乐");
    }
  }
  $("sound").setAttribute("aria-pressed", music);
  $("sound").title = music ? "关闭音乐" : "开启音乐";
};
$("full").onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    announce("当前浏览器未提供网页全屏，可使用窗口的全屏按钮。");
  }
};
function openPanel(edit) {
  if ($("panel").open) return;
  $("panelTitle").textContent = edit ? "编辑生日星图" : "操作说明";
  $("editBody").hidden = !edit;
  $("helpBody").hidden = edit;
  $("cursor").hidden = true;
  if (edit) {
    $("preview").textContent = embedded ? "预览修改" : "保存并预览";
    $("person").value = config.name;
    $("years").value = config.age;
    $("dateInput").value = config.date;
    $("wishInput").value = config.wish;
    $("files").value = "";
    restoreExample = false;
    fileLabel();
  }
  $("panel").showModal();
}
function fileLabel() {
  const count = $("files").files.length;
  $("fileInfo").textContent = count
    ? "已选 " + count + " 张照片，保存后替换相册。"
    : restoreExample || photos === examples
      ? "未选照片时，相册展示六张星空祝福卡。"
      : "当前相册共 " + photos.length + " 张照片。";
}
$("create").onclick = () => openPanel(true);
$("settings").onclick = () => openPanel(true);
$("help").onclick = () => openPanel(false);
$("dismiss").onclick = () => $("panel").close();
$("panel").addEventListener("click", (e) => {
  if (e.target === $("panel")) {
    const r = $("panel").getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
      $("panel").close();
  }
});
$("files").onchange = () => {
  restoreExample = false;
  fileLabel();
};
$("resetAlbum").onclick = () => {
  restoreExample = true;
  $("files").value = "";
  fileLabel();
};
async function database() {
  return new Promise((resolve, reject) => {
    const r = indexedDB.open("chapter-birthday-album", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("album");
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
}
async function albumStore(write, items) {
  const db = await database();
  return new Promise((resolve, reject) => {
    const tx = db.transaction("album", write ? "readwrite" : "readonly"),
      s = tx.objectStore("album"),
      req = write ? s.put(items, "photos") : s.get("photos");
    tx.oncomplete = () => {
      db.close();
      resolve(req.result);
    };
    tx.onabort = tx.onerror = () => {
      db.close();
      reject(tx.error);
    };
  });
}
function setPhotos(items) {
  for (const u of customUrls) URL.revokeObjectURL(u);
  customUrls = [];
  photos = items?.length
    ? items.map((p) => {
        const src = URL.createObjectURL(p.blob);
        customUrls.push(src);
        return { src, title: p.title };
      })
    : examples;
  closePhoto();
  if (stage === 5) buildAlbum();
}
async function resizePhoto(file) {
  const url = URL.createObjectURL(file),
    img = new Image();
  try {
    img.src = url;
    await img.decode();
    const ratio = Math.min(1, 1600 / Math.max(img.width, img.height)),
      c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(img.width * ratio));
    c.height = Math.max(1, Math.round(img.height * ratio));
    const g = c.getContext("2d");
    g.fillStyle = "#f1ebdf";
    g.fillRect(0, 0, c.width, c.height);
    g.drawImage(img, 0, 0, c.width, c.height);
    const blob = await new Promise((ok, fail) =>
      c.toBlob((b) => (b ? ok(b) : fail(Error("照片处理失败"))), "image/jpeg", 0.87),
    );
    return { title: file.name.replace(/\.[^.]+$/, ""), blob };
  } finally {
    URL.revokeObjectURL(url);
  }
}
$("blank").onclick = async () => {
  try {
    await downloadGift(null, "生日星图连续跟手版.html");
  } catch {
    announce("下载失败，请检查网络后重试。");
  }
};
async function portablePhotos() {
  if (photos === examples) return [];
  const result = [];
  for (const p of photos) {
    const src = p.src.startsWith("data:")
      ? p.src
      : await asDataURL(await (await fetch(p.src)).blob());
    result.push({ title: p.title, src });
  }
  return result;
}
$("editForm").onsubmit = async (e) => {
  e.preventDefault();
  if (saving || $("editBody").hidden) return;
  const exporting = e.submitter === $("export"),
    name = $("person").value.trim();
  const next = {
    name,
    age: $("years").value === "" ? null : Number($("years").value),
    date: $("dateInput").value,
    wish: $("wishInput").value.trim(),
  };
  if (!next.wish) {
    $("fileInfo").textContent = "请填写一句生日寄语。";
    return;
  }
  const files = Array.from($("files").files),
    replaceAlbum = restoreExample || files.length > 0;
  let sessionOnly = false;
  saving = true;
  $("preview").disabled = $("export").disabled = true;
  try {
    await albumReady;
    if (replaceAlbum) {
      const items = [];
      for (const file of files) items.push(await resizePhoto(file));
      if (!embedded)
        try {
          await albumStore(true, items);
        } catch {
          sessionOnly = true;
        }
      photoRevision++;
      setPhotos(items);
    }
    config = next;
    configured = true;
    if (!embedded)
      try {
        localStorage.setItem("chapter-star-config", JSON.stringify(config));
      } catch {
        sessionOnly = true;
      }
    personalize();
    enter(0);
    if (exporting) {
      const filename = (name || "送给你").replace(/[<>:"/\\|?*\x00-\x1f]/g, "_");
      await downloadGift(
        { config, photos: await portablePhotos() },
        "生日星图－" + filename + ".html",
      );
    }
    $("panel").close();
    announce(
      exporting
        ? "生日礼物已生成，请把下载的 HTML 文件发给朋友。"
        : sessionOnly
          ? "本次预览已更新。请导出礼物以保留这份作品。"
          : "生日星图已准备好。",
    );
  } catch {
    $("fileInfo").textContent = "生成失败。请检查照片是否可以打开，再重试。";
  } finally {
    saving = false;
    $("preview").disabled = $("export").disabled = false;
  }
};
document.addEventListener("keydown", (e) => {
  if ($("panel").open || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === "Escape" && selection >= 0) {
    closePhoto();
    return;
  }
  if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
    e.preventDefault();
    const d = e.key === "ArrowLeft" ? -1 : 1;
    if (selection >= 0) nextPhoto(d);
    else enter(Math.min(6, Math.max(0, stage + d)));
    return;
  }
  if (e.code === "Space" && !e.repeat) {
    if (e.target instanceof HTMLButtonElement) return;
    e.preventDefault();
    if (selection >= 0) closePhoto();
    else advance();
  }
});
function frame(now) {
  const dt = Math.min(0.055, (now - (frame.last || now)) / 1000);
  frame.last = now;
  clock += dt;
  elapsed += dt;
  sky.mx += (mx - sky.mx) * 0.045;
  sky.my += (my - sky.my) * 0.045;
  sky.draw(dt);
  models.draw(dt, sky.mx, sky.my);
  if (stage === 1 && !manual) {
    if (elapsed >= 1.15 && word === "3") countdown();
    else if (elapsed >= 2.3 && word === "2") countdown();
  }
  if (stage === 2 && config.age && elapsed > 1.05 && word !== String(config.age)) {
    setWord(config.age);
    sky.burst();
    tone(880, 0.8);
  }
  if (stage === 5 && selection < 0 && !$("panel").open) {
    if (!drag) {
      rotation +=
        dt *
        (0.12 +
          angleVelocity +
          (hand.active && handTarget !== null
            ? Math.sign(mx) * Math.max(0, Math.abs(mx) - 0.34) * 1.9
            : 0));
      angleVelocity *= Math.exp(-dt * 4);
    }
    layoutAlbum();
  }
  requestAnimationFrame(frame);
}
personalize();
enter(0);
const initialRevision = photoRevision;
const albumReady = embedded
  ? Promise.resolve()
  : albumStore(false)
      .then((items) => {
        if (items?.length && initialRevision === photoRevision) setPhotos(items);
      })
      .catch(() => {});
requestAnimationFrame(frame);
