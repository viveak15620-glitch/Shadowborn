import { SWORD_CATALOG, RARITY_COLORS, getSwordStatsAtLevel, isSwordLocked } from '../systems/SwordCatalog.js';
import { LEVEL_CATALOG } from '../game2d/LevelCatalog.js';
import { SwordPreview3D } from './SwordPreview3D.js';

function toHexColor(num) {
  return `#${num.toString(16).padStart(6, '0')}`;
}

function buildSwordThumbnailSVG(sword) {
  const hilt = toHexColor(sword.hiltColor);
  const gradId = `steel_${sword.id}`;
  const len = Math.min(102, Math.round(56 + (sword.scaleLength || 1.0) * 32));
  const curve = sword.id === 'chokuto' || sword.id === 'tanto' ? 0 : sword.id === 'kagegama' ? -11 : -4;
  const elemCol = { FIRE: '#ff7a2f', SHADOW: '#b07cff', LIGHTNING: '#7dd3fc' }[sword.element] || null;
  const tipX = 36 + len;
  const tipY = 14 + curve;
  return `
    <svg class="sg-sword-svg" viewBox="0 0 156 34" fill="none">
      <defs>
        <linearGradient id="${gradId}" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#8b95a5" />
          <stop offset="45%" stop-color="#eef3fa" />
          <stop offset="70%" stop-color="#9aa4b2" />
          <stop offset="100%" stop-color="#d8e2ef" />
        </linearGradient>
      </defs>
      <rect x="8" y="15" width="24" height="4" rx="1.5" fill="${hilt}" stroke="#d4af37" stroke-width="0.7" />
      <rect x="32" y="11" width="3" height="12" rx="1" fill="#d4af37" />
      <path d="M35 16 Q${35 + len * 0.55} ${16 + curve} ${tipX - 8} ${tipY} L${tipX} ${tipY + 1.5} L${tipX - 6} ${tipY + 4.5} Q${35 + len * 0.5} ${19 + curve} 35 19 Z" fill="url(#${gradId})" />
      ${elemCol ? `<path d="M38 ${17 + curve * 0.4} Q${35 + len * 0.55} ${13 + curve} ${tipX - 4} ${tipY + 1}" stroke="${elemCol}" stroke-width="2.4" fill="none" stroke-linecap="round" opacity="0.95"/>` : ''}
    </svg>
  `;
}

export class UIManager {
  constructor(root) {
    this.root = root;
    this.swordPreview = new SwordPreview3D();
    this._paperTexCache = {};
    this._curlCache = {};
    this._buildDOM();
  }

  _getPaperCurlUrl(isTop = true, seed = 0) {
    const key = `${isTop ? 'top' : 'bottom'}_${seed}`;
    if (this._curlCache[key]) return this._curlCache[key];

    let s = (seed + 7) * 7919 + (isTop ? 131 : 977);
    const rand = () => {
      s = (s * 9301 + 49297) % 233280;
      return s / 233280;
    };

    const w = 320;
    const h = 84;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');

    const cx = 36;
    const cy = isTop ? 44 : 40;

    // 1. Crisp compact 3D spiral cavity on the left side
    ctx.beginPath();
    ctx.ellipse(cx, cy, 22, 25, 0, 0, Math.PI * 2);
    const cavityGrad = ctx.createRadialGradient(cx - 2, cy - 1, 2, cx, cy, 25);
    cavityGrad.addColorStop(0, '#140802');
    cavityGrad.addColorStop(0.5, '#3b1d0a');
    cavityGrad.addColorStop(0.82, '#7d4b22');
    cavityGrad.addColorStop(1, '#b57e4a');
    ctx.fillStyle = cavityGrad;
    ctx.fill();

    // 2. Clean, sharp 2-turn spiral lines for high clarity
    const spiralTurns = [
      { rx: 17, ry: 19, lw: 2.6, col: '#e6c592', a0: 0.25, a1: Math.PI * 1.88 },
      { rx: 9.5, ry: 11, lw: 2.2, col: '#c7975e', a0: 0.45, a1: Math.PI * 1.75 },
    ];
    for (const sp of spiralTurns) {
      ctx.beginPath();
      ctx.ellipse(cx + 1, cy + (isTop ? 1 : -1), sp.rx, sp.ry, isTop ? -0.1 : 0.1, sp.a0, sp.a1);
      ctx.strokeStyle = sp.col;
      ctx.lineWidth = sp.lw;
      ctx.lineCap = 'round';
      ctx.stroke();
    }

    // 3. Slim, crisp cylindrical rolled parchment body
    ctx.save();
    ctx.beginPath();
    if (isTop) {
      ctx.moveTo(32, 16);
      ctx.bezierCurveTo(120, 13, 225, 12, 304, 14);
      ctx.quadraticCurveTo(312, 28, 306, 42);
      ctx.quadraticCurveTo(313, 54, 302, 64);
      ctx.bezierCurveTo(225, 62, 120, 64, 36, 70);
      ctx.bezierCurveTo(54, 56, 55, 28, 32, 16);
    } else {
      ctx.moveTo(34, 18);
      ctx.bezierCurveTo(120, 20, 225, 21, 304, 19);
      ctx.quadraticCurveTo(312, 33, 306, 47);
      ctx.quadraticCurveTo(313, 60, 302, 70);
      ctx.bezierCurveTo(225, 72, 120, 70, 34, 68);
      ctx.bezierCurveTo(55, 55, 56, 28, 34, 18);
    }
    ctx.closePath();
    ctx.clip();

    const rollGrad = ctx.createLinearGradient(0, 14, 0, 70);
    if (isTop) {
      rollGrad.addColorStop(0, '#996332');
      rollGrad.addColorStop(0.28, '#f6e4c8');
      rollGrad.addColorStop(0.54, '#e2c18f');
      rollGrad.addColorStop(0.84, '#b37b44');
      rollGrad.addColorStop(1, '#633714');
    } else {
      rollGrad.addColorStop(0, '#633714');
      rollGrad.addColorStop(0.22, '#c89860');
      rollGrad.addColorStop(0.48, '#f6e4c8');
      rollGrad.addColorStop(0.78, '#c7935a');
      rollGrad.addColorStop(1, '#75431a');
    }
    ctx.fillStyle = rollGrad;
    ctx.fillRect(0, 0, w, h);

    // Subtle crisp paper grain without muddiness
    for (let i = 0; i < 60; i++) {
      const fx = 44 + rand() * 260;
      const fy = 16 + rand() * 52;
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(255, 250, 238, 0.25)' : 'rgba(84, 48, 18, 0.12)';
      ctx.lineWidth = 0.6;
      ctx.beginPath();
      ctx.moveTo(fx, fy);
      ctx.lineTo(fx + (rand() - 0.5) * 12, fy + (rand() - 0.5) * 3);
      ctx.stroke();
    }

    // Crisp edge outline for high visual clarity
    ctx.strokeStyle = 'rgba(46, 20, 6, 0.78)';
    ctx.lineWidth = 2.2;
    ctx.stroke();
    ctx.restore();

    const url = c.toDataURL('image/png');
    this._curlCache[key] = url;
    return url;
  }

  _getVerticalPaperCurlUrl(isLeft = true, seed = 0) {
    const key = `v_${isLeft ? 'left' : 'right'}_${seed}`;
    if (this._curlCache[key]) return this._curlCache[key];

    const w = 64;
    const h = 110;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');

    const cx = isLeft ? 34 : 30;
    const cy = 20;

    // Top 3D spiral cavity
    ctx.beginPath();
    ctx.ellipse(cx, cy, 18, 12, 0, 0, Math.PI * 2);
    const cavityGrad = ctx.createRadialGradient(cx, cy, 2, cx, cy, 18);
    cavityGrad.addColorStop(0, '#140802');
    cavityGrad.addColorStop(0.55, '#3b1d0a');
    cavityGrad.addColorStop(0.85, '#7d4b22');
    cavityGrad.addColorStop(1, '#b57e4a');
    ctx.fillStyle = cavityGrad;
    ctx.fill();

    ctx.beginPath();
    ctx.ellipse(cx, cy + 1, 11, 7, 0, 0.2, Math.PI * 1.85);
    ctx.strokeStyle = '#e6c592';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // Vertical cylindrical paper roll
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(14, 18);
    ctx.bezierCurveTo(24, 24, 42, 24, 52, 18);
    ctx.bezierCurveTo(54, 46, 54, 78, 50, 102);
    ctx.bezierCurveTo(40, 108, 22, 108, 14, 102);
    ctx.bezierCurveTo(10, 78, 10, 46, 14, 18);
    ctx.closePath();
    ctx.clip();

    const grad = ctx.createLinearGradient(12, 0, 52, 0);
    grad.addColorStop(0, '#633714');
    grad.addColorStop(0.28, '#f6e4c8');
    grad.addColorStop(0.56, '#dfb984');
    grad.addColorStop(0.86, '#ad753f');
    grad.addColorStop(1, '#5a3010');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = 'rgba(42, 18, 5, 0.78)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();

    const url = c.toDataURL('image/png');
    this._curlCache[key] = url;
    return url;
  }

  _getOldPaperTextureUrl(seed = 0) {
    if (this._paperTexCache[seed]) return this._paperTexCache[seed];

    // Deterministic seeded PRNG so each level has its own unique torn/burnt sheet
    let s = (seed + 1) * 9301 + 49297;
    const rand = () => {
      s = (s * 9301 + 49297) % 233280;
      return s / 233280;
    };

    const w = 360;
    const h = 540;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');

    // Generate unique organic curved perimeter points + occasional deep tear slits
    const buildSide = (steps, base, ampBig, ampSmall, isVertical, length) => {
      const pts = [];
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const pos = t * length;
        const bigWave = Math.sin(t * Math.PI * (2.5 + rand() * 1.5) + seed * 1.3) * ampBig;
        const smallWave = (rand() - 0.5) * ampSmall;
        // Occasional inward tear slit (like the reference parchment)
        const isSlit = i > 1 && i < steps - 1 && rand() < 0.22;
        const offset = base + bigWave + smallWave + (isSlit ? (base < length * 0.5 ? 14 : -14) : 0);
        pts.push(isVertical ? [offset, pos] : [pos, offset]);
      }
      return pts;
    };

    const leftPts = buildSide(18, 12, 6, 7, true, h);
    const rightPts = buildSide(18, w - 12, 6, 7, true, h);
    const topPts = buildSide(10, 10, 4, 5, false, w);
    const bottomPts = buildSide(10, h - 10, 4, 5, false, w);

