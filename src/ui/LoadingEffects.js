export class LoadingEffects {
  constructor(canvas, mode = 'main') {
    this.canvas = canvas;
    this.mode = mode;
    this.ctx = canvas.getContext('2d');
    this.active = false;
    this.rafId = null;
    this.startTime = performance.now();

    this.fogLayers = Array.from({ length: 5 }, (_, i) => ({
      x: (i / 5) * 1.3 - 0.15,
      y: 0.74 + (i % 3) * 0.06,
      w: 0.45 + (i % 2) * 0.18,
      h: 0.11 + (i % 2) * 0.04,
      speed: 0.003 + (i % 3) * 0.0015,
      alpha: 0.065 + (i % 2) * 0.025,
    }));

    // Live falling crimson maple leaves for Armory loader
    this.leaves = [
      { x: 0.18, y: -0.04, size: 12, vy: 0.12, vx: 0.032, rot: 0.2, vrot: 1.6, phase: 0.0 },
      { x: 0.34, y: -0.18, size: 10, vy: 0.10, vx: 0.024, rot: 1.1, vrot: -1.3, phase: 2.1 },
      { x: 0.10, y: -0.36, size: 11, vy: 0.13, vx: 0.038, rot: 2.4, vrot: 1.9, phase: 4.3 },
      { x: 0.28, y: -0.54, size: 9,  vy: 0.11, vx: 0.026, rot: 0.8, vrot: -1.5, phase: 1.4 },
      { x: 0.44, y: -0.72, size: 10, vy: 0.095, vx: 0.03, rot: 1.7, vrot: 1.3, phase: 3.2 },
      { x: 0.22, y: -0.90, size: 8,  vy: 0.125, vx: 0.022, rot: 0.5, vrot: -1.8, phase: 5.1 },
    ];

    // Live waterfall cascades on the right-center cliffs
    this.waterfalls = [
      { x: 0.56, yTop: 0.52, height: 0.17, width: 0.018 },
      { x: 0.675, yTop: 0.55, height: 0.19, width: 0.026 },
    ];
  }

  _drawMapleLeaf(ctx, x, y, size, rot, alpha) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = '#c92a2a';
    ctx.beginPath();
    ctx.moveTo(0, -size);
    ctx.lineTo(size * 0.28, -size * 0.35);
    ctx.lineTo(size * 0.9, -size * 0.45);
    ctx.lineTo(size * 0.45, size * 0.05);
    ctx.lineTo(size * 0.72, size * 0.55);
    ctx.lineTo(0, size * 0.32);
    ctx.lineTo(-size * 0.72, size * 0.55);
    ctx.lineTo(-size * 0.45, size * 0.05);
    ctx.lineTo(-size * 0.9, -size * 0.45);
    ctx.lineTo(-size * 0.28, -size * 0.35);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  _drawWaterfall(ctx, wf, w, h, dpr, t) {
    const x = wf.x * w;
    const y0 = wf.yTop * h;
    const len = wf.height * h;
    const wid = wf.width * w;

    for (let s = 0; s < 10; s++) {
      const progress = (t * 1.15 + s * 0.1) % 1;
      const sx = x + ((s - 4.5) / 4.5) * wid * 0.58;
      const sy = y0 + progress * len;
      const streakLen = (15 + (s % 3) * 8) * dpr;
      const alpha = Math.sin(progress * Math.PI) * 0.48;

      const grad = ctx.createLinearGradient(sx, sy, sx, sy + streakLen);
      grad.addColorStop(0, 'rgba(220, 234, 250, 0)');
      grad.addColorStop(0.5, `rgba(230, 242, 255, ${alpha})`);
      grad.addColorStop(1, 'rgba(220, 234, 250, 0)');
      ctx.strokeStyle = grad;
      ctx.lineWidth = (1.3 + (s % 2) * 0.8) * dpr;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx, Math.min(y0 + len, sy + streakLen));
      ctx.stroke();
    }

    const mistY = y0 + len;
    const pulse = 0.85 + 0.15 * Math.sin(t * 3.8);
    const mg = ctx.createRadialGradient(x, mistY, 2 * dpr, x, mistY, wid * 1.5 * pulse);
    mg.addColorStop(0, 'rgba(215, 230, 250, 0.34)');
    mg.addColorStop(1, 'rgba(215, 230, 250, 0)');
    ctx.fillStyle = mg;
    ctx.beginPath();
    ctx.arc(x, mistY, wid * 1.5 * pulse, 0, Math.PI * 2);
    ctx.fill();
  }

  start() {
    if (this.active || !this.ctx) return;
    this.active = true;
    let lastNow = performance.now();

    const render = (now) => {
      if (!this.active) return;
      this.rafId = requestAnimationFrame(render);

      const dt = Math.min(0.05, (now - lastNow) / 1000);
      lastNow = now;
      const t = (now - this.startTime) * 0.001;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.floor(window.innerWidth * dpr);
      const h = Math.floor(window.innerHeight * dpr);
      if (this.canvas.width !== w || this.canvas.height !== h) {
        this.canvas.width = w;
        this.canvas.height = h;
      }

      const ctx = this.ctx;
      ctx.clearRect(0, 0, w, h);

      if (this.mode === 'forge') {
        for (const leaf of this.leaves) {
          leaf.y += leaf.vy * dt;
          leaf.x += (leaf.vx + Math.sin(t * 1.8 + leaf.phase) * 0.025) * dt;
          leaf.rot += leaf.vrot * dt;
          if (leaf.y > 1.05) {
            leaf.y = -0.06;
            leaf.x = 0.08 + Math.random() * 0.35;
          }
          const alpha = leaf.y < 0 ? 0 : leaf.y > 0.85 ? (1.05 - leaf.y) * 5 : 0.92;
          this._drawMapleLeaf(ctx, leaf.x * w, leaf.y * h, leaf.size * dpr, leaf.rot, Math.max(0, alpha));
        }
        return;
      }

      const tlGrad = ctx.createRadialGradient(0, 0, 10, 0, 0, w * 0.42);
      tlGrad.addColorStop(0, 'rgba(6, 9, 18, 0.62)');
      tlGrad.addColorStop(1, 'rgba(6, 9, 18, 0)');
      ctx.fillStyle = tlGrad;
      ctx.fillRect(0, 0, w * 0.5, h * 0.45);

      const trGrad = ctx.createRadialGradient(w, 0, 10, w, 0, w * 0.36);
      trGrad.addColorStop(0, 'rgba(6, 9, 18, 0.52)');
      trGrad.addColorStop(1, 'rgba(6, 9, 18, 0)');
      ctx.fillStyle = trGrad;
      ctx.fillRect(w * 0.5, 0, w * 0.5, h * 0.4);

      for (const f of this.fogLayers) {
        f.x += f.speed * dt;
        if (f.x > 1.3) f.x = -0.45;
        const fx = f.x * w;
        const fy = f.y * h;
        const rx = f.w * w * 0.5;
        const ry = f.h * h * 0.5;
        const fg = ctx.createRadialGradient(fx, fy, rx * 0.1, fx, fy, rx);
        fg.addColorStop(0, `rgba(140, 165, 200, ${f.alpha})`);
        fg.addColorStop(1, 'rgba(140, 165, 200, 0)');
        ctx.save();
        ctx.translate(fx, fy);
        ctx.scale(1, ry / rx);
        ctx.fillStyle = fg;
        ctx.beginPath();
        ctx.arc(0, 0, rx, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    };

    this.rafId = requestAnimationFrame(render);
  }

  stop() {
    this.active = false;
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }
}
