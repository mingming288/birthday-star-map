/* World coordinates use the middle of the keepsake as the camera target. */
class Keepsakes {
  constructor(host) {
    this.host = host;
    this.state = 0;
    this.wished = false;
    this.openTime = null;
    this.time = 0;
    try {
      this.renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: "low-power",
      });
    } catch {
      this.host.classList.add("flat-model");
      return;
    }
    const T = THREE,
      r = this.renderer;
    host.append(r.domElement);
    r.setClearColor(0x000000, 0);
    r.setPixelRatio(Math.min(devicePixelRatio, 1.7));
    r.outputColorSpace = T.SRGBColorSpace;
    r.toneMapping = T.ACESFilmicToneMapping;
    r.toneMappingExposure = 1.22;
    this.scene = new T.Scene();
    this.camera = new T.PerspectiveCamera(36, 1, 0.1, 80);
    this.camera.position.set(0, 2.55, 8.6);
    this.camera.lookAt(0, 0.15, 0);
    this.scene.add(new T.HemisphereLight(0xfff3e7, 0x9b81c0, 1.85));
    for (const [x, y, z, color, intensity] of [
      [-3, 6, 4, 0xffdebf, 3.4],
      [3, 3, -3, 0xb2c7ff, 4.4],
      [4, 2, 4, 0xffc0d8, 1.15],
    ]) {
      const light = new T.DirectionalLight(color, intensity);
      light.position.set(x, y, z);
      this.scene.add(light);
    }
    this.gift = this.makeGift();
    this.cake = this.makeCake();
    this.stardust = this.makeDust();
    this.scene.add(this.gift, this.cake, this.stardust);
    this.resize();
    window.addEventListener("resize", () => this.resize());
  }
  mat(color, metalness = 0.1, roughness = 0.42) {
    return new THREE.MeshStandardMaterial({ color, metalness, roughness });
  }
  place(parent, geo, mat, x = 0, y = 0, z = 0) {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  }
  block(parent, mat, w, h, d, x, y, z) {
    return this.place(parent, new THREE.BoxGeometry(w, h, d), mat, x, y, z);
  }
  cylinder(parent, mat, r1, r2, h, y) {
    return this.place(parent, new THREE.CylinderGeometry(r1, r2, h, 96), mat, 0, y, 0);
  }
  ring(parent, r, tube, y, mat) {
    const o = this.place(parent, new THREE.TorusGeometry(r, tube, 8, 128), mat, 0, y, 0);
    o.rotation.x = Math.PI / 2;
    return o;
  }
  ribbon(parent, coords, width, mat) {
    const curve = new THREE.CatmullRomCurve3(coords.map((p) => new THREE.Vector3(...p))),
      v = [],
      idx = [];
    const points = curve.getPoints(50);
    points.forEach((p, i) => {
      v.push(p.x, p.y, p.z - width / 2, p.x, p.y + 0.014, p.z + width / 2);
      if (i) {
        const j = 2 * i;
        idx.push(j - 2, j - 1, j, j, j - 1, j + 1);
      }
    });
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(v, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    this.place(parent, geo, mat);
  }
  makeGift() {
    const T = THREE,
      g = new T.Group(),
      lid = (this.lid = new T.Group()),
      gold = this.mat(0xe5aa46, 0.51, 0.28);
    gold.side = T.DoubleSide;
    const box = this.mat(0x39246a, 0.25, 0.36),
      top = this.mat(0x544082, 0.27, 0.32);
    this.block(g, box, 1.95, 1.56, 1.76, 0, -0.22, 0);
    for (const side of [-1, 1]) {
      this.block(g, gold, 0.29, 1.56, 0.014, 0, -0.22, 0.883 * side);
      this.block(g, gold, 0.014, 1.56, 0.29, 0.98 * side, -0.22, 0);
      this.block(g, gold, 1.95, 0.018, 0.014, 0, -0.91, 0.883 * side);
      this.block(g, gold, 0.014, 0.018, 1.76, 0.98 * side, -0.91, 0);
    }
    // Stars are printed on each face of the wrapping paper.
    const v = [];
    let seed = 4;
    const rand = () => {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    for (let i = 0; i < 860; i++) {
      const x = rand() - 0.5,
        y = rand() * 1.51 - 0.98;
      if (Math.abs(x) < 0.09) continue;
      const side = i % 4;
      v.push(
        side === 2 ? 0.978 : side === 3 ? -0.978 : x * 1.93,
        y,
        side === 0 ? 0.884 : side === 1 ? -0.884 : x * 1.71,
      );
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(v, 3));
    g.add(new T.Points(geo, new T.PointsMaterial({ color: 0xf4dfbd, size: 0.012 })));
    lid.position.y = 0.64;
    g.add(lid);
    this.block(lid, top, 2.07, 0.27, 1.89, 0, 0, 0);
    this.block(lid, gold, 0.31, 0.28, 1.9, 0, 0.004, 0);
    this.block(lid, gold, 2.08, 0.28, 0.31, 0, 0.008, 0);
    for (const sign of [-1, 1]) {
      this.ribbon(
        lid,
        [
          [0, 0.23, 0],
          [0.31 * sign, 0.56, -0.06],
          [0.72 * sign, 0.61, -0.1],
          [0.82 * sign, 0.4, -0.06],
          [0.57 * sign, 0.26, 0],
          [0, 0.22, 0.04],
        ],
        0.22,
        gold,
      );
      this.ribbon(
        lid,
        [
          [0, 0.22, 0],
          [0.24 * sign, 0.19, 0.26],
          [0.52 * sign, 0.17, 0.57],
          [0.68 * sign, 0.12, 0.93],
          [0.7 * sign, -0.16, 1.01],
        ],
        0.12,
        gold,
      );
    }
    const knot = this.place(lid, new T.SphereGeometry(0.19, 28, 16), gold, 0, 0.28, 0);
    knot.scale.set(1, 0.8, 1);
    return g;
  }
  makeCake() {
    const T = THREE,
      g = new T.Group(),
      gold = this.mat(0xe3b460, 0.46, 0.3),
      base = this.mat(0x1d2244, 0.35, 0.26),
      cream = this.mat(0xffeac8, 0.025, 0.43),
      pink = this.mat(0xe992ad, 0.04, 0.42),
      vanilla = this.mat(0xffe8db, 0.04, 0.45);
    this.cylinder(g, base, 1.91, 1.88, 0.085, -1.12);
    this.ring(g, 1.84, 0.014, -1.071, gold);
    this.ring(g, 1.64, 0.009, -1.07, gold);
    this.cylinder(g, gold, 1.5, 1.52, 0.069, -1.035);
    const pearl = new T.SphereGeometry(1, 18, 12),
      sugar = this.mat(0xe7afbf, 0.12, 0.38);
    for (const [r, h, bottom, mat, n] of [
      [1.31, 0.73, -1, pink, 32],
      [0.89, 0.58, -0.24, vanilla, 24],
    ]) {
      const top = bottom + h;
      this.cylinder(g, mat, r, r, h, bottom + h / 2);
      this.cylinder(g, gold, r + 0.006, r + 0.006, 0.042, bottom + 0.03);
      this.cylinder(g, cream, r + 0.013, r + 0.01, 0.06, top);
      this.ring(g, r - 0.015, 0.046, top + 0.012, cream);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2,
          p = this.place(
            g,
            pearl,
            cream,
            (r - 0.025) * Math.cos(a),
            top + 0.002,
            (r - 0.025) * Math.sin(a),
          );
        p.scale.set(0.105, 0.077 + 0.028 * Math.cos(i * 3), 0.1);
        if (i % 2 === 0) {
          const q = this.place(
            g,
            pearl,
            i % 4 === 0 ? gold : sugar,
            (r - 0.105) * Math.cos(a),
            top + 0.08,
            (r - 0.105) * Math.sin(a),
          );
          q.scale.setScalar(0.046);
        }
      }
    }
    this.cylinder(g, gold, 0.124, 0.15, 0.07, 0.405);
    const wax = this.mat(0xffedd6, 0.06, 0.38);
    this.cylinder(g, wax, 0.059, 0.061, 0.68, 0.78);
    const pts = [];
    for (let i = 0; i <= 120; i++) {
      const a = (i / 120) * Math.PI * 9;
      pts.push(
        new T.Vector3(0.061 * Math.cos(a), 0.46 + (i / 120) * 0.63, 0.061 * Math.sin(a)),
      );
    }
    this.place(g, new T.TubeGeometry(new T.CatmullRomCurve3(pts), 120, 0.009, 6, false), gold);
    this.cylinder(g, this.mat(0x483542), 0.012, 0.014, 0.09, 1.15);
    this.flame = new T.Group();
    this.flame.position.y = 1.18;
    g.add(this.flame);
    const profile = [
      [0.002, 0],
      [0.052, 0.025],
      [0.076, 0.075],
      [0.064, 0.14],
      [0.037, 0.2],
      [0.001, 0.32],
    ].map((p) => new T.Vector2(...p));
    this.place(
      this.flame,
      new T.LatheGeometry(profile, 32),
      new T.MeshBasicMaterial({ color: 0xffe8ad }),
    );
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const ctx = c.getContext("2d"),
      gr = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, "#fff9c4ff");
    gr.addColorStop(0.14, "#ffdc8cf2");
    gr.addColorStop(0.38, "#ffa54b77");
    gr.addColorStop(1, "#ff9e4b00");
    ctx.fillStyle = gr;
    ctx.fillRect(0, 0, 128, 128);
    const halo = new T.Sprite(
      new T.SpriteMaterial({
        map: new T.CanvasTexture(c),
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    );
    halo.position.y = 0.12;
    halo.scale.setScalar(0.98);
    this.flame.add(halo);
    return g;
  }
  makeDust() {
    const v = [],
      colors = [];
    for (let i = 0; i < 4800; i++) {
      const a = Math.random() * Math.PI * 2,
        r = 1.55 + Math.random() * 0.75,
        wave = Math.sin(a * 2.1 + r) * 0.16;
      v.push(
        Math.cos(a) * r,
        Math.sin(a * 2 + 0.4) * 0.49 + wave + (Math.random() - 0.5) * 0.24,
        Math.sin(a) * r,
      );
      const c = new THREE.Color(i % 4 === 0 ? 0xd4bcfe : 0xffdaaa);
      colors.push(c.r, c.g, c.b);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(v, 3));
    geo.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
    return new THREE.Points(
      geo,
      new THREE.PointsMaterial({
        size: 0.012,
        vertexColors: true,
        transparent: true,
        opacity: 0.8,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
  }
  resize() {
    if (!this.renderer) return;
    this.renderer.setSize(innerWidth, innerHeight);
    this.camera.aspect = innerWidth / innerHeight;
    this.camera.zoom = Math.min(0.88, this.camera.aspect * 1.22);
    this.camera.updateProjectionMatrix();
  }
  stage(n) {
    this.state = n;
    this.openTime = null;
    this.wished = false;
    this.host.hidden = n !== 3 && n !== 4;
    this.host.dataset.model = n === 3 ? "gift" : "cake";
    this.host.dataset.wished = "false";
    this.time = 0;
  }
  open() {
    this.openTime = this.time;
    this.host.dataset.model = "opening";
  }
  wish() {
    this.wished = true;
    this.host.dataset.wished = "true";
  }
  draw(dt, mx, my) {
    if (this.host.hidden) return;
    this.time += dt;
    if (!this.renderer) return;
    const t = this.time,
      show = this.state === 3;
    this.gift.visible = show;
    this.cake.visible = !show;
    if (show) {
      const k = this.openTime === null ? 0 : Math.min(1, (t - this.openTime) / 0.85);
      this.lid.position.y = 0.64 + 1.1 * k;
      this.lid.rotation.z = -k * 0.26;
      this.gift.rotation.set(0.045 + my * 0.05, t * 0.24 + 0.55 + mx * 0.3, 0);
      this.gift.position.y = 0.07 * Math.sin(t * 1.4) - 0.05;
    } else {
      this.cake.rotation.y = t * 0.14 + mx * 0.3;
      this.cake.rotation.x = 0.025 + my * 0.13 + 0.055 * Math.sin(t * 0.7);
      this.cake.position.y = -0.14;
      this.flame.visible = !this.wished;
      this.flame.scale.set(1 + 0.08 * Math.sin(t * 13), 1 + 0.08 * Math.sin(t * 10), 1);
    }
    this.stardust.rotation.set(0.18, t * 0.18, -0.12);
    this.stardust.scale.setScalar(show ? 0.8 : 1.03);
    this.stardust.position.y = -0.06;
    this.renderer.render(this.scene, this.camera);
  }
}