    const traceChain = (pts, reverse = false) => {
      if (!reverse) {
        for (let i = 0; i < pts.length - 1; i++) {
          const [x0, y0] = pts[i];
          const [x1, y1] = pts[i + 1];
          ctx.quadraticCurveTo(x0, y0, (x0 + x1) * 0.5, (y0 + y1) * 0.5);
        }
      } else {
        for (let i = pts.length - 1; i > 0; i--) {
          const [x0, y0] = pts[i];
          const [x1, y1] = pts[i - 1];
          ctx.quadraticCurveTo(x0, y0, (x0 + x1) * 0.5, (y0 + y1) * 0.5);
        }
      }
    };

    const traceSheet = () => {
      ctx.beginPath();
      ctx.moveTo(leftPts[0][0], topPts[0][1]);
      traceChain(topPts, false);
      ctx.lineTo(rightPts[0][0], topPts[topPts.length - 1][1]);
      traceChain(rightPts, false);
      ctx.lineTo(bottomPts[bottomPts.length - 1][0], rightPts[rightPts.length - 1][1]);
      traceChain(bottomPts, true);
      ctx.lineTo(leftPts[leftPts.length - 1][0], bottomPts[0][1]);
      traceChain(leftPts, true);
      ctx.closePath();
    };

    ctx.save();
    traceSheet();
    ctx.clip();

    // Rich warm parchment base (creamy-tan center -> toasted amber)
    const baseGrad = ctx.createRadialGradient(w * 0.48, h * 0.46, 30, w * 0.5, h * 0.5, h * 0.65);
    baseGrad.addColorStop(0, '#ead4b2');
    baseGrad.addColorStop(0.55, '#d4b07e');
    baseGrad.addColorStop(0.85, '#9e6736');
    baseGrad.addColorStop(1, '#542c11');
    ctx.fillStyle = baseGrad;
    ctx.fillRect(0, 0, w, h);

    // Mottled tea-staining & aged blotches
    for (let i = 0; i < 36; i++) {
      const x = rand() * w;
      const y = rand() * h;
      const r = 25 + rand() * 75;
      const rg = ctx.createRadialGradient(x, y, 2, x, y, r);
      rg.addColorStop(0, i % 2 === 0 ? 'rgba(130, 78, 32, 0.16)' : 'rgba(252, 240, 216, 0.16)');
      rg.addColorStop(1, 'rgba(130, 78, 32, 0)');
      ctx.fillStyle = rg;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }

    // Realistic crumpled paper creases & fold highlights/shadows
    for (let i = 0; i < 28; i++) {
      const x0 = rand() * w;
      const y0 = rand() * h;
      const ang = rand() * Math.PI * 2;
      const len = 35 + rand() * 90;
      const x1 = x0 + Math.cos(ang) * len;
      const y1 = y0 + Math.sin(ang) * len;
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(78, 44, 16, 0.12)' : 'rgba(255, 248, 232, 0.16)';
      ctx.lineWidth = 1.2 + rand() * 1.8;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.quadraticCurveTo((x0 + x1) * 0.5 + (rand() - 0.5) * 18, (y0 + y1) * 0.5 + (rand() - 0.5) * 18, x1, y1);
      ctx.stroke();
    }

    // Fine natural paper fibers & age speckles
    for (let i = 0; i < 340; i++) {
      const x = rand() * w;
      const y = rand() * h;
      const len = 4 + rand() * 12;
      const ang = rand() * Math.PI * 2;
      ctx.strokeStyle = i % 3 === 0 ? 'rgba(255, 245, 224, 0.24)' : 'rgba(82, 48, 20, 0.16)';
      ctx.lineWidth = 0.65;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
      ctx.stroke();
    }

    // Deep toasted & charred burnt edge gradient hugging the exact organic torn perimeter
    traceSheet();
    ctx.strokeStyle = 'rgba(128, 72, 28, 0.42)';
    ctx.lineWidth = 26;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(68, 32, 10, 0.65)';
    ctx.lineWidth = 12;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(22, 9, 3, 0.94)';
    ctx.lineWidth = 4.5;
    ctx.stroke();

