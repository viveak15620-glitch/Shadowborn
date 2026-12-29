// Story prologue: ONE seamless merged video (v40) — the old 3-part
// switching caused a ~0.5s cut between parts. Skippable.
const SRC = '/prologue/shadowborn-prologue-full.mp4';
export const PROLOGUE_SEEN_KEY = 'shadowborn_prologue_seen';

export class Prologue {
  constructor(root) {
    this.wrap = document.createElement('div');
    this.wrap.className = 'prologue-wrap hidden';
    this.wrap.innerHTML = `
      <video class="prologue-video" playsinline preload="auto" src="${SRC}"></video>
      <button class="prologue-skip" type="button">SKIP STORY &#9656;&#9656;</button>`;
    root.appendChild(this.wrap);
    this.video = this.wrap.querySelector('.prologue-video');
    this.wrap.querySelector('.prologue-skip').onclick = () => this._finish();
    this._onKey = (e) => {
      if (this.wrap.classList.contains('hidden')) return;
      if (e.code === 'Escape' || e.code === 'Space') { e.preventDefault(); this._finish(); }
    };
    window.addEventListener('keydown', this._onKey);
    this.video.addEventListener('ended', () => this._finish());
    this.video.addEventListener('error', () => this._finish());
  }

  play(onDone) {
    this.onDone = onDone;
    this.wrap.classList.remove('hidden');
    try { this.video.currentTime = 0; } catch {}
    const p = this.video.play();
    if (p) p.catch(() => { this.video.muted = true; this.video.play().catch(() => this._finish()); });
  }

  _finish() {
    if (this.wrap.classList.contains('hidden')) return;
    this.video.pause();
    this.wrap.classList.add('hidden');
    try { localStorage.setItem(PROLOGUE_SEEN_KEY, '1'); } catch {}
    const cb = this.onDone; this.onDone = null;
    cb?.();
  }
}
