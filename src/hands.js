class HandInput {
  constructor(video, onMove, onPose, onStatus) {
    this.video = video;
    this.onMove = onMove;
    this.onPose = onPose;
    this.onStatus = onStatus;
    this.active = false;
    this.loading = false;
    this.lastFrame = -1;
    this.candidate = null;
    this.sent = null;
  }
  async start() {
    if (this.loading || this.active) return;
    this.loading = true;
    try {
      if (!navigator.mediaDevices?.getUserMedia)
        throw Error(
          "当前环境无法使用摄像头。可在支持摄像头的电脑浏览器或 HTTPS 页面打开，也可点击画面继续。",
        );
      this.stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 480 }, height: { ideal: 360 } },
        audio: false,
      });
      this.video.srcObject = this.stream;
      this.onPreview?.();
      await this.video.play();
      if (!this.model) this.model = await loadHandModel();
      this.active = true;
      this.lastFrame = -1;
      this.lastRun = 0;
      this.onStatus(true);
      this.frame = requestAnimationFrame(() => this.loop());
    } catch (e) {
      this.stop();
      const messages = {
        NotAllowedError: "摄像头权限未开启，可在浏览器地址栏允许访问后重试。",
        NotFoundError: "未找到摄像头，可以使用鼠标或键盘继续。",
        NotReadableError: "摄像头正被占用，请关闭占用摄像头的应用后重试。",
      };
      throw Error(messages[e.name] || e.message);
    } finally {
      this.loading = false;
    }
  }
  stop() {
    this.active = false;
    cancelAnimationFrame(this.frame);
    this.stream?.getTracks().forEach((t) => t.stop());
    this.video.srcObject = null;
    this.candidate = null;
    this.sent = null;
    this.onStatus(false);
  }
  loop() {
    if (!this.active) return;
    const now = performance.now(),
      v = this.video;
    if (v.readyState >= 2 && v.currentTime !== this.lastFrame && now - this.lastRun > 77) {
      this.lastFrame = v.currentTime;
      this.lastRun = now;
      try {
        const pts = this.model.detectForVideo(v, now).landmarks[0];
        if (pts) {
          const dist = (a, b) =>
            Math.hypot(
              ((pts[a].x - pts[b].x) * v.videoWidth) / v.videoHeight,
              pts[a].y - pts[b].y,
            );
          const palm = Math.max(0.035, dist(0, 9)),
            extended = [8, 12, 16, 20].map(
              (i) =>
                dist(i, 0) > dist(i - 2, 0) * 1.18 &&
                dist(i, i - 3) > dist(i - 2, i - 3) * 1.32,
            );
          const count = extended.filter(Boolean).length,
            pinch = dist(4, 8) < palm * 0.34;
          const pose = pinch
            ? "pinch"
            : count === 4
              ? "open"
              : count === 3
                ? "three"
                : extended[0] && extended[1] && count === 2
                  ? "two"
                  : extended[0] && count === 1
                    ? "one"
                    : count === 0
                      ? "fist"
                      : "other";
          this.onMove(
            Math.min(1, Math.max(0, (1 - pts[8].x - 0.1) / 0.8)),
            Math.min(1, Math.max(0, (pts[8].y - 0.08) / 0.84)),
            pose,
          );
          // A three-finger countdown also works with thumb and index joined.
          const signal = pose === "pinch" && extended.slice(1).every(Boolean) ? "ok" : pose;
          if (signal !== this.candidate) {
            this.candidate = signal;
            this.since = now;
          }
          if (now - this.since > (signal === "two" ? 390 : 200) && signal !== this.sent) {
            this.sent = signal;
            this.onPose(signal);
          }
        } else {
          this.candidate = null;
          this.sent = null;
          this.onMove(null, null, "lost");
        }
      } catch {
        this.stop();
        this.onError?.("手势识别已中断，可以重新开启或使用鼠标继续。");
        return;
      }
    }
    this.frame = requestAnimationFrame(() => this.loop());
  }
}