    ctx.restore();
    const url = c.toDataURL('image/png');
    this._paperTexCache[seed] = url;
    return url;
  }

  _buildDOM() {
    this.root.innerHTML = `
      <div class="letterbox-bar top"></div>
      <div class="letterbox-bar bottom"></div>
      <div class="damage-vignette" id="damage-vignette"></div>

      <!-- HUD -->
      <div id="hud" class="hidden">
        <div class="hud-vitals">
          <div class="bar-group">
            <div class="bar-label"><span>Health</span><span id="hp-text">100</span></div>
            <div class="bar-track"><div class="bar-fill health" id="hp-bar" style="width:100%"></div></div>
          </div>
          <div class="bar-group">
            <div class="bar-label"><span>Shadow Arts</span><span id="shadow-text">100</span></div>
            <div class="bar-track"><div class="bar-fill shadow" id="shadow-bar" style="width:100%"></div></div>
          </div>
          <div class="bar-group">
            <div class="bar-track"><div class="bar-fill stamina" id="stamina-bar" style="width:100%"></div></div>
          </div>
          <div class="stealth-badge" id="stealth-badge">
            <span class="stealth-dot"></span>
            <span id="stealth-label">Exposed</span>
          </div>
        </div>

        <div class="hud-mission">
          <div class="mission-title" id="mission-title">Sakura Village — The Return</div>
          <div class="mission-obj" id="mission-obj">Seven years later, Ren returns home. Reach your father's home.</div>
        </div>

        <div class="hud-abilities">
          <div class="ability-slot ready">
            <span class="ability-key">[Q]</span>
            <span class="ability-name">Shuriken</span>
            <span class="ability-count" id="shuriken-count">6</span>
          </div>
          <div class="ability-slot ready">
            <span class="ability-key">[R]</span>
            <span class="ability-name">Smoke</span>
            <span class="ability-count" id="smoke-count">3</span>
          </div>
          <div class="ability-slot ready">
            <span class="ability-key">[X]</span>
            <span class="ability-name">Shadow Dash</span>
            <span class="ability-count">35</span>
          </div>
        </div>

        <div class="crosshair"></div>
        <div class="awareness-indicator" id="awareness-ind">Suspicious</div>
        <div class="action-prompt" id="action-prompt"></div>

        <div class="boss-bar-wrap" id="boss-bar-wrap">
          <div class="boss-name" id="boss-name">Commander Kage</div>
          <div class="bar-track"><div class="bar-fill health" id="boss-hp-bar" style="width:100%"></div></div>
        </div>
      </div>

      <div class="dialogue-box" id="dialogue-box">
        <div class="dialogue-speaker" id="dialogue-speaker"></div>
        <div class="dialogue-text" id="dialogue-text"></div>
      </div>

      <!-- Main Menu (Dashboard) -->
      <div class="overlay-screen" id="main-menu">
        <img class="dashboard-bg-img" src="/dashboard-bg.jpg" alt="Shadowborn Dashboard Art" />
        <div class="dashboard-scrim"></div>
        <div class="dashboard-content">
          <div class="title-logo"><span class="font-cursive">Shadowborn</span></div>
          <div class="menu-buttons samurai-menu">
            <button class="menu-btn samurai-btn menu-paper-scroll" id="btn-new-game" data-seed="1">
              <span class="menu-paper-surface"></span>
              <span class="menu-paper-curl left"></span>
              <span class="samurai-kanji">始</span>
              <span class="samurai-label">New Game</span>
              <span class="samurai-seal"></span>
              <span class="menu-paper-curl right"></span>
            </button>
            <button class="menu-btn samurai-btn menu-paper-scroll" id="btn-continue" data-seed="2" disabled>
              <span class="menu-paper-surface"></span>
              <span class="menu-paper-curl left"></span>
              <span class="samurai-kanji">続</span>
              <span class="samurai-label">Continue</span>
              <span class="samurai-seal"></span>
              <span class="menu-paper-curl right"></span>
            </button>
            <button class="menu-btn samurai-btn menu-paper-scroll" id="btn-armory" data-seed="3">
              <span class="menu-paper-surface"></span>
              <span class="menu-paper-curl left"></span>
              <span class="samurai-kanji">剣</span>
              <span class="samurai-label">Armory</span>
              <span class="samurai-seal"></span>
              <span class="menu-paper-curl right"></span>
            </button>
            <button class="menu-btn samurai-btn menu-paper-scroll" id="btn-replay-story" data-seed="5">
              <span class="menu-paper-surface"></span>
              <span class="menu-paper-curl left"></span>
              <span class="samurai-kanji">物</span>
              <span class="samurai-label">Replay Story</span>
              <span class="samurai-seal"></span>
              <span class="menu-paper-curl right"></span>
            </button>
            <button class="menu-btn samurai-btn menu-paper-scroll" id="btn-settings" data-seed="4">
              <span class="menu-paper-surface"></span>
              <span class="menu-paper-curl left"></span>
              <span class="samurai-kanji">道</span>
              <span class="samurai-label">Settings</span>
              <span class="samurai-seal"></span>
              <span class="menu-paper-curl right"></span>
            </button>
          </div>
        </div>
      </div>

      <!-- Japanese Hanging-Scroll Level Select -->
      <div class="overlay-screen hidden" id="level-map-menu">
        <img class="level-map-bg" src="/level-select-bg.jpg" alt="Shadowborn Level Select" />
        <div class="level-map-scrim"></div>
        <div class="ls-sakura-petals" aria-hidden="true">
          <span></span><span></span><span></span><span></span><span></span><span></span>
          <span></span><span></span><span></span><span></span>
        </div>

        <div class="level-select-shell">
          <!-- Top Bar -->
          <div class="ls-topbar">
            <div class="ls-brand">
              <span class="ls-brand-circle"></span>
              <span class="ls-brand-text">SHADOWBORN</span>
            </div>
            <div class="ls-banner">
              <span class="ls-banner-line"></span>
              <span class="ls-banner-title">LEVEL SELECT</span>
              <span class="ls-banner-line"></span>
            </div>
            <div class="ls-top-icons">
              <button class="ls-icon-btn" id="btn-levelmap-home" title="Main Menu" aria-label="Main Menu">
                <svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 3l9 8h-3v9h-5v-6h-2v6H6v-9H3l9-8z"/></svg>
              </button>
              <button class="ls-icon-btn" id="btn-levelmap-settings" title="Settings" aria-label="Settings">
                <svg viewBox="0 0 24 24" fill="currentColor"><path d="M19.14 12.94a7.49 7.49 0 000-1.88l2.03-1.58a.5.5 0 00.12-.64l-1.92-3.32a.5.5 0 00-.6-.22l-2.39.96a7.28 7.28 0 00-1.63-.94l-.36-2.54a.5.5 0 00-.5-.42h-3.84a.5.5 0 00-.5.42l-.36 2.54a7.28 7.28 0 00-1.63.94l-2.39-.96a.5.5 0 00-.6.22L2.71 8.84a.5.5 0 00.12.64l2.03 1.58a7.49 7.49 0 000 1.88l-2.03 1.58a.5.5 0 00-.12.64l1.92 3.32a.5.5 0 00.6.22l2.39-.96c.5.38 1.05.7 1.63.94l.36 2.54a.5.5 0 00.5.42h3.84a.5.5 0 00.5-.42l.36-2.54c.58-.24 1.13-.56 1.63-.94l2.39.96a.5.5 0 00.6-.22l1.92-3.32a.5.5 0 00-.12-.64l-2.03-1.58zM12 15.5A3.5 3.5 0 1112 8.5a3.5 3.5 0 010 7z"/></svg>
              </button>
            </div>
          </div>

          <!-- Center Horizontally Scrollable Levels Stage -->
          <div class="ls-center-stage">
            <button class="ls-arrow-btn" id="ls-prev" aria-label="Previous levels">&#8249;</button>
            <div class="ls-scrolls-wrap" id="ls-scrolls-wrap">
              <div class="ls-scrolls-row" id="snake-nodes"></div>
            </div>
            <button class="ls-arrow-btn" id="ls-next" aria-label="More levels">&#8250;</button>
          </div>
          <div class="ls-scroll-hint">Use &#8249; &#8250; arrows or scroll to see all 10 chapters</div>

          <!-- Bottom Bar -->
          <div class="ls-bottombar">
            <button class="ls-back-btn" id="btn-levelmap-back">
              <span>&#8592;</span> BACK
            </button>
            <div class="ls-progress-pill">
              <span class="ls-sakura-icon">&#10047;</span>
              <div class="ls-progress-info">
                <span id="level-progress-text">PROGRESS: 0 / 10</span>
                <div class="ls-progress-track"><div class="ls-progress-fill" id="level-progress-fill" style="width: 0%"></div></div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Pause Menu -->
      <div class="overlay-screen hidden" id="pause-menu">
        <div class="title-logo" style="font-size:2.4rem; margin-bottom:2rem;">PAUSED</div>
        <div class="menu-buttons">
          <button class="menu-btn" id="btn-resume">Resume</button>
          <button class="menu-btn" id="btn-pause-settings">Settings</button>
          <button class="menu-btn" id="btn-quit-menu">Main Menu</button>
        </div>
      </div>

      <!-- Settings Menu -->
      <div class="overlay-screen hidden" id="settings-menu">
        <div class="settings-panel">
          <div class="settings-header">
            <h2>Settings <span class="settings-jp">設定</span></h2>
          </div>

          <div class="settings-grid">
            <div class="settings-section">
              <h3>Audio &amp; Sound</h3>
              <div class="setting-row">
                <span>Master Sound</span>
                <label class="toggle-pill">
                  <input type="checkbox" id="set-sound-on" checked />
                  <span class="toggle-track"><span class="toggle-label-on">ON</span><span class="toggle-label-off">OFF</span></span>
                </label>
              </div>
              <div class="setting-row">
                <span>Master Volume</span>
                <div class="setting-ctrl">
                  <input type="range" id="set-vol" min="0" max="1" step="0.05" value="0.65" />
                  <span class="setting-val" id="val-vol">65%</span>
                </div>
              </div>
              <div class="setting-row">
                <span>Music</span>
                <label class="toggle-pill">
                  <input type="checkbox" id="set-music-on" checked />
                  <span class="toggle-track"><span class="toggle-label-on">ON</span><span class="toggle-label-off">OFF</span></span>
                </label>
              </div>
              <div class="setting-row">
                <span>Music Volume</span>
                <div class="setting-ctrl">
                  <input type="range" id="set-music-vol" min="0" max="1" step="0.05" value="0.75" />
                  <span class="setting-val" id="val-music-vol">75%</span>
                </div>
              </div>
              <div class="setting-row">
                <span>Player Sound (SFX)</span>
                <label class="toggle-pill">
                  <input type="checkbox" id="set-sfx-on" checked />
                  <span class="toggle-track"><span class="toggle-label-on">ON</span><span class="toggle-label-off">OFF</span></span>
                </label>
              </div>
              <div class="setting-row">
                <span>Player Sound Volume</span>
                <div class="setting-ctrl">
                  <input type="range" id="set-sfx-vol" min="0" max="1" step="0.05" value="0.85" />
                  <span class="setting-val" id="val-sfx-vol">85%</span>
                </div>
              </div>
            </div>

            <div class="settings-section">
              <h3>Controls &amp; Camera</h3>
              <div class="setting-row">
                <span>Mouse Sensitivity</span>
                <div class="setting-ctrl">
                  <input type="range" id="set-sens" min="0.4" max="2.2" step="0.1" value="1.0" />
                  <span class="setting-val" id="val-sens">1.0x</span>
                </div>
              </div>
              <div class="setting-row">
                <span>Camera FOV</span>
                <div class="setting-ctrl">
                  <input type="range" id="set-fov" min="50" max="80" step="2" value="60" />
                  <span class="setting-val" id="val-fov">60°</span>
                </div>
              </div>
              <div class="setting-row">
                <span>Invert Y-Axis</span>
                <label class="toggle-pill">
                  <input type="checkbox" id="set-invert-y" />
                  <span class="toggle-track"><span class="toggle-label-on">ON</span><span class="toggle-label-off">OFF</span></span>
                </label>
              </div>

              <h3 style="margin-top:0.85rem;">Graphics &amp; World</h3>
              <div class="setting-row">
                <span>Graphics Quality</span>
                <select id="set-gfx">
                  <option value="high">High (Ultra Crisp)</option>
                  <option value="medium">Medium</option>
                  <option value="low">Low (Performance)</option>
                </select>
              </div>
              <div class="setting-row">
                <span>Dynamic Shadows</span>
                <label class="toggle-pill">
                  <input type="checkbox" id="set-shadows" checked />
                  <span class="toggle-track"><span class="toggle-label-on">ON</span><span class="toggle-label-off">OFF</span></span>
                </label>
              </div>
              <div class="setting-row">
                <span>Night Rain</span>
                <label class="toggle-pill">
                  <input type="checkbox" id="set-rain" checked />
                  <span class="toggle-track"><span class="toggle-label-on">ON</span><span class="toggle-label-off">OFF</span></span>
                </label>
              </div>
            </div>
          </div>

          <div class="settings-actions">
            <button class="menu-btn secondary-btn" id="btn-settings-reset">Reset Defaults</button>
            <button class="menu-btn" id="btn-settings-back">Back</button>
          </div>
        </div>
      </div>

      <!-- Katana Armory (3-Screen AAA Showcase: Showcase / 360° Preview / Upgrade Forge) -->
      <div class="overlay-screen hidden" id="armory-menu">
        <img class="armory-bg-img" src="/armory-bg.jpg" alt="Armory Scenery" />
        <div class="armory-bg-scrim"></div>
        <!-- Floating Sakura Petals -->
        <div class="armory-scenery" aria-hidden="true">
          <div class="armory-petals">
            <span></span><span></span><span></span><span></span><span></span><span></span>
            <span></span><span></span><span></span><span></span><span></span><span></span>
          </div>
        </div>
        <!-- View 1: Main Sword Showcase -->
        <div class="armory-stage" id="armory-view-showcase">
          <div class="armory-topbar">
            <button class="armory-back-btn" id="btn-armory-back"><span class="armory-back-arrow">&#8592;</span> Back</button>
            <div class="armory-wallet">
              <div class="koban-badge">
                <img class="koban-coin-icon" src="/ui/koban-coin.webp" alt="" aria-hidden="true" />
                <span class="koban-label">Koban</span>
                <span class="koban-val" id="armory-koban">350</span>
              </div>
              <div class="wallet-mats" id="armory-materials" title="Steel · Sakura Wood · Spirit Core"></div>
            </div>
          </div>
          <div class="showcase-layout">
            <!-- Left Vertical Sword Rail -->
            <div class="sword-rail-wrap">
              <button class="rail-arrow" id="rail-up">▲</button>
              <div class="sword-rail" id="armory-rail"></div>
              <button class="rail-arrow" id="rail-down">▼</button>
            </div>

            <!-- Center Showcase Stage -->
            <div class="showcase-center" id="showcase-center">
              <div class="showcase-aura" id="showcase-aura" aria-hidden="true"></div>
              <div class="showcase-crest"></div>
              <div class="showcase-header">
                <div class="sc-chips" id="sc-chips"></div>
                <h1 class="sc-title" id="sc-title">Kusanagi</h1>
                <div class="sc-jp" id="sc-jp">草薙の剣</div>
                <div class="sc-lock-line" id="sc-lock-line"></div>
                <p class="sc-desc" id="sc-desc"></p>
              </div>
              <div class="showcase-canvas-wrap">
                <button class="sc-nav-arrow left" id="sc-prev" title="Previous sword (←)">‹</button>
                <div class="sc-held-stage" id="sc-held-stage">
                  <img class="sc-held-ren" id="sc-held-ren" src="/armory/ren-chokuto.webp" alt="Ren holding the selected sword" />
                  <canvas class="sc-blade-power" id="sc-blade-power" aria-hidden="true"></canvas>
                </div>
                <button class="sc-nav-arrow right" id="sc-next" title="Next sword (→)">›</button>
              </div>
              <div class="sc-key-hint">← → / ↑ ↓ switch sword · Enter equip · drag sword to rotate</div>
            </div>

            <!-- Right Stats, Ability & Upgrade Column -->
            <div class="showcase-right">
              <div class="sc-panel-card sc-ornate-card sc-ability-card" id="sc-ability-card">
                <div class="sc-card-title"><span>✦ Ability</span><span class="sc-card-kanji">技</span></div>
                <div class="sc-ability-row">
                  <div class="sc-ability-orb" id="sc-ab-orb">⚔</div>
                  <div>
                    <div class="sc-ability-name" id="sc-ab-name">Wind Cutter</div>
                    <div class="sc-ability-desc" id="sc-ab-desc"></div>
                  </div>
                </div>
                <div class="sc-ability-meta" id="sc-ab-meta"></div>
              </div>

              <div class="sc-panel-card sc-ornate-card">
                <div class="sc-card-title"><span>Stats</span><span class="sc-vs" id="sc-vs"></span><span class="sc-card-kanji">力</span></div>
                <div id="sc-stats"></div>
              </div>

              <div class="sc-panel-card sc-ornate-card sc-upgrade-trigger" id="btn-open-upgrade">
                <div class="sc-card-title"><span>Upgrade Path</span><span class="sc-card-kanji">鍛</span></div>
                <div class="sc-upg-row">
                  <span id="sc-lv-label">Lv. 1 / 5</span>
                  <span class="sc-upg-arrow">Forge ›</span>
                </div>
                <div class="sc-lv-nodes" id="sc-lv-nodes"></div>
                <div class="sc-next-upg" id="sc-next-upg"></div>
              </div>

              <div class="sc-actions-row">
                <button class="sc-btn-360" id="btn-open-360">⟳ 360° Preview</button>
                <button class="sc-btn-gold" id="btn-equip-buy">⚔ Equip</button>
              </div>
            </div>
          </div>
        </div>

        <!-- View 2: 360° 3D Preview Inspector -->
        <div class="armory-360 hidden" id="armory-view-360">
          <div class="armory-topbar">
            <button class="armory-back-btn" id="btn-360-back">← Back</button>
            <div class="v360-title-wrap">
              <div class="v360-title" id="v360-title">Kusanagi</div>
              <div class="v360-sub">3D Preview</div>
            </div>
            <div style="width:90px"></div>
          </div>
          <div class="v360-stage">
            <button class="v360-nav left" id="btn-360-prev">‹</button>
            <div class="v360-enso-bg"></div>
            <canvas class="v360-canvas" id="armory-360-canvas"></canvas>
            <div class="v360-ring-label">← &nbsp; 360° &nbsp; →</div>
            <button class="v360-nav right" id="btn-360-next">›</button>
            <div class="v360-controls-legend">
              <div>🖱 Rotate</div>
              <div>🔍 Zoom</div>
              <div>✥ Pan</div>
              <button class="v360-reset-btn" id="btn-360-reset">↻ Reset</button>
            </div>
          </div>
          <div class="v360-parts-bar">
            <button class="v360-part-card" data-part="blade"><span>Blade (Hamon)</span></button>
            <button class="v360-part-card" data-part="tsuba"><span>Tsuba (Guard)</span></button>
            <button class="v360-part-card" data-part="tsuka"><span>Tsuka (Handle)</span></button>
            <button class="v360-part-card" data-part="kashira"><span>Kashira (Pommel)</span></button>
            <button class="v360-part-card" data-part="saya"><span>Saya (Scabbard)</span></button>
          </div>
        </div>

        <!-- View 3: Upgrade Sword Forge -->
        <div class="armory-upgrade hidden" id="armory-view-upgrade">
          <div class="forge-banner-kanji">鍛</div>
          <div class="armory-topbar">
            <button class="armory-back-btn" id="btn-upg-back">← Back</button>
            <div class="upg-header-title">
              <div>Upgrade Sword</div>
              <span>強化</span>
            </div>
            <div class="koban-badge"><img class="koban-coin-icon" src="/ui/koban-coin.webp" alt="" aria-hidden="true" /><span class="koban-label">Koban</span> <span class="koban-val" id="upg-koban">350</span></div>
          </div>
          <div class="upg-layout">
            <div class="upg-card-frame" id="upg-card-frame">
              <div class="upg-card-svg" id="upg-card-svg"></div>
              <div class="upg-card-name" id="upg-card-name">Kusanagi</div>
              <span class="sc-rarity" id="upg-card-rarity">LEGENDARY</span>
            </div>
            <div class="upg-right">
              <div class="upg-lv-banner">
                <span id="upg-lv-from">Lv. 1</span>
                <span class="upg-chev">»</span>
                <span id="upg-lv-to">Lv. 2</span>
              </div>
              <div class="sc-panel-card upg-stats-table">
                <div class="upg-stat-row">
                  <span>⚔ Damage</span>
                  <span id="upg-dmg-cur">80</span>
                  <span class="upg-chev">»</span>
                  <b id="upg-dmg-next">88</b>
                  <span class="upg-delta" id="upg-dmg-delta">(+8)</span>
                </div>
                <div class="upg-stat-row">
                  <span>◎ Range</span>
                  <span id="upg-rng-cur">2.0 m</span>
                  <span class="upg-chev">»</span>
                  <b id="upg-rng-next">2.1 m</b>
                  <span class="upg-delta" id="upg-rng-delta">(+0.1)</span>
                </div>
                <div class="upg-stat-row">
                  <span>⚡ Attack Speed</span>
                  <span id="upg-spd-cur">1.0x</span>
                  <span class="upg-chev">»</span>
                  <b id="upg-spd-next">1.05x</b>
                  <span class="upg-delta" id="upg-spd-delta">(+0.05)</span>
                </div>
              </div>
              <div class="sc-panel-card">
                <div class="sc-card-title">Required Materials</div>
                <div class="upg-materials-row">
                  <div class="mat-box"><div class="mat-icon">🪨</div><div class="mat-name">Steel Ingot</div><div class="mat-qty" id="mat-steel">14 / 4</div></div>
                  <div class="mat-box"><div class="mat-icon">🪵</div><div class="mat-name">Sakura Wood</div><div class="mat-qty" id="mat-wood">8 / 2</div></div>
                  <div class="mat-box"><div class="mat-icon">🔮</div><div class="mat-name">Spirit Core</div><div class="mat-qty" id="mat-spirit">3 / 1</div></div>
                </div>
              </div>
              <button class="sc-btn-gold upg-confirm-btn" id="btn-confirm-upgrade">⚒ Upgrade</button>
            </div>
          </div>
        </div>
      </div>

      <!-- End Screen (Victory / Defeat) -->
      <div class="overlay-screen hidden" id="end-menu">
        <div class="title-logo" id="end-title" style="font-size:2.6rem;">MISSION COMPLETE</div>
        <div class="title-sub" id="end-sub">The stolen bundle is secured. Its secret remains sealed.</div>
        <div class="end-reward hidden" id="end-reward"></div>
        <div class="menu-buttons">
          <button class="menu-btn hidden" id="btn-end-next">Next Level</button>
          <button class="menu-btn" id="btn-end-restart">Level Select</button>
          <button class="menu-btn" id="btn-end-home">Main Menu</button>
        </div>
      </div>

      <!-- Sword Forge 2s Loader (Armory Exclusive) -->
      <div class="forge-loader hidden" id="forge-loader">
        <img class="forge-bg-img" src="/armory-loading-bg.jpg" alt="Armory Loading Backdrop" />
        <canvas class="forge-fx-canvas" id="forge-fx-canvas"></canvas>
        <div class="forge-bar-track"><div class="forge-bar-fill" id="forge-fill"></div></div>
      </div>

      <!-- Cinematic Loading Theme -->
      <div class="loading-screen" id="loading-screen">
        <svg width="0" height="0" style="position:absolute">
          <defs>
            <filter id="sharpen-filter" color-interpolation-filters="sRGB">
              <feGaussianBlur in="SourceGraphic" stdDeviation="0.4" result="denoised" />
              <feConvolveMatrix in="denoised" order="3" kernelMatrix="0 -0.22 0 -0.22 1.88 -0.22 0 -0.22 0" preserveAlpha="true" />
            </filter>
            <filter id="dashboard-sharpen" color-interpolation-filters="sRGB">
              <feConvolveMatrix order="3" kernelMatrix="0 -0.45 0 -0.45 2.8 -0.45 0 -0.45 0" preserveAlpha="true" />
            </filter>
          </defs>
        </svg>
        <div class="loading-bg-wrap" id="loading-bg-wrap">
          <video class="loading-bg-img loading-bg-video" src="/loading-animated.mp4" poster="/loading-animated-poster.jpg" autoplay muted loop playsinline preload="auto" aria-label="Shadowborn animated loading art"></video>
          <canvas class="loading-fx-canvas" id="loading-fx-canvas"></canvas>
        </div>
        <div class="loading-vignette"></div>
        <div class="loading-content">
          <div class="loading-eyebrow">影 &nbsp;A JOURNEY BORN FROM LOVE&nbsp; 影</div>
          <div class="loading-title"><span class="font-cursive">Shadowborn</span></div>
          <div class="loading-status" id="loading-status">Entering the Shadows...</div>
          <div class="loading-bar-wrap">
            <div class="dragon-track">
              <canvas class="dragon-canvas" id="dragon-canvas"></canvas>
            </div>
            <div class="loading-progress"><div class="loading-progress-fill" id="loading-fill"></div><span class="loading-progress-gem"></span></div>
            <div class="loading-percent" id="loading-percent">0%</div>
          </div>
          <div class="loading-tip" id="loading-tip">
            "Crouch inside dark Shadow Zones to vanish from enemy sight."
          </div>
        </div>
      </div>
    `;

    this.hud = document.getElementById('hud');
    this.mainMenu = document.getElementById('main-menu');
    this.levelMapMenu = document.getElementById('level-map-menu');
    this.pauseMenu = document.getElementById('pause-menu');
    this.settingsMenu = document.getElementById('settings-menu');
    this.armoryMenu = document.getElementById('armory-menu');
    this.endMenu = document.getElementById('end-menu');
    this.loadingScreen = document.getElementById('loading-screen');
    this.forgeLoader = document.getElementById('forge-loader');
    this.dialogueBox = document.getElementById('dialogue-box');
    this.vignette = document.getElementById('damage-vignette');

    // Apply unique aged Japanese paper & 3D horizontal curls to Main Menu buttons
    document.querySelectorAll('.menu-paper-scroll').forEach((btn, idx) => {
      const seed = 20 + idx;
      const surface = btn.querySelector('.menu-paper-surface');
      const leftCurl = btn.querySelector('.menu-paper-curl.left');
      const rightCurl = btn.querySelector('.menu-paper-curl.right');
      if (surface) {
        surface.style.backgroundImage = `url('${this._getOldPaperTextureUrl(seed)}')`;
      }
      if (leftCurl) {
        leftCurl.style.backgroundImage = `url('${this._getVerticalPaperCurlUrl(true, seed)}')`;
      }
      if (rightCurl) {
        rightCurl.style.backgroundImage = `url('${this._getVerticalPaperCurlUrl(false, seed)}')`;
      }
    });
  }

  bindHandlers(handlers) {
    document.getElementById('btn-new-game').onclick = handlers.onNewGame;
    document.getElementById('btn-levelmap-back').onclick = handlers.onCloseLevelMap;
    document.getElementById('btn-levelmap-home').onclick = handlers.onCloseLevelMap;
    document.getElementById('btn-levelmap-settings').onclick = () => handlers.onOpenSettings('levelmap');
    document.getElementById('btn-continue').onclick = handlers.onContinue;
    document.getElementById('btn-armory').onclick = handlers.onOpenArmory;
    document.getElementById('btn-armory-back').onclick = handlers.onCloseArmory;
    document.getElementById('btn-settings').onclick = () => handlers.onOpenSettings('main');
    document.getElementById('btn-replay-story').onclick = () => handlers.onReplayStory?.();
    document.getElementById('btn-resume').onclick = handlers.onResume;
    document.getElementById('btn-pause-settings').onclick = () => handlers.onOpenSettings('pause');
    document.getElementById('btn-quit-menu').onclick = handlers.onQuitToMenu;
    document.getElementById('btn-settings-back').onclick = handlers.onCloseSettings;
    document.getElementById('btn-settings-reset').onclick = () => handlers.onResetSettings?.();
    document.getElementById('btn-end-next').onclick = () => handlers.onNextLevel?.();
    document.getElementById('btn-end-restart').onclick = handlers.onNewGame;
    document.getElementById('btn-end-home').onclick = handlers.onQuitToMenu;

    // Dashboard hover must NEVER open a page: hover only unrolls that
    // option's parchment scroll (CSS) and plays the hover sound. Pages
    // open only on click (onclick handlers above). Do not add navigation
    // to mouseenter/mouseover.
    document.querySelectorAll('.samurai-btn').forEach((btn) => {
      btn.addEventListener('mouseenter', () => {
        if (!btn.disabled) handlers.onMenuHover?.();
      });
    });

    const soundOn = document.getElementById('set-sound-on');
    const volInput = document.getElementById('set-vol');
    const musicOn = document.getElementById('set-music-on');
    const musicVol = document.getElementById('set-music-vol');
    const sfxOn = document.getElementById('set-sfx-on');
    const sfxVol = document.getElementById('set-sfx-vol');
    const sensInput = document.getElementById('set-sens');
    const fovInput = document.getElementById('set-fov');
    const invertY = document.getElementById('set-invert-y');
    const gfxSelect = document.getElementById('set-gfx');
    const shadowsOn = document.getElementById('set-shadows');
    const rainOn = document.getElementById('set-rain');

    soundOn.onchange = () => handlers.onSettingsChange({ soundEnabled: soundOn.checked });
    volInput.oninput = () => {
      document.getElementById('val-vol').textContent = `${Math.round(volInput.value * 100)}%`;
      handlers.onSettingsChange({ masterVolume: parseFloat(volInput.value) });
    };
    musicOn.onchange = () => handlers.onSettingsChange({ musicEnabled: musicOn.checked });
    musicVol.oninput = () => {
      document.getElementById('val-music-vol').textContent = `${Math.round(musicVol.value * 100)}%`;
      handlers.onSettingsChange({ musicVolume: parseFloat(musicVol.value) });
    };
    sfxOn.onchange = () => handlers.onSettingsChange({ sfxEnabled: sfxOn.checked });
    sfxVol.oninput = () => {
      document.getElementById('val-sfx-vol').textContent = `${Math.round(sfxVol.value * 100)}%`;
      handlers.onSettingsChange({ sfxVolume: parseFloat(sfxVol.value) });
    };
    sensInput.oninput = () => {
      document.getElementById('val-sens').textContent = `${parseFloat(sensInput.value).toFixed(1)}x`;
      handlers.onSettingsChange({ mouseSensitivity: parseFloat(sensInput.value) });
    };
    fovInput.oninput = () => {
      document.getElementById('val-fov').textContent = `${fovInput.value}°`;
      handlers.onSettingsChange({ cameraFov: parseInt(fovInput.value, 10) });
    };
    invertY.onchange = () => handlers.onSettingsChange({ invertY: invertY.checked });
    gfxSelect.onchange = () => handlers.onSettingsChange({ graphicsQuality: gfxSelect.value });
    shadowsOn.onchange = () => handlers.onSettingsChange({ shadowsEnabled: shadowsOn.checked });
    rainOn.onchange = () => handlers.onSettingsChange({ rainEnabled: rainOn.checked });
  }

  applySettingsToInputs(settings) {
    document.getElementById('set-sound-on').checked = settings.soundEnabled !== false;
    document.getElementById('set-vol').value = settings.masterVolume;
    document.getElementById('val-vol').textContent = `${Math.round(settings.masterVolume * 100)}%`;

    document.getElementById('set-music-on').checked = settings.musicEnabled !== false;
    document.getElementById('set-music-vol').value = settings.musicVolume ?? 0.75;
    document.getElementById('val-music-vol').textContent = `${Math.round((settings.musicVolume ?? 0.75) * 100)}%`;

    document.getElementById('set-sfx-on').checked = settings.sfxEnabled !== false;
    document.getElementById('set-sfx-vol').value = settings.sfxVolume ?? 0.85;
    document.getElementById('val-sfx-vol').textContent = `${Math.round((settings.sfxVolume ?? 0.85) * 100)}%`;

    document.getElementById('set-sens').value = settings.mouseSensitivity;
    document.getElementById('val-sens').textContent = `${Number(settings.mouseSensitivity).toFixed(1)}x`;

    document.getElementById('set-fov').value = settings.cameraFov ?? 60;
    document.getElementById('val-fov').textContent = `${settings.cameraFov ?? 60}°`;

    document.getElementById('set-invert-y').checked = Boolean(settings.invertY);
    document.getElementById('set-gfx').value = settings.graphicsQuality;
    document.getElementById('set-shadows').checked = settings.shadowsEnabled !== false;
    document.getElementById('set-rain').checked = settings.rainEnabled !== false;
  }

  setContinueEnabled(enabled) {
    document.getElementById('btn-continue').disabled = !enabled;
  }

  showScreen(name) {
    this.mainMenu.classList.toggle('hidden', name !== 'main');
    this.levelMapMenu.classList.toggle('hidden', name !== 'levelmap');
    this.pauseMenu.classList.toggle('hidden', name !== 'pause');
    this.settingsMenu.classList.toggle('hidden', name !== 'settings');
    this.armoryMenu.classList.toggle('hidden', name !== 'armory');
    this.endMenu.classList.toggle('hidden', name !== 'end');
    this.loadingScreen.classList.toggle('hidden', name !== 'loading');
    if (name === 'loading') this.loadingScreen.querySelector('.loading-bg-video')?.play?.().catch(() => {});
    this.forgeLoader.classList.toggle('hidden', name !== 'forge');
    this.hud.classList.toggle('hidden', name !== 'playing');
    if (name !== 'armory') {
      this.swordPreview.stop();
    }
  }

  renderLevelMap(unlockedLevel, onSelectLevel, preserveSelection = false) {
    const container = document.getElementById('snake-nodes');
    const wrap = document.getElementById('ls-scrolls-wrap');
    const progText = document.getElementById('level-progress-text');
    if (!container) return;

    // Open centred on highest unlocked (Level 1 for new saves); only a
    // user click re-renders with preserveSelection so it doesn't snap back.
    const highestUnlocked = clampLevelIdx(unlockedLevel);
    if (!preserveSelection || this._selectedLevelIdx == null || this._selectedLevelIdx > highestUnlocked) {
      this._selectedLevelIdx = highestUnlocked;
    }
    function clampLevelIdx(v) { return Math.max(0, Math.min(Number(v) || 0, LEVEL_CATALOG.length - 1)); }
    if (progText) {
      progText.textContent = `CHAPTERS COMPLETED: ${Math.min(unlockedLevel, LEVEL_CATALOG.length)} / ${LEVEL_CATALOG.length}`;
    }
    const prevBtn = document.getElementById('ls-prev');
    const nextBtn = document.getElementById('ls-next');
    if (prevBtn) prevBtn.onclick = () => wrap?.scrollBy({ left: -420, behavior: 'smooth' });
    if (nextBtn) nextBtn.onclick = () => wrap?.scrollBy({ left: 420, behavior: 'smooth' });
    const progFill = document.getElementById('level-progress-fill');
    if (progFill) {
      progFill.style.width = `${Math.round((Math.min(unlockedLevel, LEVEL_CATALOG.length) / LEVEL_CATALOG.length) * 100)}%`;
    }

    if (wrap && !wrap._wheelBound) {
      wrap._wheelBound = true;
      wrap.addEventListener(
        'wheel',
        (e) => {
          if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
            e.preventDefault();
            wrap.scrollLeft += e.deltaY;
          }
        },
        { passive: false }
      );
    }

    container.innerHTML = '';
    for (const lvl of LEVEL_CATALOG) {
      const paperUrl = this._getOldPaperTextureUrl(lvl.index);
      const topCurlUrl = this._getPaperCurlUrl(true, lvl.index);
      const bottomCurlUrl = this._getPaperCurlUrl(false, lvl.index);
      const unlocked = lvl.index <= unlockedLevel;
      const isSelected = lvl.index === this._selectedLevelIdx;

      const card = document.createElement('div');
      card.className = `scroll-level-card ${unlocked ? 'unlocked' : 'locked'} ${isSelected ? 'active-glow' : ''}`;
      card.innerHTML = `
        <div class="scroll-bundle-body">
          <div class="scroll-paper-surface" style="background-image: url('${paperUrl}'); background-size: 100% 100%;"></div>
          <div class="scroll-curl top" style="background-image: url('${topCurlUrl}');"></div>
          <div class="scroll-parchment-head">
            <span class="scroll-lvl-num">LEVEL ${lvl.num}</span>
          </div>
          <div class="scroll-art-wrap">
            <img class="scroll-art-img" src="${lvl.image}" alt="${lvl.title}" />
            <div class="scroll-art-vignette"></div>

            <div class="scroll-reveal-info">
              <span class="scroll-jp-sub">${lvl.jpTitle}</span>
              <strong class="scroll-en-title">${lvl.title}</strong>
            </div>

            ${
              unlocked
                ? `<button class="scroll-select-btn" type="button">SELECT</button>`
                : `<div class="scroll-locked-overlay">
                     <svg class="scroll-lock-icon" viewBox="0 0 24 24" fill="currentColor">
                       <path d="M17 9h-1V7a4 4 0 00-8 0v2H7a2 2 0 00-2 2v8a2 2 0 002 2h10a2 2 0 002-2v-8a2 2 0 00-2-2zm-7-2a2 2 0 114 0v2h-4V7z"/>
                     </svg>
                     <span class="scroll-locked-text">LOCKED</span>
                   </div>`
            }
            <div class="scroll-sakura-seal">&#10047;</div>
          </div>
          <div class="scroll-curl bottom" style="background-image: url('${bottomCurlUrl}');"></div>
        </div>
      `;

      if (unlocked) {
        card.onclick = () => {
          if (this._selectedLevelIdx !== lvl.index) {
            this._selectedLevelIdx = lvl.index;
            this.renderLevelMap(unlockedLevel, onSelectLevel, true);
          } else {
            onSelectLevel(lvl.index);
          }
        };
        const btn = card.querySelector('.scroll-select-btn');
        if (btn) {
          btn.onclick = (e) => {
            e.stopPropagation();
            onSelectLevel(lvl.index);
          };
        }
      }
      container.appendChild(card);
    }
    // Centre the selected chapter in view (not locked Level 3).
    // Centre manually inside the horizontal scroller (scrollIntoView could
    // scroll the whole page / fail when row is wider than the wrap).
    const centreSelected = () => {
      const card = container.children[this._selectedLevelIdx];
      if (!card || !wrap) return;
      wrap.scrollLeft = Math.max(0, card.offsetLeft - (wrap.clientWidth - card.offsetWidth) / 2);
    };
    requestAnimationFrame(centreSelected);
    setTimeout(centreSelected, 60);
  }

  // Animated elemental power ON the held blade. Blade line is in
  // fractions of the composite image (grip -> tip), per sword.
  _startBladePower(canvas, sel, elemCol) {
    if (this._bladeRaf) cancelAnimationFrame(this._bladeRaf);
    if (!canvas) return;
    // Measured on the 760x1297 composites: fist/guard at ~(0.905,0.335),
    // blade extends LEFT from the guard. Tips re-measured per artwork.
    const TIPS = { bokuto:[.055,.388], chokuto:[.160,.352], uchigatana:[.090,.392], tachi:[.075,.405],
      wakizashi:[.170,.382], tanto:[.175,.392], nodachi:[.012,.375], kage_no_tachi:[.090,.392],
      kusanagi:[.090,.392], oni_no_ken:[.080,.392], odachi:[.012,.375], kagegama:[.070,.402], raikiri:[.018,.420] };
    const grip = [.905, .335], tip = TIPS[sel.id] || [.09, .39];
    const guard = [.825, .345]; // power starts at guard, not over the fist
    const power = { Common:.45, Rare:.7, Epic:1, Legendary:1.35, Mythical:1.7 }[sel.rarity] || .7;
    const ctx = canvas.getContext('2d');
    const parts = [];
    let last = performance.now(), spawnAcc = 0;
    const frame = (now) => {
      if (!canvas.isConnected || document.getElementById('armory-menu')?.classList.contains('hidden')) return;
      const dt = Math.min(.05, (now - last) / 1000); last = now;
      const r = canvas.getBoundingClientRect();
      if (r.width > 10 && (canvas.width !== Math.round(r.width) || canvas.height !== Math.round(r.height))) {
        canvas.width = Math.round(r.width); canvas.height = Math.round(r.height);
      }
      const W = canvas.width, H = canvas.height;
      const gx = guard[0]*W, gy = guard[1]*H, tx = tip[0]*W, ty = tip[1]*H;
      ctx.clearRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'lighter';
      // Energy core flowing grip -> tip along the blade
      const grad = ctx.createLinearGradient(gx, gy, tx, ty);
      grad.addColorStop(0, 'rgba(255,255,255,.95)');
      grad.addColorStop(.35, elemCol); grad.addColorStop(1, 'rgba(255,255,255,.15)');
      ctx.strokeStyle = grad; ctx.lineCap = 'round';
      ctx.shadowColor = elemCol; ctx.shadowBlur = 16 * power;
      ctx.lineWidth = 3.2 * power;
      ctx.beginPath(); ctx.moveTo(gx, gy);
      const segs = 14;
      for (let i = 1; i <= segs; i++) {
        const t = i / segs;
        const wob = sel.element === 'LIGHTNING' ? (Math.random()-.5) * 9 * power
          : Math.sin(now/140 + t*9) * 2.2 * power;
        const bl = Math.hypot(tx-gx, ty-gy) || 1;
        const px = -(ty-gy)/bl, py = (tx-gx)/bl; // perpendicular to blade
        ctx.lineTo(gx + (tx-gx)*t + px*wob, gy + (ty-gy)*t + py*wob);
      }
      ctx.stroke();
      // Element particles spawning along the blade
      spawnAcc += dt * 46 * power;
      while (spawnAcc > 1) {
        spawnAcc -= 1;
        const t = Math.random();
        const bl2 = Math.hypot(tx-gx, ty-gy) || 1;
        const px2 = -(ty-gy)/bl2, py2 = (tx-gx)/bl2;
        const off = (Math.random()-.5) * 7 * power; // hug the blade surface
        parts.push({ x: gx+(tx-gx)*t + px2*off, y: gy+(ty-gy)*t + py2*off, t: 0,
          life: .35 + Math.random()*.45, s: (2+Math.random()*4.5)*power,
          vx: px2*(Math.random()-.5)*26 + (tx-gx)/bl2*18,
          vy: py2*(Math.random()-.5)*26 + (sel.element==='FIRE' ? -34-Math.random()*26
            : sel.element==='SHADOW' ? -10 : (Math.random()-.5)*18) });
      }
      for (let i = parts.length-1; i >= 0; i--) {
        const p = parts[i]; p.t += dt;
        if (p.t > p.life) { parts.splice(i,1); continue; }
        p.x += p.vx*dt + (sel.element==='WIND' ? -70*dt : 0);
        p.y += p.vy*dt + Math.sin(now/160 + i)*14*dt;
        const a = 1 - p.t/p.life;
        ctx.globalAlpha = a * .9; ctx.fillStyle = elemCol;
        ctx.shadowBlur = 12 * power;
        if (sel.element === 'WIND') { // streaks
          ctx.strokeStyle = elemCol; ctx.lineWidth = 1.6;
          ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + 22*power, p.y - 4); ctx.stroke();
        } else if (sel.element === 'EARTH' || sel.element === 'WOOD') { // dust / leaves
          ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(now/300 + i);
          ctx.fillRect(-p.s/2, -p.s/4, p.s, p.s/2); ctx.restore();
        } else { // flames, sparks, shadow wisps, steel glints
          ctx.beginPath();
          ctx.ellipse(p.x, p.y, p.s*.6, p.s*(sel.element==='FIRE'?1.5:.8), 0, 0, 7);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1; ctx.shadowBlur = 0;
      ctx.globalCompositeOperation = 'source-over';
      this._bladeRaf = requestAnimationFrame(frame);
    };
    this._bladeRaf = requestAnimationFrame(frame);
  }

  renderArmory(armory, onAction, subView = 'showcase') {
    const viewShowcase = document.getElementById('armory-view-showcase');
    const view360 = document.getElementById('armory-view-360');
    const viewUpgrade = document.getElementById('armory-view-upgrade');
    viewShowcase.classList.toggle('hidden', subView !== 'showcase');
    view360.classList.toggle('hidden', subView !== '360');
    viewUpgrade.classList.toggle('hidden', subView !== 'upgrade');

    const selectedId = this._selectedSwordId || armory.equippedSword || SWORD_CATALOG[0].id;
    const selIdx = Math.max(0, SWORD_CATALOG.findIndex((s) => s.id === selectedId));
    const sel = SWORD_CATALOG[selIdx];
    const locked = isSwordLocked(sel, armory.unlockedLevel || 0);
    if (locked && subView === 'upgrade') {
      // e.g. rail-clicking a locked sword while in the forge: bounce back
      // to showcase — locked weapons have no upgrade screen.
      subView = 'showcase';
      viewShowcase.classList.remove('hidden');
      viewUpgrade.classList.add('hidden');
    }
    const owned = !locked && armory.ownedSwords.includes(sel.id);
    const equipped = armory.equippedSword === sel.id;
    const canAfford = armory.koban >= sel.price;
    const rCol = RARITY_COLORS[sel.rarity] || '#9aa0a6';
    const curLv = (armory.swordLevels && armory.swordLevels[sel.id]) || 1;
    const curStats = getSwordStatsAtLevel(sel, curLv);
    const nextStats = getSwordStatsAtLevel(sel, Math.min(5, curLv + 1));

    // Populate Left Vertical Sword Rail
    document.getElementById('armory-koban').textContent = armory.koban;
    document.getElementById('upg-koban').textContent = armory.koban;
    const rail = document.getElementById('armory-rail');
    // Preserve scroll across re-renders: rebuilding used to reset
    // scrollTop to 0, making last cards (Lv.9 Raikiri) unreachable/clipped.
    const savedRailScroll = rail.scrollTop;
    rail.innerHTML = '';
    for (const sword of SWORD_CATALOG) {
      const slot = document.createElement('button');
      const slotLocked = isSwordLocked(sword, armory.unlockedLevel || 0);
      slot.className = `rail-slot${sword.id === sel.id ? ' active' : ''}${armory.equippedSword === sword.id ? ' equipped' : ''}${slotLocked ? ' locked' : ''}`;
      slot.style.setProperty('--rarity-col', RARITY_COLORS[sword.rarity] || '#9aa0a6');
      slot.title = slotLocked ? `${sword.name} — ${sword.element} · Unlock: Clear Level ${sword.unlockLevel}` : sword.name;
      const sub = [sword.element ? `<span class="rail-element element-${sword.element.toLowerCase()}">${sword.element}</span>` : '', slotLocked ? `<span class="rail-lock">🔒 Lv.${sword.unlockLevel}</span>` : ''].filter(Boolean).join('');
      slot.innerHTML = `<span class="rail-thumb">${buildSwordThumbnailSVG(sword)}</span><span class="rail-meta"><span class="rail-name">${sword.name}</span>${sub ? `<span class="rail-sub">${sub}</span>` : ''}</span>`;
      slot.onclick = () => {
        this._selectedSwordId = sword.id;
        this.renderArmory(armory, onAction, subView);
      };
      rail.appendChild(slot);
    }

    rail.scrollTop = savedRailScroll;
    rail.querySelector('.rail-slot.active')?.scrollIntoView({ block: 'nearest' });
    const railStep = () => (rail.querySelector('.rail-slot')?.offsetHeight || 64) + 8;
    document.getElementById('rail-up').onclick = () => { rail.scrollBy({ top: -railStep(), behavior: 'smooth' }); };
    document.getElementById('rail-down').onclick = () => { rail.scrollBy({ top: railStep(), behavior: 'smooth' }); };

    if (subView === 'showcase') {
      viewShowcase.style.setProperty('--rarity-col', rCol);
      const ELEM = { FIRE:['#ff7a2f','🔥'], SHADOW:['#b07cff','🌑'], LIGHTNING:['#7dd3fc','⚡'], WIND:['#5eead4','🍃'], EARTH:['#d4a359','⛰'], WOOD:['#a3c585','🌿'], STEEL:['#cbd5e1','⚔'] };
      const [elemCol, elemIcon] = ELEM[sel.element] || ['#e6c15a','⚔'];
      viewShowcase.style.setProperty('--elem-col', elemCol);
      const mats0 = armory.materials || { steel:0, wood:0, spirit:0 };
      document.getElementById('armory-materials').innerHTML =
        `<span>🪨 ${mats0.steel}</span><span>🪵 ${mats0.wood}</span><span>🔮 ${mats0.spirit}</span>`;
      document.getElementById('sc-title').textContent = sel.name;
      document.getElementById('sc-jp').textContent = sel.jpName || '';
      document.getElementById('sc-desc').textContent = sel.desc || '';
      document.getElementById('sc-chips').innerHTML =
        `<span class="sc-chip rarity" style="--chip:${rCol}">${sel.rarity.toUpperCase()}</span>` +
        `<span class="sc-chip element" style="--chip:${elemCol}">${elemIcon} ${sel.element || ''}</span>` +
        `<span class="sc-chip">${sel.weaponType || 'Blade'}</span>` +
        (equipped ? '<span class="sc-chip equipped-chip">✓ EQUIPPED</span>' : owned ? '<span class="sc-chip owned-chip">OWNED</span>' : '');
      const lockLine = document.getElementById('sc-lock-line');
      lockLine.textContent = locked ? `🔒 Sealed — Clear Level ${sel.unlockLevel} to unlock` : '';
      lockLine.className = `sc-lock-line${locked ? ' is-locked' : ''}`;

      // Stats with animated bars + comparison vs equipped
      const eqSword = SWORD_CATALOG.find((x) => x.id === armory.equippedSword) || sel;
      const eqLv = (armory.swordLevels && armory.swordLevels[eqSword.id]) || 1;
      const eqStats = getSwordStatsAtLevel(eqSword, eqLv);
      document.getElementById('sc-vs').textContent = equipped ? 'equipped' : `vs ${eqSword.name}`;
      const rows = [
        ['⚔ Damage', curStats.damage, eqStats.damage, 120, (v) => v],
        ['◎ Range', curStats.range, eqStats.range, 3.0, (v) => `${v.toFixed(1)} m`],
        ['⚡ Speed', curStats.attackSpeed, eqStats.attackSpeed, 2.0, (v) => `${v}x`],
      ];
      document.getElementById('sc-stats').innerHTML = rows.map(([label, val, eq, max, fmt]) => {
        const diff = Math.round((val - eq) * 100) / 100;
        const diffHtml = equipped || diff === 0 ? '<span class="sc-diff same">—</span>'
          : `<span class="sc-diff ${diff > 0 ? 'up' : 'down'}">${diff > 0 ? '▲ +' : '▼ '}${fmt(Math.abs(diff))}</span>`;
        return `<div class="sc-stat"><div class="sc-stat-head"><span>${label}</span><b>${fmt(val)}</b>${diffHtml}</div>` +
          `<div class="sc-bar"><div class="sc-bar-fill" style="width:${Math.min(100, (val / max) * 100)}%"></div></div></div>`;
      }).join('');

      // Ability card (prominent)
      document.getElementById('sc-ab-orb').textContent = elemIcon;
      document.getElementById('sc-ab-name').textContent = sel.abilityName;
      document.getElementById('sc-ab-desc').textContent = sel.abilityDesc || sel.special;
      document.getElementById('sc-ab-meta').innerHTML =
        `<div><label>Element</label><b style="color:${elemCol}">${sel.element || '—'}</b></div>` +
        `<div><label>Cooldown</label><b>${sel.abilityCooldown || '—'}</b></div>` +
        `<div><label>Effect</label><b>${sel.abilityEffect || '—'}</b></div>` +
        `<div><label>Unlock</label><b>${locked ? `🔒 Clear Level ${sel.unlockLevel}` : sel.unlockLevel ? `Level ${sel.unlockLevel} ✓` : 'Available'}</b></div>`;

      // Upgrade path Lv1-5
      document.getElementById('sc-lv-label').textContent = `Lv. ${curLv} / 5`;
      document.getElementById('sc-lv-nodes').innerHTML = [1,2,3,4,5].map((lv) => {
        const st = getSwordStatsAtLevel(sel, lv);
        return `<div class="sc-lv-node${lv <= curLv ? ' done' : ''}${lv === curLv + 1 ? ' next' : ''}" title="Lv.${lv} · DMG ${st.damage}"><span>${lv}</span><small>${st.damage}</small></div>${lv < 5 ? '<div class="sc-lv-link"></div>' : ''}`;
      }).join('');
      const nextEl = document.getElementById('sc-next-upg');
      if (locked) nextEl.innerHTML = `🔒 Upgrade sealed until Level ${sel.unlockLevel} is cleared`;
      else if (!owned) nextEl.innerHTML = `Buy for <b><img class="koban-coin-icon koban-coin-inline" src="/ui/koban-coin.webp" alt="" aria-hidden="true" /> ${sel.price} Koban</b> to unlock upgrades`;
      else if (curLv >= 5) nextEl.innerHTML = '★ MAX LEVEL — fully forged';
      else {
        const req = curStats.cost;
        nextEl.innerHTML = `Next Lv.${curLv + 1}: DMG ${curStats.damage} → <b>${nextStats.damage}</b> (+${nextStats.damage - curStats.damage}) · Cost 🪨${req.steel} 🪵${req.wood} 🔮${req.spirit}`;
      }

      const equipBtn = document.getElementById('btn-equip-buy');
      equipBtn.disabled = locked || equipped || (!owned && !canAfford);
      equipBtn.className = `sc-btn-gold${equipped ? ' is-equipped' : ''}${!owned && !locked ? ' is-buy' : ''}`;
      equipBtn.innerHTML = locked ? `🔒 Clear Level ${sel.unlockLevel} to Unlock`
        : equipped ? '✓ Equipped' : owned ? '⚔ Equip'
        : canAfford ? `Buy • <img class="koban-coin-icon koban-coin-inline" src="/ui/koban-coin.webp" alt="" aria-hidden="true" /> ${sel.price} Koban`
        : `Need <img class="koban-coin-icon koban-coin-inline" src="/ui/koban-coin.webp" alt="" aria-hidden="true" /> ${sel.price} Koban`;
      equipBtn.onclick = equipBtn.disabled ? null : () => onAction(sel.id, 'equipOrBuy');

      document.getElementById('btn-open-360').onclick = () => this.renderArmory(armory, onAction, '360');
      const upgCard = document.getElementById('btn-open-upgrade');
      upgCard.style.display = locked ? 'none' : '';
      upgCard.onclick = locked ? null : () => this.renderArmory(armory, onAction, 'upgrade');

      // Prev/next + keyboard navigation (bound once, uses latest state)
      const step = (d) => {
        const i = (selIdx + d + SWORD_CATALOG.length) % SWORD_CATALOG.length;
        this._selectedSwordId = SWORD_CATALOG[i].id;
        this.renderArmory(armory, onAction, 'showcase');
      };
      document.getElementById('sc-prev').onclick = () => step(-1);
      document.getElementById('sc-next').onclick = () => step(1);
      this._armoryNav = { step, equip: () => { if (!equipBtn.disabled) equipBtn.click(); } };
      if (!this._armoryKeyBound) {
        this._armoryKeyBound = true;
        window.addEventListener('keydown', (e) => {
          if (document.getElementById('armory-menu')?.classList.contains('hidden')) return;
          if (document.getElementById('armory-view-showcase')?.classList.contains('hidden')) return;
          if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); this._armoryNav?.step(1); }
          else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); this._armoryNav?.step(-1); }
          else if (e.key === 'Enter') { this._armoryNav?.equip(); }
        });
      }

      // Switch transition
      const centre = document.getElementById('showcase-center');
      centre.classList.remove('sword-switch');
      void centre.offsetWidth;
      centre.classList.add('sword-switch');

      // No stand: Ren holds the selected sword (pre-composited art),
      // with animated elemental power flowing along the blade.
      const heldImg = document.getElementById('sc-held-ren');
      heldImg.src = `/armory/ren-${sel.id}.webp`;
      heldImg.alt = `Ren holding ${sel.name}`;
      // Blade-length scale from weapon range, anchored at the fist so the
      // grip never moves: Tanto (0.8m) visibly short, Odachi (2.6m) long.
      const stage = document.getElementById('sc-held-stage');
      const bladeScale = Math.max(0.68, Math.min(1.17, 0.52 + sel.range * 0.25));
      if (stage) stage.style.setProperty('--blade-scale', bladeScale.toFixed(3));
      this._startBladePower(document.getElementById('sc-blade-power'), sel, elemCol);
    } else if (subView === '360') {
      document.getElementById('v360-title').textContent = sel.name;
      // Correct part labels per weapon type (no katana labels on bokuto/tanto).
      const partLabels = {
        bokuto: ['Wooden Blade', 'Tsuba (Guard)', 'Tsuka (Grip)', 'End Cap', 'Practice Sheath'],
        tanto: ['Short Blade', 'Tsuba (Guard)', 'Tsuka (Handle)', 'Kashira (Pommel)', 'Saya (Sheath)'],
        nodachi: ['Long Blade (Hamon)', 'Tsuba (Guard)', 'Long Tsuka (Handle)', 'Kashira (Pommel)', 'Saya (Scabbard)'],
        wakizashi: ['Short Blade (Hamon)', 'Tsuba (Guard)', 'Tsuka (Handle)', 'Kashira (Pommel)', 'Saya (Scabbard)'],
        odachi: ['Long Fire Blade (Hamon)', 'Tsuba (Guard)', 'Long Tsuka (Handle)', 'Kashira (Pommel)', 'Saya (Scabbard)'],
        kagegama: ['Sickle Blade (Kama)', 'Chain (Kusari)', 'Handle (Tsuka)', 'Weighted End (Fundo)', 'Chain Wrap'],
        raikiri: ['Lightning Blade (Hamon)', 'Tsuba (Guard)', 'Tsuka (Handle)', 'Kashira (Pommel)', 'Saya (Scabbard)'],
      }[sel.id] || ['Blade (Hamon)', 'Tsuba (Guard)', 'Tsuka (Handle)', 'Kashira (Pommel)', 'Saya (Scabbard)'];
      view360.querySelectorAll('.v360-part-card span').forEach((el, i) => { el.textContent = partLabels[i]; });
      const prevW = SWORD_CATALOG[(selIdx - 1 + SWORD_CATALOG.length) % SWORD_CATALOG.length];
      const nextW = SWORD_CATALOG[(selIdx + 1) % SWORD_CATALOG.length];
      const prevBtn360 = document.getElementById('btn-360-prev');
      const nextBtn360 = document.getElementById('btn-360-next');
      prevBtn360.innerHTML = `&#8249;<span class="v360-nav-name">${prevW.name}</span>`;
      nextBtn360.innerHTML = `<span class="v360-nav-name">${nextW.name}</span>&#8250;`;
      prevBtn360.title = `Previous: ${prevW.name}`;
      nextBtn360.title = `Next: ${nextW.name}`;
      document.getElementById('btn-360-back').onclick = () => this.renderArmory(armory, onAction, 'showcase');
      document.getElementById('btn-360-reset').onclick = () => this.swordPreview.resetCamera();
      document.getElementById('btn-360-prev').onclick = () => {
        const prev = SWORD_CATALOG[(selIdx - 1 + SWORD_CATALOG.length) % SWORD_CATALOG.length];
        this._selectedSwordId = prev.id;
        this.renderArmory(armory, onAction, '360');
      };
      document.getElementById('btn-360-next').onclick = () => {
        const next = SWORD_CATALOG[(selIdx + 1) % SWORD_CATALOG.length];
        this._selectedSwordId = next.id;
        this.renderArmory(armory, onAction, '360');
      };
      view360.querySelectorAll('.v360-part-card').forEach((btn) => {
        btn.classList.remove('active');
        btn.onclick = () => {
          view360.querySelectorAll('.v360-part-card').forEach((b) => b.classList.remove('active'));
          btn.classList.add('active');
          this.swordPreview.focusPart(btn.dataset.part);
        };
      });
      this.swordPreview.attach(document.getElementById('armory-360-canvas'), sel, 'inspect360');
    } else if (subView === 'upgrade') {
      this.swordPreview.stop();
      viewUpgrade.style.setProperty('--rarity-col', rCol);
      document.getElementById('btn-upg-back').onclick = () => this.renderArmory(armory, onAction, 'showcase');
      document.getElementById('upg-card-svg').innerHTML = buildSwordThumbnailSVG(sel);
      document.getElementById('upg-card-name').textContent = sel.name;
      document.getElementById('upg-card-rarity').textContent = sel.rarity.toUpperCase();

      const isMax = curLv >= 5;
      document.getElementById('upg-lv-from').textContent = `Lv. ${curLv}`;
      document.getElementById('upg-lv-to').textContent = isMax ? 'MAX' : `Lv. ${curLv + 1}`;
      document.getElementById('upg-dmg-cur').textContent = curStats.damage;
      document.getElementById('upg-dmg-next').textContent = nextStats.damage;
      document.getElementById('upg-dmg-delta').textContent = isMax ? '(MAX)' : `(+${nextStats.damage - curStats.damage})`;
      document.getElementById('upg-rng-cur').textContent = `${curStats.range.toFixed(1)} m`;
      document.getElementById('upg-rng-next').textContent = `${nextStats.range.toFixed(1)} m`;
      document.getElementById('upg-rng-delta').textContent = isMax ? '(MAX)' : `(+${(nextStats.range - curStats.range).toFixed(1)})`;
      document.getElementById('upg-spd-cur').textContent = `${curStats.attackSpeed}x`;
      document.getElementById('upg-spd-next').textContent = `${nextStats.attackSpeed}x`;
      document.getElementById('upg-spd-delta').textContent = isMax ? '(MAX)' : `(+${(nextStats.attackSpeed - curStats.attackSpeed).toFixed(2)})`;

      const mats = armory.materials || { steel: 0, wood: 0, spirit: 0 };
      const req = curStats.cost;
      document.getElementById('mat-steel').textContent = `${mats.steel} / ${req.steel}`;
      document.getElementById('mat-wood').textContent = `${mats.wood} / ${req.wood}`;
      document.getElementById('mat-spirit').textContent = `${mats.spirit} / ${req.spirit}`;

      const hasMats = mats.steel >= req.steel && mats.wood >= req.wood && mats.spirit >= req.spirit;
      const upgBtn = document.getElementById('btn-confirm-upgrade');
      upgBtn.disabled = !owned || isMax || !hasMats;
      upgBtn.textContent = locked ? `🔒 Clear Level ${sel.unlockLevel} to Unlock` : !owned ? 'Own Sword to Upgrade' : isMax ? 'Max Level Reached' : '⚒ Upgrade';
      upgBtn.onclick = upgBtn.disabled ? null : () => onAction(sel.id, 'upgrade');
    }
  }

  setLoadingProgress(percent, statusText, tipText) {
    const clamped = Math.max(0, Math.min(100, percent));
    document.getElementById('loading-fill').style.width = `${clamped}%`;
    document.getElementById('loading-percent').textContent = `${Math.round(clamped)}%`;
    if (statusText) document.getElementById('loading-status').textContent = statusText;
    if (tipText) document.getElementById('loading-tip').textContent = tipText;
  }

  setForgeProgress(percent) {
    const clamped = Math.max(0, Math.min(100, Math.round(percent)));
    document.getElementById('forge-fill').style.width = `${clamped}%`;
  }

  showEndScreen(victory, details = null) {
    const nextBtn = document.getElementById('btn-end-next');
    if (victory && details) {
      const rank = details.levelTime < 90 && details.secretsFound > 0 ? 'S' : details.levelTime < 150 ? 'A' : 'B';
      const isFinal = details.levelIdx >= LEVEL_CATALOG.length - 1;
      document.getElementById('end-title').textContent = isFinal ? 'SHADOWBORN — LEGEND COMPLETE' : `LEVEL ${details.levelIdx + 1} COMPLETE`;
      document.getElementById('end-sub').textContent = isFinal
        ? `Rank ${rank} • Secrets: ${details.secretsFound}/1 • The palace token points to the truth.`
        : `Rank ${rank} • Secrets: ${details.secretsFound}/1 • Next chapter unlocked.`;
      const rewardEl = document.getElementById('end-reward');
      rewardEl.innerHTML = `<img class="koban-coin-icon koban-coin-spin koban-coin-reward" src="/ui/koban-coin.webp" alt="" aria-hidden="true" /><span>+${details.rewardKoban} Koban</span>`;
      rewardEl.classList.remove('hidden');
      if (nextBtn) nextBtn.classList.toggle('hidden', isFinal);
    } else {
      document.getElementById('end-title').textContent = victory ? 'MISSION COMPLETE' : 'FALLEN IN SHADOW';
      document.getElementById('end-sub').textContent = victory
        ? 'The palace guard\'s token is yours. Who sent them to Sakura Village?'
        : 'Ren has fallen. Rise — your father still waits for answers.';
      if (nextBtn) nextBtn.classList.add('hidden');
      document.getElementById('end-reward')?.classList.add('hidden');
    }
    this.showScreen('end');
  }

  setPrompt(text) {
    this.setActionPrompt(text);
  }

  setMission(title, objective) {
    document.getElementById('mission-title').textContent = title;
    document.getElementById('mission-obj').textContent = objective;
  }

  setActionPrompt(text) {
    const el = document.getElementById('action-prompt');
    el.textContent = text;
    el.classList.toggle('visible', Boolean(text));
  }

  showDialogue(speaker, text) {
    document.body.classList.add('cinematic');
    document.getElementById('dialogue-speaker').textContent = speaker;
    document.getElementById('dialogue-text').textContent = text;
    this.dialogueBox.classList.add('visible');
  }

  hideDialogue() {
    document.body.classList.remove('cinematic');
    this.dialogueBox.classList.remove('visible');
  }

  flashDamage() {
    this.vignette.classList.add('hit');
    setTimeout(() => this.vignette.classList.remove('hit'), 220);
  }

  updateHUD(ren, awarenessInfo, boss) {
    if (!this._hudEls) {
      const ids = ['hp-text','hp-bar','shadow-text','shadow-bar','stamina-bar','shuriken-count','smoke-count','stealth-badge','stealth-label','awareness-ind','boss-bar-wrap','boss-hp-bar'];
      this._hudEls = {};
      for (const id of ids) this._hudEls[id] = document.getElementById(id);
      this._hudCache = {};
    }
    const el = this._hudEls;
    const cache = this._hudCache;
    const setText = (key, node, value) => {
      if (cache[key] !== value) { cache[key] = value; node.textContent = value; }
    };
    const setWidth = (key, node, pct) => {
      const v = Math.round(pct * 2) / 2; // 0.5% steps, avoids style churn
      if (cache[key] !== v) { cache[key] = v; node.style.width = `${v}%`; }
    };
    setText('hp', el['hp-text'], Math.ceil(ren.health));
    setWidth('hpw', el['hp-bar'], (ren.health / ren.maxHealth) * 100);
    setText('sh', el['shadow-text'], Math.floor(ren.shadowEnergy));
    setWidth('shw', el['shadow-bar'], (ren.shadowEnergy / ren.maxShadowEnergy) * 100);
    setWidth('stw', el['stamina-bar'], (ren.stamina / ren.maxStamina) * 100);
    setText('shu', el['shuriken-count'], ren.shurikens);
    setText('smo', el['smoke-count'], ren.smokeBombs);

    const stealthState = ren.isHiddenInShadow ? 'hidden' : ren.isCrouching ? 'crouch' : 'exposed';
    if (cache.stealth !== stealthState) {
      cache.stealth = stealthState;
      el['stealth-badge'].classList.toggle('hidden-in-shadow', stealthState === 'hidden');
      el['stealth-label'].textContent =
        stealthState === 'hidden' ? 'Hidden in Shadow' : stealthState === 'crouch' ? 'Crouching' : 'Exposed';
    }

    const awState = awarenessInfo.anyAlert ? 'alert' : awarenessInfo.maxAwareness > 25 ? 'suspicious' : 'none';
    if (cache.aw !== awState) {
      cache.aw = awState;
      const awInd = el['awareness-ind'];
      awInd.classList.toggle('visible', awState !== 'none');
      awInd.classList.toggle('alert', awState === 'alert');
      if (awState === 'alert') awInd.textContent = 'COMBAT ALERT';
      else if (awState === 'suspicious') awInd.textContent = 'SUSPICIOUS';
    }

    if (boss) {
      if (!cache.boss) { cache.boss = true; el['boss-bar-wrap'].classList.add('visible'); }
      setWidth('bossw', el['boss-hp-bar'], (boss.health / boss.maxHealth) * 100);
    } else if (cache.boss) {
      cache.boss = false;
      el['boss-bar-wrap'].classList.remove('visible');
    }
  }
}
