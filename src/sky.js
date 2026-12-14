/* Sky is drawn in logical screen pixels. The dust and star textures are cached. */
class BirthdaySky {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.stage = 0;
    this.time = 0;
    this.particles = [];
    this.bursts = [];
    this.target = null;
    this.orbitAlpha = 1;
    this.mx = 0;
    this.my = 0;
    this.sprites = ["#c4ddff", "#bdb8ff", "#ffe0ae", "#ffffff", "#81acff"].map((color) =>
      this.starSprite(color),
    );
    this.bubbles = Array.from({ length: 17 }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: Math.random(),
      phase: Math.random() * 6,
    }));
    this.twinkles = Array.from({ length: 95 }, () => [
      Math.random(),
      Math.random(),
      Math.random() * 10,
      Math.random(),
    ]);
    this.whorl = [];
    for (let i = 0; i < 2400; i++) {
      const radius = 0.13 + Math.random() * 0.86,
        arm = i % 3;
      const angle = arm * 2.094 + radius * 4.1 + (Math.random() - 0.5) * (0.11 + radius * 0.36);
      this.whorl.push([
        radius * Math.cos(angle),
        radius * Math.sin(angle),
        (Math.random() - 0.5) * (0.035 + 0.12 * radius),
        Math.random(),
      ]);
    }
    this.swirlAlpha = 0;
    this.resize();
    window.addEventListener("resize", () => this.resize());
  }
  starSprite(color) {
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const g = c.getContext("2d");
    const glow = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    glow.addColorStop(0, "#ffffff");
    glow.addColorStop(0.045, "#ffffff");
    glow.addColorStop(0.13, color + "ee");
    glow.addColorStop(0.32, color + "55");
    glow.addColorStop(1, color + "00");
    g.fillStyle = glow;
    g.fillRect(0, 0, 64, 64);
    for (let i = 0; i < 4; i++) {
      g.save();
      g.translate(32, 32);
      g.rotate((i * Math.PI) / 2);
      const beam = g.createLinearGradient(0, 0, 28, 0);
      beam.addColorStop(0, "#fff8");
      beam.addColorStop(1, color + "00");
      g.fillStyle = beam;
      g.beginPath();
      g.moveTo(0, -1.2);
      g.lineTo(30, 0);
      g.lineTo(0, 1.2);
      g.fill();
      g.restore();
    }
    return c;
  }
  resize() {
    this.w = innerWidth;
    this.h = innerHeight;
    this.s = Math.min(this.w, this.h);
    this.dpr = Math.min(devicePixelRatio || 1, 1.6);
    this.canvas.width = this.w * this.dpr;
    this.canvas.height = this.h * this.dpr;
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    const c = (this.field = document.createElement("canvas"));
    c.width = (this.w + 48) * this.dpr;
    c.height = (this.h + 48) * this.dpr;
    const g = c.getContext("2d");
    g.scale(this.dpr, this.dpr);
    let seed = 191211;
    const rand = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    const gaussian = () =>
      Math.sqrt(-2 * Math.log(0.000001 + rand())) * Math.cos(rand() * Math.PI * 2);
    const count = Math.min(30000, (this.w * this.h) / 55 + 4000);
    for (let i = 0; i < count; i++) {
      const x = rand() * (this.w + 48),
        u = x / this.w;
      let y = rand() * (this.h + 48);
      if (i > count * 0.23)
        y =
          this.h *
            (0.57 -
              0.27 * u +
              0.09 * Math.sin(u * 7) +
              gaussian() * (0.045 + 0.06 * Math.sin(u * 3))) +
          24;
      const size = 0.23 + Math.pow(rand(), 4) * 1.3;
      g.globalAlpha = 0.14 + rand() * 0.7;
      g.fillStyle = ["#c3dbff", "#fff1d8", "#a49bd7", "#e7e4ff"][Math.floor(rand() * 4)];
      g.fillRect(x, y, size, size);
      if (size > 1.4 && rand() < 0.12) {
        const d = 4 + rand() * 8;
        g.drawImage(this.sprites[i % 5], x - d / 2, y - d / 2, d, d);
      }
    }
    if (this.target) this.form(this.target, true);
  }
  form(word, instant = false) {
    this.target = word;
    const tex = document.createElement("canvas");
    tex.width = 560;
    tex.height = 340;
    const g = tex.getContext("2d");
    g.fillStyle = "white";
    g.font = 'bold 300px "Times New Roman", serif';
    g.textAlign = "center";
    g.textBaseline = "alphabetic";
    g.fillText(word, 280, 265, 520);
    const data = g.getImageData(0, 0, 560, 340).data,
      points = [];
    for (let y = 0; y < 340; y += 2) {
      for (let x = 0; x < 560; x += 2) {
        if (data[(y * 560 + x) * 4 + 3] > 140) points.push([x, y]);
      }
    }
    const xs = points.map((p) => p[0]),
      ys = points.map((p) => p[1]);
    const left = Math.min(...xs),
      right = Math.max(...xs),
      top = Math.min(...ys),
      bottom = Math.max(...ys);
    const scale = Math.min((this.h * 0.29) / (bottom - top), (this.w * 0.54) / (right - left));
    const centerX = (left + right) / 2,
      centerY = (top + bottom) / 2;
    this.wordHalfWidth = ((right - left) * scale) / 2;
    const old = this.particles;
    this.particles = Array.from({ length: Math.min(5600, points.length) }, (_, i) => {
      const p = points[Math.floor(Math.random() * points.length)],
        dx = (p[0] - centerX + Math.random() * 2) * scale,
        dy = (p[1] - centerY + Math.random() * 2) * scale;
      const a = Math.random() * Math.PI * 2,
        r = this.s * (0.22 + Math.random() * 0.4);
      return {
        x: instant ? dx : (old[i]?.x ?? Math.cos(a) * r),
        y: instant ? dy : (old[i]?.y ?? Math.sin(a) * r),
        dx,
        dy,
        k: 11 + Math.random() * 12,
        r: 0.88 + Math.random() * 1.12,
        hue: i % 5,
      };
    });
  }
  clearWord() {
    this.target = null;
    this.particles = [];
  }
  burst(color = 2) {
    for (let i = 0; i < 350; i++) {
      const a = Math.random() * 6.283,
        r = (0.05 + Math.random() * 0.64) * this.s;
      this.bursts.push({
        x: 0,
        y: 0,
        vx: Math.cos(a) * r,
        vy: Math.sin(a) * r,
        life: 1 + Math.random(),
        color,
      });
    }
  }
  draw(dt) {
    this.time += dt;
    const t = this.time,
      g = this.ctx,
      w = this.w,
      h = this.h,
      s = this.s,
      cx = w * 0.5,
      cy = h * 0.48;
    g.clearRect(0, 0, w, h);
    g.drawImage(this.field, -24 + this.mx * 8, -24 + this.my * 6, w + 48, h + 48);
    for (const [x, y, p, size] of this.twinkles) {
      const a = 0.58 + 0.4 * Math.sin(t * (0.5 + size) + p);
      g.globalAlpha = a;
      const d = 3 + size ** 4 * 24;
      g.drawImage(this.sprites[Math.floor(p) % 5], x * w - d / 2, y * h - d / 2, d, d);
    }
    g.globalAlpha = 1;
    for (let i = 0; i < 4; i++) {
      const k = t * 0.19 + i * 0.273,
        phase = k % 1;
      if (phase > 0.25) continue;
      const trail = phase / 0.25,
        epoch = Math.floor(k);
      const x = w * ((i * 0.331 + epoch * 0.257 + 0.43) % 1) - trail * s * 0.25,
        y = h * ((i * 0.23 + epoch * 0.147 + 0.11) % 0.78) + trail * s * 0.14;
      g.save();
      g.globalAlpha = Math.sin(trail * Math.PI) * 0.8;
      const grad = g.createLinearGradient(x, y, x + s * 0.14, y - s * 0.081);
      grad.addColorStop(0, "#f4eadc");
      grad.addColorStop(1, "#b8ccff00");
      g.strokeStyle = grad;
      g.lineWidth = 1.05;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + s * 0.14, y - s * 0.081);
      g.stroke();
      g.drawImage(this.sprites[2], x - 5, y - 5, 10, 10);
      g.restore();
    }
    for (const b of this.bubbles) {
      const x = b.x * w + Math.sin(t * 0.09 + b.phase) * 20,
        y = b.y * h + Math.sin(t * 0.13 + b.phase) * 18,
        r = (0.005 + b.r * 0.023) * s;
      const v = g.createRadialGradient(x - r * 0.19, y - r * 0.25, 0, x, y, r);
      v.addColorStop(0, "#9ba6f70d");
      v.addColorStop(0.79, "#b4a5ff0d");
      v.addColorStop(0.96, "#bfaeff29");
      v.addColorStop(1, "#c1b5ff00");
      g.fillStyle = v;
      g.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
    const showOrbit = [0, 1, 2, 6].includes(this.stage);
    this.orbitAlpha += (Number(showOrbit) - this.orbitAlpha) * Math.min(1, dt * 2.5);
    if (this.orbitAlpha > 0.01) {
      g.save();
      g.translate(cx + this.mx * 5, cy + this.my * 4);
      g.globalAlpha = this.orbitAlpha;
      const r = Math.min(h * 0.41, w * 0.42),
        end = this.stage === 6;
      for (let i = 0; i < 3; i++) {
        const rx = r * [0.89, 1.05, 1.24][i] * (end ? 1.28 : 1),
          ry = r * [0.86, 0.88, 0.37][i] * (end ? 0.65 : 1);
        const tilt = [-0.44, 0.71, -0.37][i] + 0.1 * Math.sin(t * 0.08 + i);
        g.save();
        g.rotate(tilt);
        g.lineWidth = i === 2 ? 0.65 : 0.9;
        g.strokeStyle = ["#c9d5f08c", "#a6b9ed69", "#e7cc9a93"][i];
        g.beginPath();
        g.ellipse(0, 0, rx, ry, 0, 0, 2 * Math.PI);
        g.stroke();
        for (let j = 0; j < 2; j++) {
          const a = t * (0.075 + i * 0.017) * (i === 1 ? -1 : 1) + i * 1.47 + j * 3.05 + 0.4,
            x = rx * Math.cos(a),
            y = ry * Math.sin(a),
            d = i === 2 ? 23 : 36;
          g.drawImage(this.sprites[(i + j) % 5], x - d / 2, y - d / 2, d, d);
        }
        g.restore();
      }
      g.restore();
    }
    const swirlTarget = this.stage === 5 ? 0.9 : this.stage === 6 ? 0.42 : 0;
    this.swirlAlpha += (swirlTarget - this.swirlAlpha) * Math.min(1, dt * 2.8);
    if (this.swirlAlpha > 0.01) {
      const a = t * 0.105,
        cs = Math.cos(a),
        sn = Math.sin(a),
        radius = Math.min(w * 0.6, h * 0.93);
      g.save();
      g.translate(cx, cy);
      g.rotate(-0.18);
      g.globalAlpha = this.swirlAlpha;
      const dustColors = ["#a49bd9", "#b3c5fd", "#f8dcb9", "#fff1d6"];
      for (const [x, z, lift, bright] of this.whorl) {
        const depth = x * sn + z * cs,
          px = (x * cs - z * sn) * radius,
          py = (depth * 0.28 + lift) * radius;
        const d = (0.35 + bright * 1.13) * (1 + 0.23 * depth);
        g.fillStyle = dustColors[Math.floor(bright * 4)];
        g.fillRect(px, py, d, d);
      }
      g.restore();
    }
    if (this.particles.length) {
      g.save();
      g.translate(cx, cy);
      if (this.stage === 2 && /^\d+$/.test(this.target)) {
        const sz = Math.min(this.h * 0.051, this.w * 0.071);
        g.font = sz + 'px "Songti SC", Georgia, serif';
        g.fillStyle = "#f3e5d7";
        g.fillText(
          "岁",
          this.wordHalfWidth + sz * 0.35,
          Math.min(this.h * 0.097, this.w * 0.15),
        );
      }
      const shades = ["#fffae7", "#e8d8b3", "#fff7e8", "#c5d8ff", "#fcf6f2"];
      for (const p of this.particles) {
        const f = 1 - Math.exp(-dt * p.k);
        p.x += (p.dx - p.x) * f;
        p.y += (p.dy - p.y) * f;
        g.fillStyle = shades[p.hue];
        g.fillRect(p.x, p.y, p.r, p.r);
      }
      g.restore();
    }
    for (let i = this.bursts.length - 1; i >= 0; i--) {
      const p = this.bursts[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.bursts.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= Math.exp(-dt * 1.6);
      p.vy *= Math.exp(-dt * 1.6);
      g.globalAlpha = Math.min(1, p.life);
      g.fillStyle = i % 3 ? "#ffebc6" : "#c4cfff";
      g.fillRect(cx + p.x, cy + p.y, 1.7, 1.7);
    }
    g.globalAlpha = 1;
  }
}
