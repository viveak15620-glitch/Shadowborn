// SHADOWBORN v29 — Map 1: Sakura Village + Map 2: Bamboo Forest (pure 2D)
// v28: Level-2 dark night, big bright moon/stars, realistic swaying
//      grass surface, floating background leaves (all lag-capped).
// v27: realistic bamboo/scaffolds/bloodied spikes, new outfits, harder enemies.
// v26: Level-2 freeze fix, adaptive DPR/quality, pre-rendered bamboo,
// cached gradients, per-frame Ren sword-grip anchors, enemy pattern bag.
// Canvas renderer, fixed-timestep simulation, DPR-aware crisp scaling.
// Controls: A/D or ←/→ move · Shift run · Space/W/↑ jump (again mid-air
//           = frontflip double jump) · J light attack
//           K heavy attack · mouse/trackpad click = light attack toward
//           click side · F/U unlimited ninja stars · H/R heal spell ·
//           L tap = dodge (i-frames), hold = block · Esc/P pause

const VIEW_H = 1080;          // virtual design height; everything scales from this
const GROUND_Y = 925;         // feet line in virtual units
const WORLD_W = 5600;
const REN_H = 192;            // Ren's on-screen height at 1080p
const GRAVITY = 2600;
const STEP = 1 / 120;         // fixed simulation timestep
const GATE_X = 4970;          // sealed village gate before the leader arena
const TOTAL_ENEMIES = 10;     // 7 bandits + 2 archers + Bandit Leader

const PLATFORMS = [
  // Archer houses: the platform IS the main roof ridge of a proper ancient
  // Japanese house (drawn by _drawArcherHouse); the annex step-roofs below
  // let Ren climb ground -> annex -> main ridge in two fair jumps.
  { x: 980, y: 560, w: 340, house: 1, annex: { x: 795, w: 190, y: 745 } },
  { x: 1520, y: 625, w: 300 },
  { x: 2480, y: 745, w: 360 },
  { x: 3150, y: 615, w: 320 },
  { x: 3980, y: 560, w: 360, house: 2, annex: { x: 3795, w: 190, y: 745 } },
  { x: 4520, y: 625, w: 300 },
  { x: 795, y: 745, w: 190, skipDraw: true },  // house 1 annex roof
  { x: 3795, y: 745, w: 190, skipDraw: true }, // house 2 annex roof
];
const CHECKPOINTS = [2150, 3850];
const SAKURA_SPOTS = [
  { x: 1150, y: 505 }, { x: 1670, y: 570 }, { x: 2660, y: 690 },
  { x: 3310, y: 560 }, { x: 4160, y: 505 }, { x: 4670, y: 570 },
];
// Collectible Koban coins (+10 each): just 10, well placed — a few on
// the street to teach collecting, the rest rewarding rooftop climbs.
const COIN_SPOTS = [
  { x: 660, y: 800 },                 // street, before first archer house
  { x: 1150, y: 500 },                // archer house 1 roof ridge
  { x: 1670, y: 565 },                // rooftop platform
  { x: 2150, y: 760 },                // checkpoint 1
  { x: 2660, y: 685 },                // mid platform
  { x: 3310, y: 555 },                // high platform
  { x: 3850, y: 760 },                // checkpoint 2 approach
  { x: 4160, y: 500 },                // archer house 2 roof ridge
  { x: 4670, y: 565 },                // last rooftop
  { x: 5100, y: 760 },                // before the Bandit Leader
];
// Enemy sword patterns: each has its own windup pose, telegraph icon /
// colour, strike motion, reach and damage — read the icon, dodge/block.
// Angles are arm angles (blade = arm - 0.42 unless bladeWind/Strike set).
const ATTACK_PATTERNS = {
  chop:  { wind: 0.5,  strike: 0.18, recover: 1.75, reach: 152, dmgMul: 1.0,  lunge: 135, windAngle: -2.12, strikeAngle: 1.08, icon: '↓', color: '#ffd76a', name: 'Overhead Chop' },
  sweep: { wind: 0.42, strike: 0.2,  recover: 1.6,  reach: 168, dmgMul: 0.88,  lunge: 95,  windAngle: -1.55, strikeAngle: 0.85, icon: '↔', color: '#ffb84d', name: 'Horizontal Sweep' },
  thrust:{ wind: 0.48, strike: 0.16, recover: 1.7,  reach: 185, dmgMul: 1.0, lunge: 300, windAngle: 1.65,  strikeAngle: 0.02, bladeWind: -0.15, bladeStrike: -0.05, icon: '→', color: '#9fd8ff', name: 'Thrust Lunge' },
  spin:  { wind: 0.62, strike: 0.36, recover: 2.0,  reach: 172, dmgMul: 1.0,  lunge: 40,  windAngle: -0.7,  strikeAngle: -0.7, spin: true, bothSides: true, icon: '⟳', color: '#ff8fb3', name: 'Spinning Slash' },
  combo: { wind: 0.44, strike: 0.16, recover: 1.85, reach: 155, dmgMul: 0.5, lunge: 150, windAngle: -1.9,  strikeAngle: 0.75, combo: true, icon: '✕', color: '#c9a7ff', name: 'Two-Hit Combo' },
};
// Archers restored: rooftop bowmen on the tiled platforms (platform index
// into PLATFORMS). They keep their distance and shoot telegraphed arrows.
const ARCHER_SPAWNS = [
  // First house is a teaching fight: slower first shot, longer aim/cooldown.
  { x: 1120, platform: 0, hp: 36, dmg: 8, speed: 88, tint: '#3e4a3a', firstCd: 2.4, aimTime: 0.82, shootCd: 3.1 },
  { x: 4180, platform: 4, hp: 36, dmg: 8, speed: 96, tint: '#4a3b52', firstCd: 1.2, aimTime: 0.68, shootCd: 2.7 },
];
const ENEMY_SPAWNS = [
  { x: 1350, hp: 54, dmg: 11, speed: 96, tint: '#5a4632' },
  { x: 1850, hp: 54, dmg: 11, speed: 106, tint: '#4a3b52' },
  { x: 2620, hp: 72, dmg: 11, speed: 112, tint: '#5a4632' },
  { x: 3050, hp: 72, dmg: 11, speed: 116, tint: '#3e4a3a' },
  { x: 3600, hp: 90, dmg: 12, speed: 120, tint: '#4a3b52' },
  { x: 4250, hp: 90, dmg: 12, speed: 124, tint: '#5a4632' },
  { x: 4750, hp: 108, dmg: 12, speed: 128, tint: '#3e4a3a' },
  { x: 5220, hp: 252, dmg: 14, speed: 136, tint: '#6e2430', leader: true },
];

// Enemy dressing: every bandit/archer/leader wears a distinct outfit —
// kimono colour + woven pattern, double collar, patterned sash, arm guards,
// leg wraps, footwear and headwear all vary; leader is ornate crimson/gold.
const ENEMY_OUTFITS = [
  // v27 new dressing: midnight indigo + silver, headband, boots
  { cloth:'#24365e', light:'#3d5a8f', dark:'#131f38', inner:'#e8eef7', trim:'#c7d6ee', sash:'#101a2e', accent:'#d8b25c', trouser:'#1b2436', wrap:'#8ea6c4', guard:'#1c2c4a', pattern:'waves', head:'headband', foot:'boot', skin:'#dca67e', skinShade:'#b97f58' },
  // burgundy + antique gold, kasa, sandals
  { cloth:'#6d1f2c', light:'#96404e', dark:'#3f1119', inner:'#f3e3c2', trim:'#e6c37a', sash:'#2c1418', accent:'#e6c37a', trouser:'#2e2026', wrap:'#b08a5e', guard:'#4a1c24', pattern:'diamonds', head:'kasa', foot:'sandal', hat:'#c9a86a', hatDark:'#8a6c3c', skin:'#c98f66', skinShade:'#a06a45' },
  // emerald bamboo-green, hood, tabi
  { cloth:'#1f5c40', light:'#35805c', dark:'#123626', inner:'#e9e4c8', trim:'#bfe3b0', sash:'#173d2b', accent:'#e8c766', trouser:'#22352a', wrap:'#93b48c', guard:'#1a4630', pattern:'stripes', head:'hood', foot:'tabi', skin:'#e2b088', skinShade:'#bc855c' },
  // rust orange + charcoal, headband, boots
  { cloth:'#9a4a22', light:'#c06a38', dark:'#5c2a12', inner:'#f2dfc0', trim:'#f0c184', sash:'#33231c', accent:'#2e2a33', trouser:'#33302e', wrap:'#b58a62', guard:'#5e341e', pattern:'checks', head:'headband', foot:'boot', skin:'#d39a70', skinShade:'#ab744d' },
  // royal violet + lilac, kasa, sandals
  { cloth:'#4b2a6e', light:'#6d4596', dark:'#2b1844', inner:'#efe4f7', trim:'#d3b8f0', sash:'#2a1a40', accent:'#e8b8d8', trouser:'#2e2440', wrap:'#a58cc0', guard:'#3a2560', pattern:'sakura', head:'kasa', foot:'sandal', hat:'#bfa06e', hatDark:'#7d653c', skin:'#e6b48e', skinShade:'#c08a5f' },
  // deep teal-black + brass, hood, boots
  { cloth:'#17494d', light:'#286e72', dark:'#0d2c2f', inner:'#dceeed', trim:'#9fd8d2', sash:'#102f33', accent:'#d9a441', trouser:'#1e2e30', wrap:'#7fa8a8', guard:'#153e42', pattern:'waves', head:'hood', foot:'boot', skin:'#cf986e', skinShade:'#a8734c' },
  // sand / desert tan + crimson, headband, tabi
  { cloth:'#a67c3f', light:'#c69c5c', dark:'#6e4f24', inner:'#f7ecd2', trim:'#f0dcae', sash:'#7e2430', accent:'#8e2432', trouser:'#4a3a26', wrap:'#c4a878', guard:'#6e522c', pattern:'diamonds', head:'headband', foot:'tabi', skin:'#dda87c', skinShade:'#b98258' },
  // LEADER/CAPTAIN: black + crimson + gold lamellar
  { cloth:'#2a222c', light:'#463a4a', dark:'#17121a', inner:'#f0ddc4', trim:'#e7be69', sash:'#9d2233', accent:'#e7be69', trouser:'#241c26', wrap:'#c7a24d', guard:'#3a2430', pattern:'diamonds', head:'kasa', foot:'boot', hat:'#8a6c3c', hatDark:'#57401f', skin:'#dca67e', skinShade:'#b97f58' },
  // archer: moss green + vermilion, hood, tabi
  { cloth:'#3d5a2a', light:'#5c7f42', dark:'#243818', inner:'#ece5c4', trim:'#cfe0ae', sash:'#2c4020', accent:'#d84a2a', trouser:'#2c3826', wrap:'#93b48c', guard:'#2f4a24', pattern:'sakura', head:'hood', foot:'tabi', skin:'#e2b088', skinShade:'#bc855c' },
  // archer: plum-black + gold, headband, sandals
  { cloth:'#3a2340', light:'#583a63', dark:'#211329', inner:'#f0e2f2', trim:'#d8b8e8', sash:'#241630', accent:'#e8c766', trouser:'#2a2036', wrap:'#a58bb0', guard:'#33204a', pattern:'stripes', head:'headband', foot:'sandal', skin:'#d39a70', skinShade:'#ab744d' },
];

function loadImage(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// Ren sword grip anchors, measured from the actual sprite fists
// (481x620 frames drawn 162x209 local units, feet at y=0):
// [fistX, fistY, bladeAngle]. The handle passes through the fist and
// drawn fingers wrap over it — no floating sword in any pose. Attack
// and charge frames already carry the blade in the sprite, so they
// only get an element glow along the sprite blade (REN_BLADE_GLOW:
// [fistX, fistY, tipX, tipY]), never a second overlay sword.
const REN_GRIP = {
  idle: [52, -135, 0.30],
  run1: [62, -121, 0.42], run2: [74, -125, 0.42], run3: [71, -121, 0.42],
  run4: [72, -125, 0.42], run5: [76, -123, 0.42],
  jump2: [-19, -125, 2.66], jump3: [-16, -70, 2.0], jump4: [-16, -84, 2.0],
  jump5: [-22, -101, 2.2], jump6: [24, -26, 0.15],
};
const REN_BLADE_GLOW = {
  attack1: [-42, -86, 32, -29], attack2: [-12, -172, 49, -115],
  attack3: [66, -141, 128, -141], attack5: [-63, -64, 20, -13],
  attack6: [-14, -55, 69, -17],
};
const lerp = (a, b, t) => a + (b - a) * t;

// Equipped-sword element styling: blade glow, power particles on the
// blade and slash-arc colour all come from the sword chosen in the
// armory (passed into Map1.start by main.js on every level entry).
const ELEMENT_STYLE = {
  FIRE:      { core: '#ffd9a0', glow: '#ff7a2f', deep: '#c22e12', rgb: '255,122,47',  kind: 'flame' },
  LIGHTNING: { core: '#eaf6ff', glow: '#7dd3fc', deep: '#2f7fd0', rgb: '125,211,252', kind: 'spark' },
  SHADOW:    { core: '#e6dcff', glow: '#b07cff', deep: '#5b2ea6', rgb: '176,124,255', kind: 'wisp' },
  WIND:      { core: '#eafff4', glow: '#5eead4', deep: '#1d8a72', rgb: '94,234,212',  kind: 'streak' },
  EARTH:     { core: '#ffe9c4', glow: '#e0a83e', deep: '#9a6414', rgb: '224,168,62',  kind: 'dust' },
  WOOD:      { core: '#f2e4c4', glow: '#a8c46a', deep: '#5e7a2e', rgb: '168,196,106', kind: 'leaf' },
  STEEL:     { core: '#f4f9ff', glow: '#b9c9da', deep: '#71879e', rgb: '185,201,218', kind: 'glint' },
};
const DEFAULT_SWORD = {
  id: 'chokuto', name: 'Chokuto', jpName: '直刀', element: 'STEEL',
  weaponType: 'Straight Blade', rarity: 'Common', level: 1, range: 1.5,
  abilityName: 'Straight Slash', abilityEffect: 'Piercing thrust · guard break',
  bladeColor: '#d0d7e2', hiltColor: '#262b36', metalColor: '#94a3b8', scaleLength: 0.98,
};

export const LEVEL1_CFG = { id:1, worldW:WORLD_W, gateX:GATE_X, total:TOTAL_ENEMIES, platforms:PLATFORMS, checkpoints:CHECKPOINTS, sakura:SAKURA_SPOTS, coins:COIN_SPOTS, archers:ARCHER_SPAWNS, enemies:ENEMY_SPAWNS, title:'SAKURA VILLAGE — THE RETURN', clearTitle:'SAKURA VILLAGE — CLEAR', leaderName:'Bandit Leader', intro:'Sakura Village — find your way home, Ren.', hook:"The fallen leader carried a palace guard's token… “Palace guards — here?”", bamboo:false, grass:[], traps:[], campX:0 };
export const LEVEL2_CFG = { id:2, worldW:6200, gateX:5450, total:12, title:'BAMBOO FOREST — THE CAMP', clearTitle:'BAMBOO FOREST — CLEAR', leaderName:'Bandit Captain', intro:'Bamboo Forest — follow the palace token trail, Ren.', hook:'In the camp ledger: “Token paid by the palace steward.” The trail leads to the Mountain Temple…', bamboo:true, campX:3350,
 platforms:[{x:900,y:610,w:320,bamboo:true},{x:1650,y:700,w:300,bamboo:true},{x:2350,y:590,w:340,bamboo:true},{x:3200,y:690,w:360,bamboo:true},{x:4050,y:600,w:340,bamboo:true},{x:4800,y:700,w:300,bamboo:true}],
 checkpoints:[2100,3950],
 sakura:[{x:1060,y:550},{x:1800,y:640},{x:2520,y:530},{x:3380,y:630},{x:4220,y:540},{x:4950,y:640}],
 coins:[{x:620,y:800},{x:1060,y:545},{x:1800,y:635},{x:2100,y:760},{x:2520,y:525},{x:3380,y:625},{x:3950,y:760},{x:4220,y:535},{x:4950,y:635},{x:5300,y:760}],
 archers:[{x:1060,platform:0,hp:42,dmg:8,speed:92,firstCd:1.6,aimTime:0.75,shootCd:2.9},{x:2520,platform:2,hp:42,dmg:8,speed:98,firstCd:1.2,aimTime:0.68,shootCd:2.7},{x:4220,platform:4,hp:48,dmg:9,speed:102,firstCd:1.0,aimTime:0.65,shootCd:2.6}],
 enemies:[{x:1300,hp:63,dmg:11,speed:102},{x:1950,hp:63,dmg:11,speed:108,type:'spearman'},{x:2750,hp:81,dmg:11,speed:114},{x:3450,hp:81,dmg:11,speed:118,type:'spearman'},{x:4350,hp:99,dmg:12,speed:122},{x:4650,hp:99,dmg:12,speed:126},{x:5000,hp:117,dmg:12,speed:130},{x:5250,hp:117,dmg:12,speed:132,type:'spearman'},{x:5750,hp:324,dmg:15,speed:142,leader:true}],
 grass:[{x:1450,w:420},{x:2900,w:460},{x:4450,w:420}],
 traps:[{x:2250,w:150},{x:3750,w:170},{x:5120,w:140}] };

export class Map1 {
  constructor(root, { audio = null, onExit = () => {}, onComplete = () => {}, onCheckpoint = () => {}, level = null } = {}) {
    this.cfg = level || LEVEL1_CFG;
    this.audio = audio;
    this.onExit = onExit;
    this.onComplete = onComplete;
    this.onCheckpoint = onCheckpoint;
    this.running = false;
    this.sword = { ...DEFAULT_SWORD };
    this.swordStyle = ELEMENT_STYLE.STEEL;
    this.state = 'idle'; // playing | paused | dead | victory
    // Adaptive quality (v26): start at DPR cap 1.25, drop to 1.0 +
    // fewer particles if fps EMA stays <45, restore above 58.
    this._dprCap = 1.25; this._quality = 'high';
    this._fpsEma = 60; this._lowFpsT = 0; this._highFpsT = 0;
    this._gradCacheMap = new Map();
    this.keys = new Set();
    this.pressed = new Set();

    this.wrap = document.createElement('div');
    this.wrap.className = 'map1-wrap hidden';
    this.wrap.innerHTML = `
      <canvas class="map1-canvas"></canvas>
      <div class="map1-hud">
        <div class="map1-vitals">
          <div class="map1-bar-row"><span class="map1-bar-label">HEALTH</span>
            <div class="map1-bar"><div class="map1-bar-fill hp"></div></div>
            <span class="map1-bar-num hp-num">100 / 100</span></div>
          <div class="map1-bar-row"><span class="map1-bar-label">STAMINA</span>
            <div class="map1-bar"><div class="map1-bar-fill st"></div></div>
            <span class="map1-bar-num st-num">100 / 100</span></div>
          <div class="map1-sword"><span class="map1-sword-icon">⚔</span><b class="sword-name">Chokuto</b> <span class="sword-element">STEEL</span></div>
          <div class="map1-sakura">✿ Golden Sakura <b class="sakura-num">0 / 6</b></div>
          <div class="map1-enemies">⚔ Bandits remaining <b class="enemies-num">10 / 10</b></div>
          <div class="map1-koban"><img class="koban-coin-icon map1-koban-coin" src="/ui/koban-coin.webp" alt="" aria-hidden="true" /><span>Koban</span> <b class="koban-num">0</b></div>
          <div class="map1-star"><span class="map1-star-icon">✦</span><span>Ninja Star</span> <b class="star-status">F ready</b>
            <div class="map1-star-track"><div class="map1-star-fill"></div></div></div>
          <div class="map1-heal"><span class="map1-heal-icon">✿</span><span>Heal</span> <b class="heal-status">H ready</b>
            <div class="map1-heal-track"><div class="map1-heal-fill"></div></div></div>
        </div>
        <div class="map1-objective"><div class="map1-obj-title"></div>
          <div class="map1-obj-text">Defeat all bandits — 10 / 10 remaining</div></div>
        <div class="map1-controls">A/D move · Shift run · Space jump x2 flip · J / click attack · hold K charge · F ninja star ∞ · H heal · L dodge / hold block · Esc pause · build v40</div>
        <div class="map1-controls-touch">◀ ▶ move · hold RUN · JUMP x2 flip · ATK · hold CHARGE, release to strike · STAR ∞ · HEAL · DODGE tap / hold block</div>
        <div class="map1-toast hidden"></div>
      </div>
      <div class="map1-touch" aria-hidden="true">
        <button type="button" class="map1-touch-btn map1-touch-pause" data-touch-act="pause" aria-label="Pause">❚❚</button>
        <div class="map1-touch-left">
          <button type="button" class="map1-touch-btn map1-touch-run" data-touch-code="ShiftLeft" aria-label="Run">RUN</button>
          <button type="button" class="map1-touch-btn map1-touch-move" data-touch-code="KeyA" aria-label="Move left">◀</button>
          <button type="button" class="map1-touch-btn map1-touch-move" data-touch-code="KeyD" aria-label="Move right">▶</button>
        </div>
        <div class="map1-touch-right">
          <button type="button" class="map1-touch-btn" data-touch-code="KeyF" aria-label="Ninja star">✦<small>STAR</small></button>
          <button type="button" class="map1-touch-btn" data-touch-code="KeyH" aria-label="Heal">✿<small>HEAL</small></button>
          <button type="button" class="map1-touch-btn" data-touch-code="KeyL" aria-label="Dodge or block">◐<small>DODGE</small></button>
          <button type="button" class="map1-touch-btn" data-touch-code="KeyK" aria-label="Charge attack">⚡<small>CHARGE</small></button>
          <button type="button" class="map1-touch-btn map1-touch-big" data-touch-code="KeyJ" aria-label="Attack">⚔<small>ATK</small></button>
          <button type="button" class="map1-touch-btn map1-touch-big" data-touch-code="Space" aria-label="Jump">▲<small>JUMP</small></button>
        </div>
      </div>
      <div class="map1-overlay hidden"></div>`;
    root.appendChild(this.wrap);
    this.canvas = this.wrap.querySelector('.map1-canvas');
    this.ctx = this.canvas.getContext('2d');
    this.el = {
      hp: this.wrap.querySelector('.map1-bar-fill.hp'),
      st: this.wrap.querySelector('.map1-bar-fill.st'),
      hpNum: this.wrap.querySelector('.hp-num'),
      stNum: this.wrap.querySelector('.st-num'),
      sakura: this.wrap.querySelector('.sakura-num'),
      swordRow: this.wrap.querySelector('.map1-sword'),
      swordName: this.wrap.querySelector('.sword-name'),
      swordElement: this.wrap.querySelector('.sword-element'),
      enemies: this.wrap.querySelector('.enemies-num'),
      koban: this.wrap.querySelector('.koban-num'),
      kobanCoin: this.wrap.querySelector('.map1-koban-coin'),
      healStatus: this.wrap.querySelector('.heal-status'),
      healFill: this.wrap.querySelector('.map1-heal-fill'),
      healRow: this.wrap.querySelector('.map1-heal'),
      starStatus: this.wrap.querySelector('.star-status'),
      starFill: this.wrap.querySelector('.map1-star-fill'),
      starRow: this.wrap.querySelector('.map1-star'),
      objective: this.wrap.querySelector('.map1-obj-text'),
      toast: this.wrap.querySelector('.map1-toast'),
      overlay: this.wrap.querySelector('.map1-overlay'),
    };
    this._bindInput();
    this._bindTouch();
    this._loadAssets();
    this._resize = () => this._fitCanvas();
    window.addEventListener('resize', this._resize);
  }

  async _loadAssets() {
    const renNames = ['idle-1',
      ...Array.from({ length: 5 }, (_, i) => `run-${i + 1}`),
      ...Array.from({ length: 6 }, (_, i) => `jump-${i + 1}`),
      ...Array.from({ length: 6 }, (_, i) => `attack-${i + 1}`)];
    const [sky, village, ground, kobanCoin, ...ren] = await Promise.all([
      loadImage('/map1/layer1-sky.jpg'),
      loadImage('/map1/layer2-village.webp'),
      loadImage('/map1/layer3-ground.webp'),
      loadImage('/ui/koban-coin.webp'),
      ...renNames.map((n) => loadImage(`/ren/${n}.webp`)),
    ]);
    this.layers = { sky, village, ground };
    this.kobanCoinImg = kobanCoin;
    // Pre-scaled coin sprite (104px = 2x draw size): drawing the 512px
    // source scaled+spinning every frame for every coin was costly.
    if (kobanCoin) {
      const c = document.createElement('canvas'); c.width = 104; c.height = 104;
      c.getContext('2d').drawImage(kobanCoin, 0, 0, 104, 104);
      this.coinSprite = c;
    }
    this.frames = {
      idle: [ren[0]], run: ren.slice(1, 6), jump: ren.slice(6, 12), attack: ren.slice(12, 18),
    };
    this.assetsReady = true;
  }

  // ---------- lifecycle ----------
  start({ checkpointX = 240, health = 100, sakura = 0, damageBonus = 0, koban = 0, sword = null } = {}) {
    this.damageBonus = damageBonus;
    // Equipped sword from the armory (fresh on every level entry, so a
    // sword changed in the armory is the one Ren holds in the level).
    this.sword = { ...DEFAULT_SWORD, ...(sword || {}) };
    this.swordStyle = ELEMENT_STYLE[this.sword.element] || ELEMENT_STYLE.STEEL;
    this._hudSwordKey = null; // force HUD sword row refresh
    this.kobanBalance = koban;
    this.wrap.classList.remove('hidden');
    this._fitCanvas();
    this.checkpointX = Math.max(240, checkpointX);
    this.sakuraCollected = new Set();
    this.sakuraCount = sakura;
    this.kills = 0;
    this.deaths = 0;
    this.startTime = performance.now();
    this._resetWorld(health);
    this.state = 'playing';
    this._hideOverlay();
    this.running = true;
    this._last = performance.now();
    this._acc = 0;
    cancelAnimationFrame(this._raf);
    const loop = (now) => {
      if (!this.running) return;
      this._raf = requestAnimationFrame(loop);
      const raw = (now - this._last) / 1000;
      let frame = Math.min(raw, 0.1);
      this._last = now;
      this._monitorFps(raw);
      if (this.state === 'playing') {
        this._acc += frame;
        // Fixed timestep, max 6 steps (50ms of sim) per rAF: on a slow
        // frame we drop the backlog instead of spiralling into ever
        // more catch-up steps. A step error can never freeze the game:
        // log once, clear the accumulator, keep rendering.
        let steps = 0;
        try {
          while (this._acc >= STEP && steps < 6) { this._step(STEP); this._acc -= STEP; steps++; }
        } catch (e) {
          if (!this._stepErr) { this._stepErr = e; console.error('Map1 step', e); }
          this._acc = 0;
        }
        if (steps === 6 && this._acc >= STEP) this._acc = 0;
      }
      try { this._draw(frame); } catch (e) { if (!this._drawErr) { this._drawErr = e; console.error('Map1 draw', e); } this._drawFallback(frame); }
      this.pressed.clear();
    };
    this._raf = requestAnimationFrame(loop);
    this.wrap.querySelector('.map1-obj-title').textContent=this.cfg.title; this._toast(this.cfg.intro);
    this._syncHud(true);
  }

  _drawFallback() {
    const ctx = this.ctx; if (!ctx) return;
    const g = ctx.createLinearGradient(0, 0, 0, this.canvas.height);
    g.addColorStop(0, '#2a1a3a'); g.addColorStop(0.7, '#7a2a3a'); g.addColorStop(1, '#1a1210');
    ctx.fillStyle = g; ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
  }
  stop() {
    this.running = false;
    cancelAnimationFrame(this._raf);
    this.wrap.classList.add('hidden');
    this.keys.clear();
    this._clearTouch();
  }

  _resetWorld(health = 100) {
    this.ren = {
      x: this.checkpointX, y: GROUND_Y, vx: 0, vy: 0, facing: 1,
      hp: health, maxHp: 100, stamina: 100, staminaDelay: 0, grounded: true,
      coyote: 0, jumpBuffer: 0, airJumps: 0, flipT: 0, attackT: 0, attackKind: null, swingId: 0,
      dodgeT: 0, dodgeCd: 0, blockHeld: 0, blocking: false,
      hurtT: 0, iframes: 0, runPhase: 0, landT: 0, shurikenCd: 0, throwT: 0,
      chargeT: 0, chargeFacing: 1, attackPower: 1,
      healCd: 0, healT: 0,
    };
    this.coinsCollected = new Set();
    this.coinsGot = 0;
    this.healPetals = [];
    this.enemies = this.cfg.enemies.map((s, i) => ({
      ...s, id: i, type: s.type || 'bandit', outfit: s.leader ? 7 : i % 7, homeX: s.x, y: GROUND_Y, vx: 0, maxHp: s.hp,
      facing: -1, state: 'patrol', stateT: 0, patrolDir: i % 2 ? 1 : -1,
      walkPhase: Math.random() * 6, flashT: 0, deadT: 0, lastSwingHit: -1, keepSide: 1, circleT: 0, circleDir: i % 2 ? 1 : -1,
      pattern: 'chop', lastPattern: null, comboStage: 0, strikeHitDone: false,
      h: s.leader ? 208 : 178,
    }));
    // Archers on rooftops: y = platform surface, x bounded to the platform.
    for (const [ai, a] of this.cfg.archers.entries()) {
      const plat = this.cfg.platforms[a.platform];
      this.enemies.push({
        ...a, id: this.enemies.length, type: 'archer', outfit: 8 + (ai % 2), homeX: a.x, y: plat.y, vx: 0, maxHp: a.hp,
        platMin: plat.x + 46, platMax: plat.x + plat.w - 46,
        facing: -1, state: 'patrol', stateT: 0, patrolDir: 1, shootCd: a.firstCd ?? 1.2, shootCdMax: a.shootCd ?? 2.7,
        aimX: 0, aimY: 0, aimAngle: 0.35, walkPhase: Math.random() * 6, flashT: 0, deadT: 0,
        lastSwingHit: -1, keepSide: 1, circleT: 0, circleDir: 1, h: 172,
      });
    }
    this.arrows = [];
    this.shurikens = [];
    this.cameraX = clamp(this.ren.x - this._viewW() * 0.38, 0, Math.max(0, this.cfg.worldW - this._viewW()));
    this.petals = Array.from({ length: 22 }, () => ({
      x: Math.random() * 2200, y: Math.random() * VIEW_H,
      s: 4 + Math.random() * 7, v: 22 + Math.random() * 38,
      drift: Math.random() * Math.PI * 2, rot: Math.random() * Math.PI,
    }));
    // Level-2 floating bamboo leaves: fixed capped pool (26), reused
    // forever — no per-frame allocation. Two depths (back/front).
    this.nightLeaves = Array.from({ length: 26 }, (_, i) => {
      const h = Math.abs(Math.sin(i * 127.1 + 41.7) * 43758.5) % 1;
      const h2 = Math.abs(Math.sin(i * 269.5 + 183.3) * 28001.8) % 1;
      return { x: h * 2300, y: h2 * VIEW_H, s: 13 + h * 22, v: 13 + h2 * 24,
        drift: h * 6.28, rot: h2 * 6.28, spin: (h - 0.5) * 1.5,
        back: i < 11, tone: i % 3 };
    });
    this.floaters = [];
    this.attackTokenId = null; // only ONE enemy may windup/strike at a time
    this.gateUnlocked = false; this._gateToastT = 0; this._shieldToastT = 0;
    this.shake = 0; this.shakePhase = 0;
    this.checkpointsHit = new Set(this.cfg.checkpoints.filter((c) => c < this.checkpointX));
  }

  // ---------- input ----------
  _bindInput() {
    const gameKeys = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space', 'KeyA', 'KeyD', 'KeyW', 'KeyS', 'KeyJ', 'KeyK', 'KeyL', 'KeyF', 'KeyU', 'KeyH', 'KeyR', 'ShiftLeft', 'ShiftRight'];
    window.addEventListener('keydown', (e) => {
      if (!this.running) return;
      if (gameKeys.includes(e.code)) e.preventDefault();
      if (!e.repeat) { this.keys.add(e.code); this.pressed.add(e.code); }
      if ((e.code === 'Escape' || e.code === 'KeyP') && !e.repeat) {
        if (this.state === 'playing') this._pause();
        else if (this.state === 'paused') this._resume();
        // dead / victory: Esc deliberately ignored so overlays never overlap
      }
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));
    // Mouse / trackpad click = light sword attack toward the click side.
    // Bound to the canvas only, and only while playing with no overlay up,
    // so menu / pause / HUD button clicks are never hijacked.
    this.canvas.addEventListener('mousedown', (e) => {
      if (!this.running || this.state !== 'playing' || e.button !== 0) return;
      if (!this.el.overlay.classList.contains('hidden')) return;
      e.preventDefault();
      const renScreenX = this.ren ? (this.ren.x - this.cameraX) * this.scale : window.innerWidth / 2;
      this.clickAttack = { side: e.clientX >= renScreenX ? 1 : -1 };
      this.pressed.add('MouseAttack');
    });
    this.canvas.addEventListener('contextmenu', (e) => { if (this.running) e.preventDefault(); });
    window.addEventListener('blur', () => { this.keys.clear(); if (this.state === 'playing') this._pause(); });
  }

  // Touch controls (v24): on-screen buttons for phones/tablets. Each
  // button feeds the SAME keys/pressed sets as the keyboard (pointerdown
  // = keydown, pointerup = keyup), so move/run/jump x2 flip/attack/
  // hold-K charge-release/L dodge-hold-block all reuse the existing
  // simulation untouched. Pointer capture per button + one pointer set
  // per button = true multi-touch (move + jump + attack together).
  // Shown only on coarse pointers (CSS) or after the first real touch;
  // mouse pointers are ignored so desktop play is never affected.
  _bindTouch() {
    this._touchPointers = new Map(); // button -> Set<pointerId>
    const coarse = window.matchMedia?.('(pointer: coarse)').matches;
    if (coarse || 'ontouchstart' in window) this.wrap.classList.add('touch-ui');
    this.wrap.addEventListener('touchstart', () => this.wrap.classList.add('touch-ui'), { passive: true });
    const release = (btn) => {
      const code = btn.dataset.touchCode;
      if (code) this.keys.delete(code);
      btn.classList.remove('active');
    };
    this.wrap.querySelectorAll('.map1-touch-btn').forEach((btn) => {
      const pointers = new Set();
      this._touchPointers.set(btn, pointers);
      btn.addEventListener('pointerdown', (e) => {
        if (e.pointerType === 'mouse') return; // desktop: buttons inert
        e.preventDefault();
        this.wrap.classList.add('touch-ui');
        try { btn.setPointerCapture(e.pointerId); } catch { /* older WebKit */ }
        if (btn.dataset.touchAct === 'pause') {
          if (!this.running) return;
          if (this.state === 'playing') this._pause();
          else if (this.state === 'paused') this._resume();
          return;
        }
        if (!this.running || this.state !== 'playing') return;
        const first = pointers.size === 0;
        pointers.add(e.pointerId);
        if (first) {
          btn.classList.add('active');
          this.keys.add(btn.dataset.touchCode);
          this.pressed.add(btn.dataset.touchCode); // tap = one press, like keydown
        }
      });
      const up = (e) => {
        if (e.pointerType === 'mouse') return;
        e.preventDefault();
        pointers.delete(e.pointerId);
        if (pointers.size === 0) release(btn);
      };
      btn.addEventListener('pointerup', up);
      btn.addEventListener('pointercancel', up);
      btn.addEventListener('lostpointercapture', up);
      btn.addEventListener('contextmenu', (e) => e.preventDefault());
    });
  }
  // Drop every held touch button (overlay up / level stopped) so a
  // finger lifted over a pause/death card can never leave Ren running.
  _clearTouch() {
    if (!this._touchPointers) return;
    for (const [btn, pointers] of this._touchPointers) {
      pointers.clear();
      if (btn.dataset.touchCode) this.keys.delete(btn.dataset.touchCode);
      btn.classList.remove('active');
    }
  }
  _down(...codes) { return codes.some((c) => this.keys.has(c)); }
  _hit(...codes) { return codes.some((c) => this.pressed.has(c)); }

  // FPS EMA -> quality tier. Sustained <45fps for 1.5s drops the DPR
  // cap 1.25 -> 1.0 (36% fewer pixels) and particle counts; sustained
  // >58fps for 4s restores it. Hysteresis stops tier flapping.
  _monitorFps(raw) {
    if (!(raw > 0) || raw > 0.5) return; // tab-switch / first frame
    this._fpsEma += (1 / raw - this._fpsEma) * 0.05;
    if (this._fpsEma < 45) { this._lowFpsT += raw; this._highFpsT = 0; }
    else if (this._fpsEma > 58) { this._highFpsT += raw; this._lowFpsT = 0; }
    else { this._lowFpsT = 0; this._highFpsT = 0; }
    if (this._lowFpsT > 1.5 && this._dprCap > 1.0) {
      this._dprCap = 1.0; this._quality = 'low'; this._lowFpsT = 0;
      this._fitCanvas();
    } else if (this._highFpsT > 4 && this._dprCap < 1.25) {
      this._dprCap = 1.25; this._quality = 'high'; this._highFpsT = 0;
      this._fitCanvas();
    }
  }
  _fitCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, this._dprCap || 1.25);
    this.cssW = window.innerWidth;
    this.cssH = window.innerHeight;
    const w = Math.round(this.cssW * dpr); const h = Math.round(this.cssH * dpr);
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w; this.canvas.height = h; // resizing clears: only when changed
    }
    this.canvas.style.width = `${this.cssW}px`;
    this.canvas.style.height = `${this.cssH}px`;
    this.dpr = dpr;
    this.scale = this.cssH / VIEW_H;
  }
  // Gradient cache: creating gradients per frame (houses, shoji,
  // shrine, enemy torso/hat/blade) was pure allocation churn. Canvas
  // gradients are in user space at paint time, so a cached gradient
  // with fixed local/world coords paints identically every frame.
  _grad(key, build) {
    const c = this._gradCacheMap || (this._gradCacheMap = new Map());
    let g = c.get(key);
    if (!g) { if (c.size > 240) c.clear(); g = build(this.ctx); c.set(key, g); }
    return g;
  }
  _viewW() { return (this.cssW || window.innerWidth) / ((this.cssH || window.innerHeight) / VIEW_H); }

  // ---------- simulation ----------
  _step(dt) {
    const r = this.ren;
    const move = (this._down('KeyD', 'ArrowRight') ? 1 : 0) - (this._down('KeyA', 'ArrowLeft') ? 1 : 0);
    const running = this._down('ShiftLeft', 'ShiftRight') && r.stamina > 1 && move !== 0;
    const maxSpeed = running ? 560 : 350;
    const accel = r.grounded ? 3200 : 2100;

    // block: hold L while grounded (tap = dodge, handled on press below)
    r.blockHeld = this._down('KeyL') ? r.blockHeld + dt : 0;
    r.blocking = r.blockHeld > 0.22 && r.grounded && r.attackT <= 0 && r.chargeT <= 0 && r.dodgeT <= 0;

    if (this._hit('KeyL') && r.dodgeCd <= 0 && r.stamina >= 20 && r.attackT <= 0 && r.chargeT <= 0) {
      r.dodgeT = 0.34; r.dodgeCd = 0.55; r.iframes = Math.max(r.iframes, 0.36);
      r.stamina = Math.max(0, r.stamina - 20); r.staminaDelay = 0.65;
      r.vx = (move !== 0 ? move : r.facing) * 780;
      r.facing = move !== 0 ? move : r.facing;
    }
    if (r.dodgeT > 0) {
      r.dodgeT -= dt;
      r.vx = lerp(r.vx, 0, dt * 4.5);
    } else if (r.chargeT > 0) {
      r.facing = r.chargeFacing; // charging: NEVER turn back, whatever A/D is held
      r.vx = lerp(r.vx, 0, dt * 12);
    } else if (r.blocking || r.hurtT > 0.12) {
      r.vx = lerp(r.vx, 0, dt * 14);
    } else if (move !== 0) {
      // Facing is LOCKED for the whole sword swing: holding/pressing the
      // opposite direction (or still holding A/D after a click attack
      // toward the other side) must never turn Ren's back mid-attack.
      // also don't flip on the very step a swing is about to start
      if (r.attackT <= 0 && r.chargeT <= 0 && !this._hit('MouseAttack', 'KeyJ', 'KeyK')) r.facing = move;
      r.vx = clamp(r.vx + move * accel * dt, -maxSpeed, maxSpeed);
    } else {
      const friction = r.grounded ? 2600 : 260;
      r.vx -= clamp(r.vx, -friction * dt, friction * dt);
    }

    // jump: coyote time + input buffer, variable height. Pressing jump
    // again while airborne = ONE frontflip double jump (slightly weaker
    // boost than the first jump, enough to reach the high house rooftops);
    // it resets on landing. Works while running — horizontal speed is kept.
    r.coyote = r.grounded ? 0.11 : Math.max(0, r.coyote - dt);
    r.flipT = Math.max(0, r.flipT - dt);
    if (this._hit('Space', 'KeyW', 'ArrowUp')) r.jumpBuffer = 0.13;
    else r.jumpBuffer = Math.max(0, r.jumpBuffer - dt);
    if (r.jumpBuffer > 0 && !r.blocking) {
      if (r.grounded || r.coyote > 0) {
        r.vy = -1180; r.grounded = false; r.coyote = 0; r.jumpBuffer = 0;
        // Consume the press: `pressed` survives every fixed step in this
        // frame, and without this the same press would instantly trigger
        // the double jump on the next step.
        this.pressed.delete('Space'); this.pressed.delete('KeyW'); this.pressed.delete('ArrowUp');
        this.audio?.playFootstep?.();
      } else if (r.airJumps < 1) {
        r.airJumps = 1;
        r.flipT = 0.58; // frontflip rotation, drawn in _drawRen
        r.vy = -1040; r.jumpBuffer = 0;
        this.pressed.delete('Space'); this.pressed.delete('KeyW'); this.pressed.delete('ArrowUp');
        this.audio?.playSlash?.(false); // whoosh as he flips
      }
    }
    // Variable height: releasing jump early cuts the rise — but not during
    // the flip, so a tapped second press still gives the full rooftop boost.
    if (!this._down('Space', 'KeyW', 'ArrowUp') && r.vy < -420 && r.flipT <= 0) r.vy = -420;
    r.vy = Math.min(r.vy + GRAVITY * dt, 1500);

    // attacks (J / click = light; HOLD K = charge, release = heavy).
    // Facing is captured when the charge STARTS and locked through the
    // whole charge + swing — Ren can never turn his back while charging.
    if (r.chargeT > 0) {
      r.facing = r.chargeFacing;
      if (this._down('KeyK') && r.chargeT < 0.75) {
        r.chargeT = Math.min(0.75, r.chargeT + dt);
      } else if (!this._down('KeyK') || r.chargeT >= 0.75) {
        const power = 1 + (r.chargeT / 0.75) * 0.8; // up to +80% damage
        r.chargeT = 0;
        r.facing = r.chargeFacing;
        this._startAttack('heavy', power);
      }
    } else if (r.attackT <= 0 && r.dodgeT <= 0 && !r.blocking) {
      if (this._hit('MouseAttack') && r.stamina >= 6) {
        if (this.clickAttack) r.facing = this.clickAttack.side; // face click ONCE, at swing start
        this.pressed.delete('MouseAttack'); // consumed: later steps this frame can't re-face/re-swing
        this._startAttack('light');
      } else if (this._hit('KeyJ') && r.stamina >= 6) this._startAttack('light');
      else if (this._hit('KeyK') && r.stamina >= 24) {
        r.chargeFacing = r.facing;
        r.chargeT = 0.0001; // charging begins; release K to unleash
        this.pressed.delete('KeyK');
      }
    }
    this.clickAttack = null;

    // heal spell: H or R — +40 HP over 1.2s wrapped in sakura petals,
    // costs 35 stamina, 20s cooldown (HUD shows the recharge).
    r.healCd = Math.max(0, r.healCd - dt);
    if (this._hit('KeyH', 'KeyR') && r.healCd <= 0 && r.healT <= 0 && r.hp < r.maxHp && r.stamina >= 35 && r.dodgeT <= 0) {
      r.healCd = 20;
      r.healT = 1.2;
      r.healPool = 40;
      r.stamina = Math.max(0, r.stamina - 35);
      r.staminaDelay = 0.65;
      this._floater(r.x, r.y - REN_H - 34, '✿ Heal', '#ff9fb8', 36);
      this.audio?.playHeal?.() ?? this.audio?.playClang?.();
    }
    if (r.healT > 0) {
      const tick = Math.min(r.healPool, 40 * dt / 1.2);
      r.healPool -= tick;
      r.hp = clamp(r.hp + tick, 0, r.maxHp);
      r.healT -= dt;
      if (this.healPetals.length < (this._quality === 'low' ? 8 : 14) && Math.random() < 0.12) { // capped: was ~90/s at 120Hz
        this.healPetals.push({
          x: r.x + (Math.random() - 0.5) * 110, y: r.y - Math.random() * 30,
          vy: -(95 + Math.random() * 90), sway: Math.random() * Math.PI * 2,
          s: 6 + Math.random() * 8, rot: Math.random() * Math.PI, t: 1.15,
        });
      }
      if (r.healT <= 0) this._floater(r.x, r.y - REN_H - 30, '+40 HP', '#8fe8a8', 36);
    }
    for (const p of this.healPetals) {
      p.t -= dt; p.y += p.vy * dt; p.sway += dt * 5; p.x += Math.sin(p.sway) * 46 * dt; p.rot += dt * 3;
    }
    for (let i = this.healPetals.length - 1; i >= 0; i--) if (this.healPetals[i].t <= 0) this.healPetals.splice(i, 1);
    if (r.attackT > 0) {
      r.facing = r.attackFacing ?? r.facing; // never turn back mid-swing
      r.attackT -= dt;
      const total = r.attackKind === 'heavy' ? 0.62 : 0.38;
      const progress = 1 - r.attackT / total;
      if (progress > 0.3 && progress < 0.78) this._applySwingHit();
      if (r.grounded && r.dodgeT <= 0) r.vx = lerp(r.vx, r.facing * (r.attackKind === 'heavy' ? 130 : 90), dt * 10);
    }

    // unlimited ninja stars: F or U, short cooldown, gentle auto-aim so a
    // rooftop archer can be hit from the street; throwing never interrupts
    // running/jumping (arm overlay pose in _drawRen).
    r.shurikenCd = Math.max(0, r.shurikenCd - dt);
    r.throwT = Math.max(0, r.throwT - dt);
    if (this._hit('KeyF', 'KeyU') && r.shurikenCd <= 0 && !r.blocking && r.dodgeT <= 0) {
      r.shurikenCd = 0.6;
      r.throwT = 0.22;
      const sx = r.x + r.facing * 46; const sy = r.y - 128;
      let ang = 0;
      // Strong auto-aim: nearest living enemy in the facing direction
      // within the 950 range, rooftop archers included. Score favours
      // close targets but does not ignore an archer above the street.
      let best = null; let bestScore = Infinity;
      for (const e of this.enemies) {
        if (e.state === 'dead' || (e.leader && this._leaderShielded())) continue;
        const dx = (e.x - sx) * r.facing;
        if (dx <= 30 || dx > 950) continue;
        const dy = Math.abs((e.y - e.h * 0.62) - sy);
        const score = dx + dy * 0.35;
        if (score < bestScore) { bestScore = score; best = e; }
      }
      const speed = 1450; // fast, flat flight — accurate at long range
      if (best) {
        // Aim at the chest, leading the target by its movement so a
        // walking bandit/archer is still hit dead-centre.
        const flightT = Math.abs(best.x - sx) / speed;
        const aimX = best.x + (best.vx || 0) * flightT * 0.85;
        const aimY = best.y - best.h * 0.62;
        ang = clamp(Math.atan2(aimY - sy, Math.abs(aimX - sx)), -0.72, 0.72);
      }
      this.shurikens.push({
        x: sx, y: sy, vx: Math.cos(ang) * speed * r.facing, vy: Math.sin(ang) * speed,
        rot: 0, life: 0.9, dmg: 6, startX: sx, maxRange: 950, trail: [],
        target: best, speed,
      });
      this.audio?.playShuriken?.();
    }

    // integrate + collide (ground + one-way platforms)
    const prevY = r.y;
    r.x = clamp(r.x + r.vx * dt, 92, this.cfg.worldW - 92);
    if (!this.gateUnlocked && this._leaderShielded() && r.x > this.cfg.gateX - 52) {
      // Sealed gate: cannot walk/jump/flip past into the leader arena.
      r.x = this.cfg.gateX - 52;
      if (r.vx > 0) r.vx = 0;
      if (!this._gateToastT || performance.now() - this._gateToastT > 2600) {
        this._gateToastT = performance.now();
        this._toast(`⛩ Sealed gate — defeat all bandits (${this._enemiesRemaining()} / ${this.cfg.total} remaining)`);
      }
    }
    r.y += r.vy * dt;
    const wasGrounded = r.grounded;
    r.grounded = false;
    if (r.vy >= 0) {
      // (v26 fix: _drawGrassTrapsCamp was called HERE with undefined
      // visL/visR — every Level-2 physics step threw ReferenceError,
      // the accumulator never drained and the level froze stuck.
      // Grass/traps/camp are drawn in _draw, in world space.)
      for (const p of this.cfg.platforms) {
        if (r.x > p.x - 24 && r.x < p.x + p.w + 24 && prevY <= p.y + 2 && r.y >= p.y) {
          r.y = p.y; r.vy = 0; r.grounded = true;
        }
      }
      if (r.y >= GROUND_Y) { r.y = GROUND_Y; r.vy = 0; r.grounded = true; }
    }
    if (r.grounded && !wasGrounded) {
      r.landT = r.flipT > 0 ? 0.2 : 0.14; // flip landing: deeper knee-bend squash
      r.airJumps = 0; // double jump re-arms on landing
      r.flipT = 0;    // never keep rotating once feet touch down
    }
    r.landT = Math.max(0, r.landT - dt);
    r.hurtT = Math.max(0, r.hurtT - dt);
    r.iframes = Math.max(0, r.iframes - dt);
    r.dodgeCd = Math.max(0, r.dodgeCd - dt);
    if (running && r.grounded && Math.abs(r.vx) > 380) {
      r.stamina = Math.max(0, r.stamina - 13 * dt);
      r.staminaDelay = 0.65;
    } else {
      r.staminaDelay = Math.max(0, r.staminaDelay - dt);
      if (r.staminaDelay <= 0) r.stamina = clamp(r.stamina + (r.blocking ? 10 : 30) * dt, 0, 100);
    }
    if (r.grounded && Math.abs(r.vx) > 30) r.runPhase += Math.abs(r.vx) * dt / 54; // stride matched to the 5-frame cycle

    // Level 2: stealth grass, spike traps, camp clue
    this.inGrass = this.cfg.bamboo && r.grounded && this.cfg.grass.some(g=>r.x>g.x&&r.x<g.x+g.w) && r.attackT<=0;
    if (this.cfg.bamboo) {
      for (const t of this.cfg.traps) if (r.grounded && r.y>=GROUND_Y-2 && r.x>t.x+18 && r.x<t.x+t.w-18 && r.iframes<=0) { this._damageRen(9, r.facing>0?-1:1); this._toast('⚠ Bamboo spikes! Jump over the traps'); }
      if (this.cfg.campX && !this._campSeen && r.x>this.cfg.campX) { this._campSeen=true; this._toast('🏕 Bandit camp — a ledger: “Token paid by the palace steward.”'); }
    }
    // checkpoints, pickups, gate
    for (const c of this.cfg.checkpoints) {
      if (!this.checkpointsHit.has(c) && r.x >= c) {
        this.checkpointsHit.add(c);
        this.checkpointX = c;
        r.hp = clamp(r.hp + 35, 0, r.maxHp);
        this._toast('⛩ Checkpoint — Ren catches his breath (+35 HP)');
        this.onCheckpoint({ checkpointX: c, health: Math.round(r.hp), sakura: this.sakuraCount });
      }
    }
    this.cfg.sakura.forEach((s, i) => {
      if (!this.sakuraCollected.has(i) && Math.abs(r.x - s.x) < 52 && Math.abs((r.y - 110) - s.y) < 95) {
        this.sakuraCollected.add(i);
        this.sakuraCount += 1;
        this._floater(s.x, s.y - 30, '✿ +1', '#ffd76a');
        this.audio?.playClang?.();
      }
    });

    this.cfg.coins.forEach((c, i) => {
      if (!this.coinsCollected.has(i) && Math.abs(r.x - c.x) < 54 && Math.abs((r.y - 105) - c.y) < 100) {
        this.coinsCollected.add(i);
        this.coinsGot += 1;
        this.kobanBalance = (this.kobanBalance ?? 0) + 10;
        this._floater(c.x, c.y - 34, '+10 Koban', '#ffd76a', 32, 'koban');
        const coinEl = this.el.kobanCoin;
        if (coinEl) { coinEl.classList.remove('koban-pop'); void coinEl.offsetWidth; coinEl.classList.add('koban-pop'); }
        this.audio?.playCoin?.() ?? this.audio?.playClang?.();
      }
    });

    this._enforceKeepOut(); // Ren moving into an enemy pushes the enemy out
    this._stepEnemies(dt);
    this._stepArrows(dt);
    this._stepShurikens(dt);
    this._enforceKeepOut(); // final word every frame, after strike/lunge too

    // camera: smooth follow with facing lookahead
    const viewW = this._viewW();
    const target = clamp(r.x - viewW * 0.42 + r.facing * 90, 0, Math.max(0, this.cfg.worldW - viewW));
    this.cameraX = clamp(lerp(this.cameraX, target, 1 - Math.exp(-dt * 5.2)), 0, Math.max(0, this.cfg.worldW - viewW));

    for (const p of this.petals) {
      p.y += p.v * dt; p.x -= 26 * dt; p.drift += dt * 1.6; p.rot += dt;
      if (p.y > VIEW_H + 16) { p.y = -16; p.x = Math.random() * (viewW + 300); }
      if (p.x < -30) p.x = viewW + 30;
    }
    // Floating night leaves drift on the wind (slow fall + sideways
    // float + tumble). Wind gusts come from a shared sine, no allocs.
    if (this.cfg.bamboo && this.nightLeaves) {
      const gust = Math.sin(performance.now() / 2400) * 16;
      for (const lf of this.nightLeaves) {
        lf.y += lf.v * dt; lf.x -= (18 + gust) * dt;
        lf.drift += dt * 1.25; lf.rot += lf.spin * dt;
        if (lf.y > VIEW_H + 34) { lf.y = -34; lf.x = Math.random() * (viewW + 260); }
        if (lf.x < -44) lf.x = viewW + 44;
      }
    }
    for (const f of this.floaters) { f.y -= 62 * dt; f.t -= dt; }
    for (let i = this.floaters.length - 1; i >= 0; i--) if (this.floaters[i].t <= 0) this.floaters.splice(i, 1);
    this.shake = Math.max(0, this.shake - dt * 14); this.shakePhase = (this.shakePhase || 0) + dt * 34;
    this._syncHud();
  }

  _startAttack(kind, power = 1) {
    const r = this.ren;
    r.attackPower = power;
    r.attackFacing = r.facing; // locked for the whole swing (see _step)
    r.attackKind = kind;
    r.attackT = kind === 'heavy' ? 0.62 : 0.38;
    r.swingId += 1;
    r.stamina = Math.max(0, r.stamina - (kind === 'heavy' ? 24 : 6));
    r.staminaDelay = 0.65;
    this.audio?.playSlash?.(kind === 'heavy');
  }

  _enemiesRemaining() { return this.enemies ? this.enemies.filter((e) => e.state !== 'dead').length : this.cfg.total; }
  _minionsRemaining() { return this.enemies ? this.enemies.filter((e) => !e.leader && e.state !== 'dead').length : this.cfg.total - 1; }
  _leaderShielded() { return this._minionsRemaining() > 0; }

  _damageEnemy(e, dmg, { knock = 0, color = '#ffffff', size = 36 } = {}) {
    if (e.leader && this._leaderShielded()) {
      // Sealed leader: no damage until every other bandit/archer is dead.
      e.flashT = 0.08;
      if (!this._shieldToastT || performance.now() - this._shieldToastT > 1600) {
        this._shieldToastT = performance.now();
        this._floater(e.x, e.y - e.h - 62, 'SEALED', '#9fd8ff', 38);
        this._toast(`The leader is sealed — defeat all bandits first (${this._enemiesRemaining()} / ${this.cfg.total} remaining)`);
      }
      this.audio?.playClang?.();
      return;
    }
    e.hp -= dmg;
    e.flashT = 0.08;
    e.x += knock;
    if (e.type === 'archer') e.x = clamp(e.x, e.platMin, e.platMax); // knocked along the roof, never off it
    this._floater(e.x, e.y - e.h - 26, String(dmg), color, size); // dealt: white/gold
    this.audio?.playHit?.();
    if (e.hp <= 0) {
      e.state = 'dead'; e.deadT = 0;
      if (this.attackTokenId === e.id) this.attackTokenId = null;
      this.kills += 1;
      if (e.leader) this._floater(e.x, e.y - e.h - 62, (this.cfg.id===2?'BANDIT CAPTAIN DOWN':'BANDIT LEADER DOWN'), '#ffd76a');
      else {
        this._floater(e.x, e.y - e.h - 62, e.type === 'archer' ? 'ARCHER DOWN +50 Koban' : '+50 Koban', '#ffd76a', 34, 'koban');
        // HUD coin pops/spins on every Koban reward moment
        const coinEl = this.el.kobanCoin;
        if (coinEl) { coinEl.classList.remove('koban-pop'); void coinEl.offsetWidth; coinEl.classList.add('koban-pop'); }
      }
      if (!e.leader && this._minionsRemaining() === 0 && !this.gateUnlocked) {
        this.gateUnlocked = true;
        this._toast(`⛩ Gate seal broken — face the ${this.cfg.leaderName}!`);
        this.audio?.playClang?.();
      }
      if (e.leader && this._enemiesRemaining() === 0) this._victory();
    } else if (e.state === 'patrol' || e.state === 'hold') {
      e.state = 'chase'; e.stateT = 0;
      if (this.attackTokenId === e.id) this.attackTokenId = null;
    }
  }

  _applySwingHit() {
    const r = this.ren;
    // Swing reach follows the equipped sword's range (Tanto short,
    // Odachi long) — the blade Ren holds is the blade that hits.
    const reach = 118 + (this.sword?.range || 1.5) * 26 + (r.attackKind === 'heavy' ? 25 : 0);
    const dmg = Math.round(((r.attackKind === 'heavy' ? 34 : 18) + (this.damageBonus || 0)) * (r.attackPower || 1));
    for (const e of this.enemies) {
      if (e.state === 'dead' || e.lastSwingHit === r.swingId) continue;
      const dx = (e.x - r.x) * r.facing;
      if (dx > -18 && dx < reach && Math.abs(e.y - r.y) < 150) {
        e.lastSwingHit = r.swingId;
        this._damageEnemy(e, dmg, {
          knock: r.facing * (r.attackKind === 'heavy' ? 46 : 26),
          color: r.attackKind === 'heavy' ? '#ffcf4d' : '#ffffff',
          size: r.attackKind === 'heavy' ? 42 : 36,
        });
      }
    }
  }

  _stepShurikens(dt) {
    for (const sh of this.shurikens) {
      sh.life -= dt;
      sh.trail = sh.trail || [];
      sh.trail.push({ x: sh.x, y: sh.y });
      if (sh.trail.length > 7) sh.trail.shift();
      if (Math.abs(sh.x - (sh.startX ?? sh.x)) > (sh.maxRange ?? 950)) sh.life = 0;
      // Slight homing correction: steer gently toward the locked
      // target's chest (turn-rate limited, speed preserved) so the
      // star tracks a moving enemy without looking magnetic.
      const tgt = sh.target;
      if (tgt && tgt.state !== 'dead') {
        const tx = tgt.x; const ty = tgt.y - tgt.h * 0.62;
        const desired = Math.atan2(ty - sh.y, tx - sh.x);
        const current = Math.atan2(sh.vy, sh.vx);
        let diff = desired - current;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        const maxTurn = 2.6 * dt; // radians — subtle correction only
        const next = current + clamp(diff, -maxTurn, maxTurn);
        const spd = sh.speed || Math.hypot(sh.vx, sh.vy) || 1450;
        sh.vx = Math.cos(next) * spd;
        sh.vy = Math.sin(next) * spd;
      } else {
        sh.vy += 60 * dt; // near-flat flight, barely any drop
      }
      const prevX = sh.x; const prevY = sh.y;
      sh.x += sh.vx * dt;
      sh.y += sh.vy * dt;
      sh.rot += dt * 34 * Math.sign(sh.vx);
      // Swept hit test: sample along this step's path so a fast star
      // can never tunnel through an enemy between frames.
      for (const e of this.enemies) {
        if (e.state === 'dead') continue;
        const halfW = e.leader ? 48 : 38;
        let hit = false;
        for (let s = 0; s <= 4 && !hit; s++) {
          const px = prevX + (sh.x - prevX) * (s / 4);
          const py = prevY + (sh.y - prevY) * (s / 4);
          if (Math.abs(px - e.x) < halfW && py > e.y - e.h - 8 && py < e.y - 2) hit = true;
        }
        if (hit) {
          sh.life = 0;
          this._damageEnemy(e, sh.dmg, { knock: Math.sign(sh.vx) * 7, size: 32 });
          break;
        }
      }
      if (sh.y >= GROUND_Y || sh.x < 0 || sh.x > this.cfg.worldW) sh.life = 0;
    }
    for (let i = this.shurikens.length - 1; i >= 0; i--) if (this.shurikens[i].life <= 0) this.shurikens.splice(i, 1);
  }

  _stepArrows(dt) {
    const r = this.ren;
    for (const a of this.arrows) {
      a.life -= dt;
      a.vy += 520 * dt; // gentle arc: dodgeable, blockable
      a.x += a.vx * dt;
      a.y += a.vy * dt;
      const hitRen = Math.abs(a.x - r.x) < 36 && a.y > r.y - REN_H && a.y < r.y - 6;
      if (hitRen && r.iframes <= 0) {
        a.life = 0;
        this._damageRen(a.dmg, a.vx >= 0 ? 1 : -1); // block reduces it, dodge i-frames avoid it
      }
      if (a.y >= GROUND_Y || a.x < 0 || a.x > this.cfg.worldW) a.life = 0;
    }
    for (let i = this.arrows.length - 1; i >= 0; i--) if (this.arrows[i].life <= 0) this.arrows.splice(i, 1);
  }

  // Single-attacker guarantee, checked against actual states (not just
  // the token): a bandit windup/strike, another archer's aim, or an arrow
  // still in flight all count as "an attack is happening". The token
  // alone let an arrow land while a bandit was already winding up,
  // because the archer released it 0.55s after firing, mid-flight.
  _attackActive(exceptId = null) {
    if (this.arrows?.length) return true;
    return this.enemies.some((o) => o.id !== exceptId && o.state !== 'dead' &&
      (o.state === 'windup' || o.state === 'strike' || o.state === 'aim'));
  }
  _claimAttack(e) {
    if ((this.attackTokenId === null || this.attackTokenId === e.id) && !this._attackActive(e.id)) {
      this.attackTokenId = e.id;
      return true;
    }
    return false;
  }

  _stepArcher(e, dt) {
    const r = this.ren;
    const dx = r.x - e.x;
    const dist = Math.hypot(dx, (r.y - 110) - (e.y - 128));
    e.shootCd = Math.max(0, e.shootCd - dt);
    const canAggro = r.x > 760 && dist < 860;
    e.x = clamp(e.x, e.platMin, e.platMax);
    // v30: bow aims at Ren's chest angle (player below roof = bow
    // tilts down toward him), smoothed so it tracks, never horizontal-locked.
    const targetAngle = clamp(Math.atan2((r.y - 112) - (e.y - 138), Math.max(60, Math.abs(dx))), -0.95, 1.0);
    e.aimAngle = lerp(e.aimAngle ?? targetAngle, targetAngle, 1 - Math.exp(-dt * 9));

    if (e.state === 'patrol') {
      if (canAggro) { e.state = 'chase'; this.audio?.playAlert?.(); }
      else {
        e.x = clamp(e.x + e.patrolDir * 40 * dt, e.platMin, e.platMax);
        // Always face Ren when he is anywhere near the house, even on patrol.
        e.facing = dist < 1150 ? (dx >= 0 ? 1 : -1) : e.patrolDir;
        e.walkPhase += dt * 3;
        if (e.x <= e.platMin + 2 || e.x >= e.platMax - 2) e.patrolDir *= -1;
      }
      return;
    }
    e.facing = dx >= 0 ? 1 : -1;
    if (e.state === 'chase') {
      if (!canAggro && dist > 1000) { e.state = 'patrol'; if (this.attackTokenId === e.id) this.attackTokenId = null; return; }
      // Keep distance: back along the roof if Ren closes in / climbs up.
      if (Math.abs(dx) < 300) {
        const away = dx >= 0 ? -1 : 1;
        e.x = clamp(e.x + away * e.speed * dt, e.platMin, e.platMax);
        e.walkPhase += dt * e.speed / 30;
      }
      // Aim only when NO bandit windup/strike (or arrow) is active.
      // If the attack slot is busy, hold the bow half-drawn and wait —
      // no aim line, no shot — until it frees up.
      if (e.shootCd <= 0 && dist > 240 && dist < 840) {
        if (this._claimAttack(e)) { e.state = 'aim'; e.stateT = 0; }
        else { e.state = 'hold'; e.stateT = 0; }
      }
    } else if (e.state === 'hold') {
      e.stateT += dt;
      if (!canAggro && dist > 1000) { e.state = 'patrol'; e.stateT = 0; return; }
      if (Math.abs(dx) < 300) { // keep distance while waiting, like chase
        const away = dx >= 0 ? -1 : 1;
        e.x = clamp(e.x + away * e.speed * dt, e.platMin, e.platMax);
        e.walkPhase += dt * e.speed / 30;
      }
      if (e.shootCd > 0 || dist <= 240 || dist >= 840) { e.state = 'chase'; e.stateT = 0; }
      else if (this._claimAttack(e)) { e.state = 'aim'; e.stateT = 0; }
      // else: keep holding — a bandit is winding up/striking right now.
    } else if (e.state === 'aim') {
      if (this.attackTokenId !== e.id || dist > 980) {
        e.state = 'chase'; e.stateT = 0;
        if (this.attackTokenId === e.id) this.attackTokenId = null;
        return;
      }
      e.stateT += dt;
      // Track Ren's chest with a slight lead; the aim line shows this point.
      e.aimX = r.x + r.vx * 0.16;
      e.aimY = r.y - 112;
      const leadAngle = clamp(Math.atan2(e.aimY - (e.y - 138), Math.max(60, Math.abs(e.aimX - e.x))), -0.95, 1.0);
      e.aimAngle = lerp(e.aimAngle ?? leadAngle, leadAngle, 1 - Math.exp(-dt * 12));
      if (e.stateT >= (e.aimTime ?? 0.68) && this.attackTokenId !== e.id && this._attackActive(e.id)) {
        e.stateT = e.aimTime ?? 0.68; // hold full draw: never loose into a bandit swing
      } else if (e.stateT >= (e.aimTime ?? 0.68)) { // telegraph, then loose
        const ang = Math.atan2(e.aimY - (e.y - 138), e.aimX - e.x);
        const sx = e.x + Math.cos(ang) * 108; const sy = (e.y - 138) + Math.sin(ang) * 108;
        const speed = 760;
        this.arrows.push({ x: sx, y: sy, vx: Math.cos(ang) * speed, vy: Math.sin(ang) * speed - 60, dmg: e.dmg, life: 2.4, ownerId: e.id });
        this.audio?.playSlash?.(false);
        e.state = 'recover'; e.stateT = 0; e.shootCd = e.shootCdMax ?? e.shootCd ?? 2.7;
      }
    } else if (e.state === 'recover') {
      e.stateT += dt;
      if (e.stateT >= 0.85) {
        e.state = 'chase'; e.stateT = 0;
        if (this.attackTokenId === e.id) this.attackTokenId = null;
      }
    }
  }

  // Enemy sword patterns (v26 pattern bag): every bandit — first
  // enemy included, both levels — cycles through ALL FIVE patterns
  // (chop/sweep/thrust/spin/combo) in shuffled order, never the same
  // twice consecutively. Before, early enemies had a chop-heavy
  // 3-pattern pool (no spin/combo) so it felt like one pattern only.
  // Spearmen get a thrust-heavy bag; leader/captain the full five.
  // A bag (not weighted random) guarantees each pattern appears once
  // per cycle instead of hoping randomness varies.
  _pickPattern(e) {
    if (!e._patternBag || e._patternBag.length === 0) {
      const pool = e.type === 'spearman'
        ? ['thrust', 'sweep', 'thrust', 'combo', 'chop', 'spin']
        : ['chop', 'sweep', 'thrust', 'spin', 'combo'];
      // Shuffle, retrying until no two neighbours match (spearman
      // thrust duplicates) and the first differs from the last used.
      let bag = pool.slice();
      for (let tries = 0; tries < 24; tries++) {
        bag = pool.slice();
        for (let i = bag.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [bag[i], bag[j]] = [bag[j], bag[i]];
        }
        let ok = bag[0] !== e.lastPattern;
        for (let i = 1; i < bag.length && ok; i++) if (bag[i] === bag[i - 1]) ok = false;
        if (ok) break;
      }
      if (bag[0] === e.lastPattern && bag.length > 1) [bag[0], bag[1]] = [bag[1], bag[0]];
      e._patternBag = bag;
    }
    const picked = e._patternBag.shift();
    e.lastPattern = picked; // set at pick time: interruption can't repeat it
    return picked;
  }

  _enemyStrikeHit(e, pat) {
    const r = this.ren;
    const reach = pat.reach + (e.leader ? 14 : 0);
    const inFront = pat.bothSides || (r.x - e.x) * e.facing > -24;
    if (Math.abs(r.x - e.x) < reach && Math.abs(r.y - e.y) < 150 && inFront) {
      this._damageRen(Math.round(e.dmg * pat.dmgMul), e.facing);
    }
  }

  _stepEnemies(dt) {
    const r = this.ren;
    for (const e of this.enemies) {
      e.flashT = Math.max(0, e.flashT - dt);
      if (e.state === 'dead') { e.deadT += dt; continue; }
      if (e.type === 'archer') { this._stepArcher(e, dt); continue; }
      const dx = r.x - e.x;
      const dist = Math.abs(dx);
      const sameLevel = Math.abs(r.y - e.y) < 170;
      // Safe spawn: nobody aggros until Ren has walked into the village.
      const canAggro = r.x > 760 && dist < ((e.leader ? 620 : 540) * (this.inGrass ? 0.38 : 1)) && sameLevel;

      if (e.state === 'patrol') {
        if (canAggro) { e.state = 'chase'; this.audio?.playAlert?.(); }
        else {
          e.x = clamp(e.x + e.patrolDir * 52 * dt, e.homeX - 170, e.homeX + 170);
          e.facing = e.patrolDir;
          e.walkPhase += dt * 3.4;
          if (e.x <= e.homeX - 168 || e.x >= e.homeX + 168) e.patrolDir *= -1;
        }
      } else if (e.state === 'chase') {
        e.facing = dx >= 0 ? 1 : -1;
        if (!sameLevel || dist > 900) {
          // Ren escaped upward/far: wait below, then give up to patrol
          e.stateT += dt;
          if (e.stateT > 3.2) { e.state = 'patrol'; e.stateT = 0; if (this.attackTokenId === e.id) this.attackTokenId = null; }
        } else if ((this.attackTokenId !== null && this.attackTokenId !== e.id) || this._attackActive(e.id)) {
          // No attack token: circle Ren at a respectful distance, never windup.
          const ring = 225 + (e.id % 3) * 38;
          e.circleT += dt;
          if (e.circleT > 1.15) { e.circleT = 0; e.circleDir *= -1; }
          let dir = 0;
          if (dist < ring - 24) dir = dx >= 0 ? -1 : 1;       // back away
          else if (dist > ring + 42) dir = e.facing;          // close in to the ring
          else dir = e.circleDir;                             // pace sideways on the ring
          e.x += dir * e.speed * 0.62 * dt;
          e.walkPhase += dt * e.speed / 34;
          e.facing = dx >= 0 ? 1 : -1;
        } else if (dist > (e.leader ? 130 : 118)) {
          e.stateT = 0;
          e.x += e.facing * e.speed * dt;
          e.walkPhase += dt * e.speed / 30;
        } else if (this._claimAttack(e)) {
          e.attackFacing = e.facing; // locked through windup/strike/recover
          e.pattern = this._pickPattern(e);
          e.comboStage = 0;
          e.state = 'windup'; e.stateT = 0;
        } else {
          e.stateT = 0; // archer aiming / arrow flying: wait in chase
        }
      } else if (e.state === 'windup') {
        if (this.attackTokenId !== e.id) { e.state = 'chase'; e.stateT = 0; continue; }
        const pat = ATTACK_PATTERNS[e.pattern] || ATTACK_PATTERNS.chop;
        const windDur = pat.combo && e.comboStage === 1 ? 0.28 : pat.wind;
        e.stateT += dt;
        // facing locked from windup entry: enemy never turns back mid-swing
        e.facing = e.attackFacing ?? e.facing;
        if (e.stateT >= windDur && this.attackTokenId !== e.id && this._attackActive(e.id)) {
          e.stateT = windDur; // hold the raised sword until the arrow/aim clears
        } else if (e.stateT >= windDur) {
          e.state = 'strike'; e.stateT = 0; e.strikeHitDone = false;
          this.audio?.playSlash?.(pat.spin || e.leader);
          if (!pat.spin) this._enemyStrikeHit(e, pat); // spin hits mid-rotation
        }
      } else if (e.state === 'strike') {
        const pat = ATTACK_PATTERNS[e.pattern] || ATTACK_PATTERNS.chop;
        e.facing = e.attackFacing ?? e.facing;
        e.stateT += dt;
        e.x += e.facing * pat.lunge * dt;
        if (pat.spin && !e.strikeHitDone && e.stateT >= pat.strike * 0.45) {
          e.strikeHitDone = true;
          this._enemyStrikeHit(e, pat);
        }
        if (e.stateT >= pat.strike) {
          if (pat.combo && e.comboStage === 0) {
            e.comboStage = 1; // second hit: short re-windup, mirrored angle
            e.state = 'windup'; e.stateT = 0;
          } else { e.state = 'recover'; e.stateT = 0; }
        }
      } else if (e.state === 'recover') {
        const pat = ATTACK_PATTERNS[e.pattern] || ATTACK_PATTERNS.chop;
        e.stateT += dt;
        if (e.stateT >= pat.recover) {
          e.lastPattern = e.pattern;
          e.state = 'chase'; e.stateT = 0;
          if (this.attackTokenId === e.id) this.attackTokenId = null;
        }
      }
      e.x = clamp(e.x, 120, this.cfg.worldW - 80);
    }
    // separation: enemies never stack inside each other (done FIRST,
    // so it can never shove a bandit back into Ren afterwards)
    const alive = this._aliveScratch || (this._aliveScratch = []); alive.length = 0;
    for (const e of this.enemies) if (e.state !== 'dead') alive.push(e);
    for (let i = 0; i < alive.length; i++) {
      for (let j = i + 1; j < alive.length; j++) {
        const a = alive[i]; const b = alive[j];
        if (Math.abs(a.y - b.y) > 60) continue; // rooftop archer vs ground bandit
        const d = b.x - a.x;
        if (Math.abs(d) < 86) {
          const push = (86 - Math.abs(d)) / 2 * (d >= 0 ? 1 : -1);
          a.x -= push; b.x += push;
        }
      }
    }
    this._enforceKeepOut();
  }

  // Hard keep-out: an enemy body can NEVER overlap/hide Ren. Runs after
  // Ren's own movement, after enemy movement incl. strike lunge, and
  // again before drawing, so no rendered frame can show overlap.
  _enforceKeepOut() {
    const r = this.ren;
    if (!r || !this.enemies) return;
    for (let pass = 0; pass < 3; pass++) {
      for (const e of this.enemies) {
        if (e.state === 'dead' || Math.abs(r.y - e.y) >= 130) continue; // archers/spearmen/bandits alike
        const minDist = e.leader ? 122 : 110;
        const d = e.x - r.x;
        if (Math.abs(d) > 24) e.keepSide = d >= 0 ? 1 : -1;
        if (Math.abs(d) < minDist) {
          const side = Math.abs(d) > 4 ? (d >= 0 ? 1 : -1) : (e.keepSide || -e.facing || 1);
          e.x = clamp(r.x + side * minDist, 120, this.cfg.worldW - 80);
          if (e.type === 'archer') e.x = clamp(e.x, e.platMin, e.platMax);
          // Enemy pinned by world edge: Ren yields instead of overlapping.
          if (Math.abs(e.x - r.x) < minDist) r.x = clamp(e.x - side * minDist, 60, this.cfg.worldW - 60);
        }
      }
    }
  }

  _damageRen(dmg, fromFacing) {
    const r = this.ren;
    if (r.iframes > 0 || this.state !== 'playing') return;
    let final = dmg;
    if (r.blocking) {
      final = Math.max(1, Math.round(dmg * 0.18));
      r.stamina = clamp(r.stamina - 14, 0, 100); r.staminaDelay = 0.65;
      this._floater(r.x, r.y - REN_H - 24, `Blocked -${final}`, '#9fd8ff', 34);
      this.audio?.playClang?.();
    } else {
      r.hurtT = 0.32;
      r.vx = fromFacing * 330;
      r.attackT = 0; r.chargeT = 0;
      this.shake = Math.min(3.5, this.shake + 2.2);
      this._floater(r.x + r.facing * 30, r.y - REN_H - 30, `-${final}`, '#ff2d2d', 44); // taken: red -N
      this.audio?.playHit?.();
    }
    r.hp -= final;
    r.iframes = 0.8;
    if (r.hp <= 0) {
      r.hp = 0;
      this.deaths += 1;
      this.state = 'dead';
      this._showOverlay(`
        <div class="map1-card">
          <div class="map1-card-kanji">倒</div>
          <h2>FALLEN</h2>
          <p>The village still needs you, Ren.</p>
          <button data-act="respawn">Respawn at checkpoint</button>
          <button data-act="quit" class="ghost">Quit to menu</button>
        </div>`);
    }
    this._syncHud(true);
  }

  _victory() {
    if (this._enemiesRemaining() > 0) return; // ALL enemies must be defeated
    this.state = 'victory';
    const seconds = Math.round((performance.now() - this.startTime) / 1000);
    const stats = { kills: this.kills, deaths: this.deaths, sakura: this.sakuraCount, seconds, coins: this.coinsGot || 0, koban: 300 + this.sakuraCount * 50 + (this.coinsGot || 0) * 10 };
    this._showOverlay(`
      <div class="map1-card">
        <div class="map1-card-kanji">勝</div>
        <h2>${this.cfg.clearTitle}</h2>
        <p>Bandits defeated: ${stats.kills} · Golden Sakura: ${stats.sakura}/6 · Coins: ${stats.coins}/${this.cfg.coins.length} · Deaths: ${stats.deaths}<br>
        Time: ${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}</p>
        <div class="map1-reward"><img class="koban-coin-icon koban-coin-spin koban-coin-reward" src="/ui/koban-coin.webp" alt="" aria-hidden="true" /><span>Reward: +${stats.koban} Koban</span></div>
        <p class="map1-hook">${this.cfg.hook}</p>
        <button data-act="complete">Continue</button>
        <button data-act="quit" class="ghost">Quit to menu</button>
      </div>`);
    this._victoryStats = stats;
  }

  _pause() {
    if (this.ren) this.ren.chargeT = 0;
    this.state = 'paused';
    this._showOverlay(`
      <div class="map1-card">
        <div class="map1-card-kanji">止</div>
        <h2>PAUSED</h2>
        <p>A/D move · Shift run · Space jump x2 flip<br>J / click attack · hold K charge · F ninja star ∞ · H heal · L dodge / hold block</p>
        <button data-act="resume">Resume</button>
        <button data-act="respawn" class="ghost">Restart at checkpoint</button>
        <button data-act="quit" class="ghost">Quit to menu</button>
      </div>`);
  }
  _resume() { if (this.state === 'paused') { this.state = 'playing'; this._hideOverlay(); this._last = performance.now(); } }

  _showOverlay(html) {
    this._clearTouch(); // no stuck touch keys behind pause/dead/victory
    this.wrap.classList.add('overlay-open'); // hides touch buttons under the card
    this.el.overlay.innerHTML = html;
    this.el.overlay.classList.remove('hidden');
    this.el.overlay.querySelectorAll('button').forEach((btn) => {
      btn.onclick = () => {
        const act = btn.dataset.act;
        if (act === 'resume') this._resume();
        else if (act === 'respawn') {
          const sakura = this.sakuraCount;
          this._resetWorld(100);
          this.sakuraCount = sakura;
          this.state = 'playing';
          this._hideOverlay();
          this._syncHud(true);
        } else if (act === 'complete') {
          this.stop();
          this.onComplete(this._victoryStats);
        } else if (act === 'quit') {
          this.stop();
          this.onExit();
        }
      };
    });
  }
  _hideOverlay() { this.wrap.classList.remove('overlay-open'); this.el.overlay.classList.add('hidden'); this.el.overlay.innerHTML = ''; }

  _toast(msg) {
    // v37: centre toast line removed per Harsh — objective/HUD carry the info.
    this.el.toast.classList.add('hidden');
  }
  _floater(x, y, text, color, size = 34, icon = null) { this.floaters.push({ x, y, text, color, size, icon, t: 0.95 }); }

  _syncHud(force = false) {
    const r = this.ren;
    if (!r) return;
    // Called every physics step (120Hz): throttle DOM writes to 10Hz.
    // Damage/victory/respawn pass force=true so HP still feels instant.
    const nowMs = performance.now();
    if (!force && nowMs - (this._hudLastMs || 0) < 100) return;
    this._hudLastMs = nowMs;
    const hp = Math.max(0, Math.round(r.hp));
    const st = Math.round(r.stamina);
    if (force || hp !== this._hudHp) {
      this._hudHp = hp;
      this.el.hp.style.width = `${(hp / r.maxHp) * 100}%`;
      this.el.hpNum.textContent = `${hp} / ${r.maxHp}`;
    }
    if (force || st !== this._hudSt) {
      this._hudSt = st;
      this.el.st.style.width = `${st}%`;
      this.el.stNum.textContent = `${st} / 100`;
      this.el.st.style.filter = st <= 20 ? 'brightness(1.45) saturate(0.55)' : '';
    }
    const swordKey = `${this.sword?.id}|${this.sword?.level}`;
    if (this.el.swordName && (force || swordKey !== this._hudSwordKey)) {
      this._hudSwordKey = swordKey;
      const sw = this.sword || DEFAULT_SWORD;
      const st = this.swordStyle || ELEMENT_STYLE.STEEL;
      this.el.swordName.textContent = sw.name;
      this.el.swordElement.textContent = sw.element;
      this.el.swordElement.style.color = st.glow;
      this.el.swordElement.style.borderColor = st.glow;
      this.el.swordRow.title = `${sw.name} ${sw.jpName || ''} · ${sw.element} · ${sw.abilityName || ''}${sw.abilityEffect ? ` — ${sw.abilityEffect}` : ''}`;
    }
    const sak = `${this.sakuraCount} / 6`;
    if (this._hudSak !== sak) { this._hudSak = sak; this.el.sakura.textContent = sak; }
    const kob = String(this.kobanBalance ?? 0);
    if (this.el.koban && this._hudKob !== kob) { this._hudKob = kob; this.el.koban.textContent = kob; }
    if (this.el.starStatus) {
      const scd = r.shurikenCd || 0;
      const slabel = scd > 0 ? `F ${scd.toFixed(1)}s` : 'F ready';
      if (this._hudStarLabel !== slabel) { this._hudStarLabel = slabel; this.el.starStatus.textContent = slabel; }
      const sw2 = Math.round(clamp(100 - (scd / 0.6) * 100, 0, 100));
      if (this._hudStarW !== sw2) { this._hudStarW = sw2; this.el.starFill.style.width = `${sw2}%`; }
      if (this._hudStarCool !== (scd > 0)) {
        this._hudStarCool = scd > 0;
        this.el.starRow.classList.toggle('cooling', scd > 0);
        this.el.starRow.classList.toggle('ready', scd <= 0);
      }
    }
    if (this.el.healStatus) {
      const cd = Math.ceil(r.healCd || 0);
      const label = r.healT > 0 ? 'healing…' : cd > 0 ? `H ${cd}s` : 'H ready';
      if (this._hudHealLabel !== label) { this._hudHealLabel = label; this.el.healStatus.textContent = label; }
      const hw = Math.round(clamp(100 - ((r.healCd || 0) / 20) * 100, 0, 100));
      if (this._hudHealW !== hw) { this._hudHealW = hw; this.el.healFill.style.width = `${hw}%`; }
      if (this._hudHealCool !== (cd > 0)) {
        this._hudHealCool = cd > 0;
        this.el.healRow.classList.toggle('cooling', cd > 0);
        this.el.healRow.classList.toggle('ready', cd <= 0);
      }
    }
    const remaining = this._enemiesRemaining();
    if (this.el.enemies) {
      const label = `${remaining} / ${this.cfg.total}`;
      if (this._hudEnemies !== label) { this._hudEnemies = label; this.el.enemies.textContent = label; }
    }
    const leader = this.enemies?.find((e) => e.leader); // archers are appended after the leader
    const minionsLeft = remaining - (leader && leader.state !== 'dead' ? 1 : 0);
    const obj = remaining === 0
      ? 'Sakura Village is safe.'
      : minionsLeft > 0
        ? `Defeat all bandits — ${remaining} / ${this.cfg.total} remaining`
        : leader && leader.state !== 'dead'
          ? `Gate open — defeat the ${this.cfg.leaderName}!`
          : 'Defeat all bandits — 0 remaining';
    if (this._hudObj !== obj) { this._hudObj = obj; this.el.objective.textContent = obj; }
  }

  // ---------- drawing ----------
  _draw() {
    const ctx = this.ctx;
    if (!this.ren) return;
    ctx.setTransform(this.dpr * this.scale, 0, 0, this.dpr * this.scale, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'medium';
    const viewW = this._viewW();
    // Smooth deterministic shake (random per-frame offsets looked like tearing)
    const shakeX = this.shake ? Math.sin(this.shakePhase) * this.shake : 0;
    const shakeY = this.shake ? Math.cos(this.shakePhase * 0.83) * this.shake * 0.45 : 0;
    const cam = clamp(this.cameraX + shakeX, 0, Math.max(0, this.cfg.worldW - viewW)); // never half-clip left edge

    // sky fallback only when the sky layer is missing (it covers the
    // whole screen otherwise — painting a gradient under it wasted fill)
    if (!this.layers?.sky) {
      if (!this._skyGrad) {
        const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
        grad.addColorStop(0, '#2b2138'); grad.addColorStop(0.55, '#8a4a52'); grad.addColorStop(1, '#3a2c33');
        this._skyGrad = grad;
      }
      ctx.fillStyle = this._skyGrad;
      ctx.fillRect(0, 0, viewW, VIEW_H + shakeY);
    }
    if (this.cfg.bamboo) this._drawBambooBg(cam, viewW); else if (this.layers?.sky) this._drawSkyLayer(this.layers.sky, cam, viewW);
    if (!this.cfg.bamboo && this.layers?.village) {
      // v31: original painterly village layer only — its sakura/maple
      // trees are complete in the artwork; no cartoon overlay trees.
      this._tileLayer(this.layers.village, cam * 0.42, GROUND_Y + 34, 660, { topFeather: 0, sideFeather: 0.10 });
    }
    // Dusk haze bands feather village->ground joins (no hard horizontal seam).
    ctx.fillStyle = this._grad(this.cfg.bamboo ? 'nightHaze' : 'haze', (c) => {
      const g = c.createLinearGradient(0, GROUND_Y - 120, 0, GROUND_Y + 90);
      if (this.cfg.bamboo) {
        g.addColorStop(0, 'rgba(10,24,44,0)'); g.addColorStop(0.62, 'rgba(10,28,42,0.34)'); g.addColorStop(1, 'rgba(3,10,14,0)');
      } else {
        g.addColorStop(0, 'rgba(92,54,78,0)'); g.addColorStop(0.62, 'rgba(92,54,78,0.20)'); g.addColorStop(1, 'rgba(48,30,42,0)');
      }
      return g;
    });
    ctx.fillRect(0, GROUND_Y - 120, viewW, 210);
    // distant torii gate at world end (culled when offscreen)
    const toriiX = this.cfg.worldW - 220 - cam;
    if (toriiX > -280 && toriiX < viewW + 280) this._drawTorii(toriiX, GROUND_Y);
    // Earth fill under feathered ground art so its lower alpha edge never shows.
    ctx.fillStyle = this._grad(this.cfg.bamboo ? 'nightEarth' : 'earth', (c) => {
      const g = c.createLinearGradient(0, GROUND_Y, 0, VIEW_H);
      if (this.cfg.bamboo) { g.addColorStop(0, '#10251a'); g.addColorStop(1, '#020805'); }
      else { g.addColorStop(0, '#4a3428'); g.addColorStop(1, '#24171f'); }
      return g;
    });
    ctx.fillRect(0, GROUND_Y + 72, viewW, VIEW_H - GROUND_Y - 72);
    if (this.cfg.bamboo) this._drawBambooGround(cam, viewW); else if (this.layers?.ground) this._tileLayer(this.layers.ground, cam, VIEW_H + 34, 330);
    else { ctx.fillStyle = '#4a3a2c'; ctx.fillRect(0, GROUND_Y, viewW, VIEW_H - GROUND_Y); }

    ctx.save();
    ctx.translate(-cam, shakeY);
    // Cull everything offscreen: houses/enemies are detailed vector
    // drawings — painting all of them every frame was a major lag source.
    const visL = cam - 260; const visR = cam + viewW + 260;
    for (const p of this.cfg.platforms) {
      if (p.x + p.w < visL || p.x > visR) continue;
      if (p.house) this._drawArcherHouse(p); else if (p.bamboo) this._drawBambooPlatform(p); else if (!p.skipDraw) this._drawPlatform(p);
    }
    if (150 > visL && 150 < visR) this._drawWell(150, true); // spawn well
    for (const c of this.cfg.checkpoints) if (c > visL && c < visR) { this._drawWell(c - 138, this.checkpointsHit.has(c)); this._drawShrine(c, this.checkpointsHit.has(c)); }
    for (let i = 0; i < this.cfg.sakura.length; i++) {
      const s = this.cfg.sakura[i];
      if (s.x > visL && s.x < visR && !this.sakuraCollected.has(i)) this._drawSakuraPickup(s);
    }
    for (let i = 0; i < this.cfg.coins.length; i++) {
      const c = this.cfg.coins[i];
      if (c.x > visL && c.x < visR && !this.coinsCollected?.has(i)) this._drawCoin(c, i);
    }
    if (this.cfg.gateX > visL && this.cfg.gateX < visR) this._drawSealedGate();
    // Level 2 stealth grass / spike traps / bandit camp (world space,
    // culled inside). v26: this was never called from _draw at all.
    if (this.cfg.bamboo) this._drawGrassTrapsCamp(visL, visR);
    this._drawNightGrass(visL, visR, false, !this.cfg.bamboo); // v30: animated grass both maps
    this._enforceKeepOut();
    for (const e of this.enemies) if (e.type === 'archer' && e.state === 'aim' && e.x > visL && e.x < visR) this._drawAimLine(e);
    for (const e of this.enemies) if (e.x > visL && e.x < visR) this._drawEnemy(e);
    for (const a of this.arrows || []) if (a.x > visL && a.x < visR) this._drawArrow(a);
    for (const sh of this.shurikens || []) if (sh.x > visL && sh.x < visR) this._drawShuriken(sh);
    this._drawRen(); // Ren always drawn in front of enemies
    this._drawNightGrass(visL, visR, true, !this.cfg.bamboo); // sparse front blades at his feet
    // heal spell: sakura petals spiralling up around Ren + soft glow ring
    if (this.healPetals?.length) {
      const r = this.ren;
      ctx.save();
      ctx.globalAlpha = 0.35 + Math.sin(performance.now() / 90) * 0.12;
      ctx.strokeStyle = '#ff9fb8'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.ellipse(r.x, r.y + 4, 74, 16, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
      for (const p of this.healPetals) {
        ctx.save();
        ctx.translate(p.x, p.y); ctx.rotate(p.rot);
        ctx.scale(1, 0.4 + 0.6 * Math.abs(Math.sin(p.rot * 2)));
        this._petalShape(p.s * 1.3, clamp(p.t / 0.7, 0, 1));
        ctx.restore();
      }
    }
    for (const f of this.floaters) {
      if (f.x < visL || f.x > visR) continue;
      ctx.globalAlpha = clamp(f.t / 0.5, 0, 1);
      ctx.font = `900 ${f.size || 34}px Georgia, serif`;
      ctx.textAlign = 'center';
      ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(10,6,8,0.85)';
      let textX = f.x;
      if (f.icon === 'koban' && this.kobanCoinImg) {
        // Spinning, glowing coin beside the +50 Koban reward text
        const age = 0.95 - f.t;
        const coinSize = (f.size || 34) * 1.55;
        const textW = ctx.measureText(f.text).width;
        const coinX = f.x - textW / 2 - coinSize * 0.62;
        textX = f.x + coinSize * 0.34;
        ctx.save();
        ctx.translate(coinX, f.y - (f.size || 34) * 0.34);
        ctx.scale(Math.max(0.14, Math.abs(Math.cos(age * 11))), 1); // coin-flip spin
        ctx.drawImage(this.coinSprite || this.kobanCoinImg, -coinSize / 2, -coinSize / 2, coinSize, coinSize);
        ctx.restore();
      }
      ctx.strokeText(f.text, textX, f.y);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, textX, f.y);
      ctx.globalAlpha = 1;
    }
    ctx.restore();

    // Airborne particles (screen space): bamboo leaves floating on
    // the night wind in Level 2, sakura petals in Level 1. Both are
    // fixed capped pools; low quality draws fewer.
    if (this.cfg.bamboo) {
      this._drawFloatingLeaves(viewW, false);
    } else {
      const petalCap = this._quality === 'low' ? 12 : 22;
      for (let pi = 0; pi < Math.min(petalCap, this.petals.length); pi++) {
        const p = this.petals[pi];
        const x = p.x + Math.sin(p.drift) * 26;
        ctx.save();
        ctx.translate(x, p.y);
        ctx.rotate(p.rot + Math.sin(p.drift) * 0.5);
        ctx.scale(1, 0.35 + 0.65 * Math.abs(Math.sin(p.drift * 1.4))); // tumble
        this._petalShape(p.s * 1.25, 0.94);
        ctx.restore();
      }
    }
    // soft vignette for readability
    if (!this._vignette || this._vignetteW !== viewW) { // cached, rebuilt only on resize
      const vg = ctx.createRadialGradient(viewW / 2, VIEW_H / 2, VIEW_H * 0.42, viewW / 2, VIEW_H / 2, VIEW_H * 0.95);
      vg.addColorStop(0, 'rgba(0,0,0,0)');
      vg.addColorStop(1, 'rgba(8,4,10,0.42)');
      this._vignette = vg; this._vignetteW = viewW;
    }
    ctx.fillStyle = this._vignette;
    ctx.fillRect(0, 0, viewW, VIEW_H);
  }


  // Level-2 bamboo background, pre-rendered once into tile strips
  // (v26): drawing ~45 stalks x segments/leaves procedurally every
  // frame was the Level-2 lag source. Each parallax layer is now an
  // offscreen strip (1.25x supersampled, wrap-drawn edges so tiles
  // seam invisibly) blitted with its parallax offset.

  // Realistic bamboo culm between two points: cylindrical gradient
  // shading (dark edge -> lit belly -> rim light), segmented nodes with
  // a raised ring + pale band, fine vertical fibres. Used for scaffold
  // poles, braces and spike stakes so they read as real bamboo, not lines.
  _bambooPole(g, x1, y1, x2, y2, w, pal = {}) {
    const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1;
    const ang = Math.atan2(dy, dx);
    const dark = pal.dark || '#2c5a38', mid = pal.mid || '#4c8a52', lite = pal.lite || '#8fc46a', node = pal.node || '#274d2f';
    g.save(); g.translate(x1, y1); g.rotate(ang);
    const grad = g.createLinearGradient(0, -w / 2, 0, w / 2);
    grad.addColorStop(0, dark); grad.addColorStop(0.32, lite); grad.addColorStop(0.55, mid); grad.addColorStop(1, dark);
    g.fillStyle = grad;
    g.beginPath(); g.roundRect(0, -w / 2, len, w, w / 2); g.fill();
    // fibres
    g.globalAlpha = 0.18; g.strokeStyle = dark; g.lineWidth = 1;
    for (const fy of [-0.28, -0.1, 0.14, 0.3]) { g.beginPath(); g.moveTo(2, fy * w); g.lineTo(len - 2, fy * w); g.stroke(); }
    g.globalAlpha = 1;
    // nodes: raised ring + pale band + shadow lip
    const seg = pal.seg || 86;
    for (let nx = seg * 0.6; nx < len - 6; nx += seg) {
      g.fillStyle = node; g.fillRect(nx - 2.5, -w / 2 - 1.5, 5, w + 3);
      g.fillStyle = 'rgba(235,245,205,0.75)'; g.fillRect(nx + 2.5, -w / 2, 2.5, w);
      g.fillStyle = 'rgba(0,0,0,0.28)'; g.fillRect(nx - 5, -w / 2, 2.5, w);
    }
    // rim light along the lit edge
    g.strokeStyle = 'rgba(230,250,200,0.55)'; g.lineWidth = Math.max(1.4, w * 0.1);
    g.beginPath(); g.moveTo(3, -w * 0.3); g.lineTo(len - 3, -w * 0.3); g.stroke();
    g.restore();
  }
  _ropeLashing(g, x, y, w = 30, h = 34) {
    // hemp rope X-lashing at a scaffold joint
    g.save(); g.translate(x, y);
    g.strokeStyle = '#8a6c42'; g.lineWidth = 5; g.lineCap = 'round';
    for (let i = -2; i <= 2; i++) {
      g.beginPath(); g.moveTo(-w / 2, i * 6 - h / 4); g.lineTo(w / 2, i * 6 + h / 4); g.stroke();
      g.beginPath(); g.moveTo(-w / 2, i * 6 + h / 4); g.lineTo(w / 2, i * 6 - h / 4); g.stroke();
    }
    g.strokeStyle = 'rgba(240,220,170,0.7)'; g.lineWidth = 1.6;
    for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(-w / 2, i * 6 - h / 4 - 2); g.lineTo(w / 2, i * 6 + h / 4 - 2); g.stroke(); }
    g.fillStyle = '#6e522c'; g.beginPath(); g.arc(0, 0, 5, 0, 7); g.fill();
    g.restore();
  }
  _bambooStrips() {
    if (this._bambooStripCache) return this._bambooStripCache;
    const SS = 1.25;
    const mk = (w, h) => {
      const c = document.createElement('canvas');
      c.width = Math.round(w * SS); c.height = Math.round(h * SS);
      const g = c.getContext('2d'); g.scale(SS, SS);
      return [c, g];
    };
    const layers = [
      { par: 0.12, spacing: 132, w: 15, alpha: 0.55, pal: { dark: '#04121a', mid: '#0a242a', lite: '#1d4044', node: '#05141c' }, leaf: ['#102f33', '#1a4442', '#2a5c52'] },
      { par: 0.3, spacing: 112, w: 22, alpha: 0.82, pal: { dark: '#061f14', mid: '#0f3822', lite: '#2c5c3a', node: '#071f14' }, leaf: ['#143d28', '#205c38', '#356f45'] },
      { par: 0.55, spacing: 158, w: 32, alpha: 1, pal: { dark: '#082716', mid: '#16452a', lite: '#4f8a4c', node: '#092716' }, leaf: ['#1a4d2c', '#2b6b3c', '#4c8a4e'] },
    ].map((L) => {
      const stripW = L.spacing * 14;
      const [canvas, g] = mk(stripW, VIEW_H);
      g.globalAlpha = L.alpha;
      const leaf = (x, y, ang, len, col) => {
        // lanceolate bamboo leaf: pointed at both ends, centre vein
        g.save(); g.translate(x, y); g.rotate(ang);
        g.fillStyle = col;
        g.beginPath(); g.moveTo(0, 0);
        g.quadraticCurveTo(len * 0.45, -len * 0.13, len, 0);
        g.quadraticCurveTo(len * 0.45, len * 0.1, 0, 0); g.fill();
        g.strokeStyle = 'rgba(20,50,28,0.5)'; g.lineWidth = 1;
        g.beginPath(); g.moveTo(2, 0); g.quadraticCurveTo(len * 0.5, -len * 0.02, len - 3, 0); g.stroke();
        g.restore();
      };
      const stalk = (x0, hsh) => {
        const lean = (hsh - 0.5) * 44;
        const topY = 30 + hsh * 150;
        const topX = x0 + lean;
        const xAt = (y) => x0 + lean * Math.pow(1 - y / VIEW_H, 1.4);
        // culm as stacked tapered segments with node rings
        const segH = 118;
        for (let y = VIEW_H; y > topY; y -= segH) {
          const y2 = Math.max(topY, y - segH);
          const t = 1 - y / VIEW_H;
          const wSeg = L.w * (1 - t * 0.38);
          this._bambooPole(g, xAt(y), y + 4, xAt(y2), y2 - 2, wSeg, { ...L.pal, seg: 9999 });
          // node ring at segment joint
          const nx = xAt(y2);
          g.fillStyle = L.pal.node; g.fillRect(nx - wSeg / 2 - 2, y2 - 3, wSeg + 4, 6);
          g.fillStyle = 'rgba(238,248,210,0.8)'; g.fillRect(nx - wSeg / 2 - 2, y2 + 3, wSeg + 4, 3);
        }
        // branchlets with leaf clusters at upper nodes
        for (let b = 0; b < 5; b++) {
          const by = topY + 40 + b * (120 + hsh * 50);
          if (by > VIEW_H - 260) break;
          const bx = xAt(by);
          const dir = (b + (hsh > 0.5 ? 1 : 0)) % 2 ? 1 : -1;
          const bl = 54 + hsh * 46;
          g.strokeStyle = L.pal.dark; g.lineWidth = 3;
          g.beginPath(); g.moveTo(bx, by);
          g.quadraticCurveTo(bx + dir * bl * 0.6, by - 18, bx + dir * bl, by - 6); g.stroke();
          for (let l = 0; l < 7; l++) {
            const lt = l / 6;
            const lx = bx + dir * bl * lt, ly = by - Math.sin(lt * Math.PI) * 16 - lt * 4;
            leaf(lx, ly, dir * (0.35 + (l % 3) * 0.34) + (dir > 0 ? 0 : Math.PI) * 0 + (dir > 0 ? 0.15 : Math.PI - 0.15) - (dir > 0 ? 0.15 : 0), 44 + ((l * 37 + hsh * 40) % 30), L.leaf[l % 3]);
            leaf(lx, ly + 4, (dir > 0 ? 0.95 : Math.PI - 0.95) + (l % 2) * 0.3, 36 + ((l * 23) % 24), L.leaf[(l + 1) % 3]);
          }
        }
        // crown leaves at the tip
        for (let l = 0; l < 6; l++) leaf(topX, topY + 6, -0.5 + l * 0.42 + (hsh - 0.5), 52 + (l % 3) * 14, L.leaf[l % 3]);
      };
      for (let i = -1; i < 15; i++) {
        const hsh = Math.abs(Math.sin(i * 127.1 + L.par * 977) * 43758.5) % 1;
        const x = i * L.spacing + hsh * 34;
        stalk(x, hsh); stalk(x - stripW, hsh); stalk(x + stripW, hsh); // wrap copies: no seam
      }
      return { ...L, canvas, stripW };
    });
    // Ground detail strip (v28): moonlit soil, irregular path stones
    // with bevel/cracks, fallen-leaf litter and static grass bases.
    // Pre-rendered once; the animated blades are drawn separately.
    const gStripW = 90 * 24; const gTop = GROUND_Y - 48;
    const [gCanvas, gg] = mk(gStripW, VIEW_H - gTop);
    gg.translate(0, -gTop);
    for (let i = -1; i < 25; i++) {
      const hsh = Math.abs(Math.sin(i * 91.7) * 24634.6) % 1;
      const h2 = Math.abs(Math.sin(i * 47.3 + 9.1) * 12543.2) % 1;
      for (const x of [i * 90 + hsh * 40, i * 90 + hsh * 40 - gStripW, i * 90 + hsh * 40 + gStripW]) {
        // soil mottling + tiny pebbles/speckles
        gg.fillStyle = h2 > 0.5 ? 'rgba(18,42,28,0.55)' : 'rgba(6,20,14,0.6)';
        gg.beginPath(); gg.ellipse(x, GROUND_Y + 44 + hsh * 74, 58, 17, 0, 0, 7); gg.fill();
        for (let q = 0; q < 7; q++) {
          const qx = x + ((q * 37 + hsh * 70) % 96) - 48, qy = GROUND_Y + 18 + ((q * 29 + h2 * 50) % 108);
          gg.fillStyle = q % 2 ? 'rgba(150,170,150,0.28)' : 'rgba(40,70,48,0.5)';
          gg.beginPath(); gg.ellipse(qx, qy, 2.5 + (q % 3), 1.5, 0, 0, 7); gg.fill();
        }
        // irregular stepping stone: polygon, moonlit top, dark base, crack
        const sx = x, sy = GROUND_Y + 36 + hsh * 52, sw = 30 + hsh * 24, sh = 8 + h2 * 4;
        gg.fillStyle = 'rgba(4,10,8,0.65)';
        gg.beginPath(); gg.ellipse(sx, sy + sh + 3, sw * 0.95, 5, 0, 0, 7); gg.fill();
        const stone = gg.createLinearGradient(0, sy - sh, 0, sy + sh);
        stone.addColorStop(0, '#8fa39b'); stone.addColorStop(0.38, '#5d7268'); stone.addColorStop(1, '#2c3d36');
        gg.fillStyle = stone;
        gg.beginPath();
        gg.moveTo(sx - sw, sy + 2); gg.lineTo(sx - sw * 0.62, sy - sh);
        gg.lineTo(sx - sw * 0.12, sy - sh - 2); gg.lineTo(sx + sw * 0.55, sy - sh + 1);
        gg.lineTo(sx + sw, sy + 1); gg.lineTo(sx + sw * 0.7, sy + sh);
        gg.lineTo(sx - sw * 0.45, sy + sh + 1); gg.closePath(); gg.fill();
        gg.strokeStyle = 'rgba(225,245,230,0.5)'; gg.lineWidth = 1.6;
        gg.beginPath(); gg.moveTo(sx - sw * 0.6, sy - sh + 1); gg.lineTo(sx + sw * 0.5, sy - sh + 2); gg.stroke();
        gg.strokeStyle = 'rgba(18,30,26,0.65)'; gg.lineWidth = 1.3;
        gg.beginPath(); gg.moveTo(sx - sw * 0.25, sy - sh + 2);
        gg.lineTo(sx - sw * 0.05, sy + 1); gg.lineTo(sx + sw * 0.22, sy + sh - 1); gg.stroke();
        // fallen bamboo leaves litter
        for (let lf = 0; lf < 6; lf++) { const lx = x + ((lf * 53 + hsh * 80) % 104) - 52, ly = GROUND_Y + 14 + ((lf * 31) % 104);
          gg.save(); gg.translate(lx, ly); gg.rotate(lf * 1.1 + hsh * 2);
          gg.fillStyle = lf % 3 === 0 ? 'rgba(150,160,84,0.42)' : lf % 2 ? 'rgba(62,110,66,0.5)' : 'rgba(104,128,66,0.45)';
          gg.beginPath(); gg.moveTo(-16, 0); gg.quadraticCurveTo(0, -4.4, 17, 0);
          gg.quadraticCurveTo(0, 3.6, -16, 0); gg.fill(); gg.restore(); }
        // v30: NO static grass baked into the strip — only a soft soil
        // shadow mound; every visible blade is animated in _drawNightGrass.
        gg.fillStyle = 'rgba(8,30,18,0.55)';
        gg.beginPath(); gg.ellipse(x, GROUND_Y + 3, 34, 6, 0, 0, 7); gg.fill();
      }
    }
    // Pre-rendered star field strip (v28): 240 stars, a few bright
    // cross-sparkles and a faint milky band — blitted at 0.03 parallax.
    const starW = 1800;
    const [starCanvas, sg] = mk(starW, 760);
    const band = sg.createLinearGradient(0, 80, starW, 620);
    band.addColorStop(0, 'rgba(150,180,255,0)'); band.addColorStop(0.5, 'rgba(150,180,255,0.055)'); band.addColorStop(1, 'rgba(150,180,255,0)');
    sg.fillStyle = band; sg.save(); sg.translate(starW / 2, 340); sg.rotate(-0.32);
    sg.fillRect(-starW, -95, starW * 2, 190); sg.restore();
    for (let i = 0; i < 240; i++) {
      const hx = Math.abs(Math.sin(i * 127.1 + 311.7) * 43758.5) % 1;
      const hy = Math.abs(Math.sin(i * 269.5 + 183.3) * 28001.8) % 1;
      const sx = hx * starW, sy = Math.pow(hy, 1.35) * 720 + 8;
      const big = i % 37 === 0, mid = i % 7 === 0;
      sg.fillStyle = big ? 'rgba(255,252,235,0.98)' : mid ? 'rgba(220,235,255,0.9)' : 'rgba(190,215,255,0.62)';
      sg.beginPath(); sg.arc(sx, sy, big ? 2.5 : mid ? 1.7 : 1.05, 0, 7); sg.fill();
      if (big) { // cross sparkle
        sg.strokeStyle = 'rgba(235,245,255,0.55)'; sg.lineWidth = 1.2;
        sg.beginPath(); sg.moveTo(sx - 10, sy); sg.lineTo(sx + 10, sy);
        sg.moveTo(sx, sy - 10); sg.lineTo(sx, sy + 10); sg.stroke();
      }
    }
    this._bambooStripCache = { layers, ground: { canvas: gCanvas, stripW: gStripW, top: gTop },
      stars: { canvas: starCanvas, stripW: starW } };
    return this._bambooStripCache;
  }
  _blitStrip(strip, offset, y, h, viewW) {
    const ctx = this.ctx;
    let x = -(((offset % strip.stripW) + strip.stripW) % strip.stripW);
    for (; x < viewW; x += strip.stripW) ctx.drawImage(strip.canvas, x, y, strip.stripW, h);
  }
  _drawBambooBg(cam, viewW) {
    const ctx = this.ctx;
    // Dark night behind the bamboo: deep navy/black sky (v28).
    ctx.fillStyle = this._grad('nightSky', (c) => {
      const g = c.createLinearGradient(0, 0, 0, VIEW_H);
      g.addColorStop(0, '#000108'); g.addColorStop(0.34, '#010612');
      g.addColorStop(0.62, '#02101a'); g.addColorStop(0.86, '#010d0c');
      g.addColorStop(1, '#000604');
      return g;
    });
    ctx.fillRect(0, 0, viewW, VIEW_H);
    const strips = this._bambooStrips();
    // Stars (pre-rendered, slow parallax) + a few capped twinkles.
    if (strips.stars) this._blitStrip(strips.stars, cam * 0.03, 0, 760, viewW);
    const tw = this._quality === 'low' ? 8 : 18;
    const now = performance.now() / 1000;
    ctx.fillStyle = '#eef6ff';
    for (let i = 0; i < tw; i++) {
      const hx = Math.abs(Math.sin(i * 91.7 + 17.3) * 24634.6) % 1;
      const hy = Math.abs(Math.sin(i * 47.3 + 71.9) * 12543.2) % 1;
      ctx.globalAlpha = 0.25 + 0.65 * Math.abs(Math.sin(now * (0.9 + hx) + i * 1.7));
      ctx.beginPath(); ctx.arc(hx * viewW, 26 + hy * 430, 1.7, 0, 7); ctx.fill();
    }
    ctx.globalAlpha = 1;
    // Big bright moon with layered glow, craters and rim light.
    const mx = viewW * 0.78, my = 176, mr = 94;
    if (this._moonHaloW !== viewW) { this._gradCacheMap.delete('moonHalo'); this._moonHaloW = viewW; }
    const halo = this._grad('moonHalo', (c) => {
      const g = c.createRadialGradient(mx, my, mr * 0.4, mx, my, mr * 3.4);
      g.addColorStop(0, 'rgba(255,246,205,0.5)'); g.addColorStop(0.34, 'rgba(210,232,255,0.2)');
      g.addColorStop(0.68, 'rgba(140,190,255,0.07)'); g.addColorStop(1, 'rgba(120,170,255,0)');
      return g;
    });
    ctx.fillStyle = halo;
    ctx.beginPath(); ctx.arc(mx, my, mr * 3.4, 0, 7); ctx.fill();
    if (this._moonFaceW !== viewW) { this._gradCacheMap.delete('moonFace'); this._moonFaceW = viewW; }
    const moonGrad = this._grad('moonFace', (c) => {
      const g = c.createRadialGradient(mx - mr * 0.38, my - mr * 0.42, mr * 0.12, mx, my, mr * 1.08);
      g.addColorStop(0, '#fffdf2'); g.addColorStop(0.55, '#fdf3cf');
      g.addColorStop(0.86, '#ecd9a4'); g.addColorStop(1, '#cdb37e');
      return g;
    });
    ctx.fillStyle = moonGrad;
    ctx.beginPath(); ctx.arc(mx, my, mr, 0, 7); ctx.fill();
    // craters / maria (fixed offsets, cheap arcs)
    ctx.fillStyle = 'rgba(196,170,116,0.4)';
    for (const [cx, cy, cr] of [[-0.34,-0.18,0.2],[0.24,0.3,0.26],[0.42,-0.34,0.14],[-0.08,0.52,0.15],[0.05,-0.55,0.11],[-0.55,0.34,0.12]]) {
      ctx.beginPath(); ctx.arc(mx + cx * mr, my + cy * mr, cr * mr, 0, 7); ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,255,240,0.35)';
    ctx.beginPath(); ctx.arc(mx - mr * 0.34, my - mr * 0.4, mr * 0.34, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(255,250,220,0.85)'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(mx, my, mr - 1.2, 0, 7); ctx.stroke();
    // v29: moonlight shaft shade-lines removed — clean dark night
    // dim background leaves floating behind the bamboo
    this._drawFloatingLeaves(viewW, true);
    for (const L of strips.layers) this._blitStrip(L, cam * L.par, 0, VIEW_H, viewW);
  }
  // Floating bamboo leaves: elongated lanceolate blades with a centre
  // vein, tumbling and swaying as they drift. Fixed pool, capped.
  _drawFloatingLeaves(viewW, back) {
    const ctx = this.ctx;
    if (!this.nightLeaves) return;
    const cap = this._quality === 'low' ? (back ? 6 : 9) : (back ? 11 : 15);
    const tones = back
      ? ['rgba(38,92,64,0.5)', 'rgba(52,116,76,0.45)', 'rgba(70,132,82,0.4)']
      : ['rgba(92,186,108,0.94)', 'rgba(126,208,118,0.92)', 'rgba(172,226,132,0.9)'];
    let drawn = 0;
    for (const lf of this.nightLeaves) {
      if (lf.back !== back || drawn >= cap) continue;
      drawn++;
      const sway = Math.sin(lf.drift) * (back ? 18 : 30);
      const bob = Math.cos(lf.drift * 0.8) * 9;
      const len = lf.s * (back ? 0.9 : 1.55);
      ctx.save();
      ctx.translate(lf.x + sway, lf.y + bob);
      ctx.rotate(lf.rot + Math.sin(lf.drift) * 0.45);
      // foreshorten as the leaf tumbles edge-on
      ctx.scale(1, 0.35 + 0.65 * Math.abs(Math.sin(lf.drift * 1.3)));
      ctx.fillStyle = tones[lf.tone];
      ctx.beginPath();
      ctx.moveTo(-len / 2, 0);
      ctx.quadraticCurveTo(-len * 0.08, -len * 0.17, len / 2, 0);
      ctx.quadraticCurveTo(-len * 0.08, len * 0.14, -len / 2, 0);
      ctx.fill();
      ctx.strokeStyle = back ? 'rgba(16,44,30,0.5)' : 'rgba(24,70,36,0.65)';
      ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(-len / 2 + 2, 0); ctx.quadraticCurveTo(0, -len * 0.02, len / 2 - 2, 0); ctx.stroke();
      ctx.restore();
    }
  }
  _drawBambooGround(cam, viewW) {
    const ctx = this.ctx;
    // Dark moonlit forest floor.
    ctx.fillStyle = this._grad('nightGround', (c) => {
      const g = c.createLinearGradient(0, GROUND_Y - 30, 0, VIEW_H);
      g.addColorStop(0, '#1a4530'); g.addColorStop(0.22, '#0f2f20');
      g.addColorStop(0.62, '#071c12'); g.addColorStop(1, '#020a06');
      return g;
    });
    ctx.fillRect(0, GROUND_Y - 6, viewW, VIEW_H - GROUND_Y + 6);
    // moonlight sheen along the walking surface
    ctx.fillStyle = this._grad('nightGroundSheen', (c) => {
      const g = c.createLinearGradient(0, GROUND_Y - 8, 0, GROUND_Y + 42);
      g.addColorStop(0, 'rgba(215,245,220,0.34)'); g.addColorStop(0.35, 'rgba(150,215,175,0.13)');
      g.addColorStop(1, 'rgba(120,200,160,0)');
      return g;
    });
    ctx.fillRect(0, GROUND_Y - 8, viewW, 50);
    const ground = this._bambooStrips().ground;
    this._blitStrip(ground, cam, ground.top, VIEW_H - ground.top, viewW);
  }
  // Realistic animated grass along the walking surface: tapered
  // blades in deterministic world-anchored tufts, swaying/floating
  // on wind gusts. Only visible tufts draw; low quality thins them.
  _drawNightGrass(visL, visR, front, dusk = false) {
    const ctx = this.ctx;
    const low = this._quality === 'low';
    const spacing = front ? (low ? 150 : 104) : (low ? 92 : 58);
    const blades = front ? 3 : (low ? 3 : 5);
    const t = performance.now() / 1000;
    const gust = Math.sin(t * 0.9) * 0.5 + Math.sin(t * 2.3 + 1.4) * 0.28;
    // cached blade gradients (dark base -> moonlit tip), built once
    const gradKey = dusk ? '_grassGradsDusk' : '_grassGrads';
    if (!this[gradKey]) {
      const tips = dusk ? ['#4d8a4a', '#6aa854', '#93c46a'] : ['#2e7d46', '#3f9a55', '#5cb56a'];
      const base = dusk ? '#24351c' : '#0a2c18'; const mid = dusk ? '#3d6630' : '#1d5c34';
      this[gradKey] = tips.map((tip) => {
        const g = ctx.createLinearGradient(0, GROUND_Y + 4, 0, GROUND_Y - 76);
        g.addColorStop(0, base); g.addColorStop(0.55, mid); g.addColorStop(1, tip);
        return g;
      });
    }
    const grassGrads = this[gradKey];
    const first = Math.floor(visL / spacing) * spacing;
    ctx.lineCap = 'round';
    for (let x = first; x < visR; x += spacing) {
      const hsh = Math.abs(Math.sin(x * 0.173 + (front ? 9.7 : 3.1)) * 24634.6) % 1;
      if (front && hsh < 0.34) continue; // sparse foreground
      const baseX = x + hsh * spacing * 0.7;
      for (let b = 0; b < blades; b++) {
        const bh = Math.abs(Math.sin((x + b * 31) * 0.37) * 12543.2) % 1;
        const hgt = (front ? 34 : 46) + bh * (front ? 30 : 44);
        const lean = (b - (blades - 1) / 2) * 7 + (bh - 0.5) * 10;
        const sway = Math.sin(t * 1.7 + x * 0.018 + b * 0.9) * 7.5 + gust * 11 + Math.sin(t * 3.3 + x * 0.11 + b * 2.1) * 2.6; // v30: every blade moves
        const tipX = baseX + lean + sway, tipY = GROUND_Y + 3 - hgt;
        const wdt = front ? 5.4 : 6.6;
        ctx.fillStyle = grassGrads[(b + (hsh > 0.5 ? 1 : 0)) % 3];
        ctx.globalAlpha = front ? 0.82 : 0.95;
        ctx.beginPath();
        ctx.moveTo(baseX - wdt / 2, GROUND_Y + 4);
        ctx.quadraticCurveTo(baseX - wdt * 0.18 + sway * 0.35, GROUND_Y - hgt * 0.58, tipX, tipY);
        ctx.quadraticCurveTo(baseX + wdt * 0.2 + sway * 0.3, GROUND_Y - hgt * 0.52, baseX + wdt / 2, GROUND_Y + 4);
        ctx.closePath(); ctx.fill();
        // pale moonlit edge on some blades
        if (b % 2 === 0) {
          ctx.strokeStyle = 'rgba(205,245,205,0.4)'; ctx.lineWidth = 1.1;
          ctx.beginPath(); ctx.moveTo(baseX, GROUND_Y + 2);
          ctx.quadraticCurveTo(baseX + sway * 0.35, GROUND_Y - hgt * 0.58, tipX, tipY + 2); ctx.stroke();
        }
        // v30 grass variety, all swaying with the same wind: seed-head
        // stalks nod at the tip, broad leaf blades flap wider.
        if (!front && b === blades - 1 && hsh > 0.45) {
          const nod = Math.sin(t * 2.2 + x * 0.05 + b) * 5 + gust * 7;
          ctx.strokeStyle = dusk ? 'rgba(190,170,90,0.9)' : 'rgba(170,200,120,0.9)'; ctx.lineWidth = 2.2;
          ctx.beginPath(); ctx.moveTo(baseX, GROUND_Y + 3);
          ctx.quadraticCurveTo(baseX + sway * 0.5, GROUND_Y - hgt * 0.7, tipX + nod * 0.4, tipY - 12); ctx.stroke();
          ctx.fillStyle = dusk ? '#d8bc7c' : '#b9d189';
          for (let sd = 0; sd < 4; sd++) {
            ctx.beginPath();
            ctx.ellipse(tipX + nod * 0.4 + (sd % 2 ? 4 : -4), tipY - 10 - sd * 6, 3.4, 6, (sd % 2 ? 0.5 : -0.5) + nod * 0.02, 0, 7);
            ctx.fill();
          }
        } else if (!front && b === 0 && hsh <= 0.45) {
          const flap = Math.sin(t * 2.6 + x * 0.07) * 6 + gust * 8;
          ctx.fillStyle = grassGrads[2]; ctx.globalAlpha = 0.85;
          ctx.beginPath();
          ctx.moveTo(baseX, GROUND_Y + 3);
          ctx.quadraticCurveTo(baseX + 16 + flap * 0.6, GROUND_Y - hgt * 0.45, baseX + 30 + flap, GROUND_Y - hgt * 0.72);
          ctx.quadraticCurveTo(baseX + 12 + flap * 0.4, GROUND_Y - hgt * 0.3, baseX + 4, GROUND_Y + 3);
          ctx.closePath(); ctx.fill(); ctx.globalAlpha = front ? 0.82 : 0.95;
        }
      }
    }
    ctx.globalAlpha = 1;
  }
  _drawBambooPlatform(p) {
    const ctx = this.ctx; // realistic lashed bamboo scaffold, archer on top
    const pal = { dark: '#2c5a38', mid: '#4c8a52', lite: '#93c96a', node: '#274d2f', seg: 92 };
    const dry = { dark: '#6e5a34', mid: '#a8894e', lite: '#d8bc7c', node: '#57451f', seg: 92 };
    // v35: no gray shadow under platform
    const posts = [p.x + 26, p.x + p.w / 2, p.x + p.w - 26];
    // diagonal cross-braces behind the posts
    this._bambooPole(ctx, posts[0], GROUND_Y - 6, posts[2], p.y + 66, 13, pal);
    this._bambooPole(ctx, posts[2], GROUND_Y - 6, posts[0], p.y + 66, 13, pal);
    // horizontal bearer under the deck
    this._bambooPole(ctx, p.x - 6, p.y + 34, p.x + p.w + 6, p.y + 34, 17, dry);
    // vertical posts (culms with nodes), slight natural tilt
    posts.forEach((lx, i) => {
      this._bambooPole(ctx, lx + (i - 1) * 5, GROUND_Y + 4, lx, p.y + 16, 21, pal);
      // stone footing
      ctx.fillStyle = '#5c6658'; ctx.beginPath(); ctx.ellipse(lx + (i - 1) * 5, GROUND_Y + 2, 26, 9, 0, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(220,235,205,0.35)'; ctx.beginPath(); ctx.ellipse(lx + (i - 1) * 5 - 6, GROUND_Y - 2, 13, 4, 0, 0, 7); ctx.fill();
    });
    // deck: split-bamboo planks laid side by side, node marks + end grain
    const deckY = p.y - 2;
    for (let x = p.x - 12; x < p.x + p.w + 8; x += 27) {
      const grad = ctx.createLinearGradient(0, deckY - 9, 0, deckY + 13);
      grad.addColorStop(0, '#c9ad6e'); grad.addColorStop(0.4, '#a8894e'); grad.addColorStop(1, '#6e5a34');
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.roundRect(x, deckY - 8, 25, 20, 8); ctx.fill();
      ctx.strokeStyle = 'rgba(70,54,26,0.65)'; ctx.lineWidth = 1.6; ctx.stroke();
      ctx.fillStyle = 'rgba(87,69,31,0.8)'; ctx.fillRect(x + 11, deckY - 8, 3, 20); // node line
      ctx.strokeStyle = 'rgba(240,222,170,0.5)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x + 3, deckY - 4); ctx.lineTo(x + 22, deckY - 4); ctx.stroke();
    }
    // front rim pole the archer's feet rest behind
    this._bambooPole(ctx, p.x - 14, p.y + 13, p.x + p.w + 14, p.y + 13, 15, pal);
    // rope lashings at every joint
    for (const lx of posts) { this._ropeLashing(ctx, lx, p.y + 30, 34, 38); this._ropeLashing(ctx, lx, GROUND_Y - 120, 30, 32); }
    this._ropeLashing(ctx, posts[0] + 8, p.y + 66, 28, 30);
    this._ropeLashing(ctx, posts[2] - 8, p.y + 66, 28, 30);
    // hanging vine + leaves from deck edge
    ctx.strokeStyle = 'rgba(70,140,80,0.85)'; ctx.lineWidth = 3;
    const vt = performance.now() / 1000;
    for (const vx of [p.x + 60, p.x + p.w - 74]) {
      const vsway = Math.sin(vt * 1.6 + vx * 0.02) * 7 + Math.sin(vt * 0.9) * 5; // v30 vines sway too
      ctx.beginPath(); ctx.moveTo(vx, p.y + 16); ctx.quadraticCurveTo(vx + 12 + vsway * 0.5, p.y + 66, vx - 4 + vsway, p.y + 104); ctx.stroke();
      ctx.fillStyle = '#55a052';
      for (let l = 0; l < 4; l++) { ctx.save(); ctx.translate(vx + (l % 2 ? 9 : -7) + vsway * (0.3 + l * 0.22), p.y + 34 + l * 20); ctx.rotate((l % 2 ? 0.7 : 2.4) + Math.sin(vt * 2 + vx + l) * 0.16); ctx.beginPath(); ctx.ellipse(13, 0, 15, 4.4, 0, 0, 7); ctx.fill(); ctx.restore(); }
    }
  }
  _drawGrassTrapsCamp(visL, visR) {
    const ctx=this.ctx; const t=performance.now()/1000;
    for(const g of this.cfg.grass){if(g.x+g.w<visL||g.x>visR)continue;
      const gustS=Math.sin(t*0.9)*0.5+Math.sin(t*2.3+1.4)*0.28;
      // v30: two layers of tapered stealth blades — EVERY blade sways
      // on its own phase + shared gusts; seed heads nod, broad leaves flap.
      for(let layer=0;layer<2;layer++){
        const step=this._quality==='low'?30:19;
        for(let x=g.x+layer*9;x<g.x+g.w;x+=step){
          const hsh=Math.abs(Math.sin(x*1.7+layer*4.3))*1;
          const h=(layer?58:76)+hsh*(layer?44:58);
          const sway=Math.sin(t*(1.5+layer*0.35)+x*0.045+layer*1.7)*8+gustS*11+Math.sin(t*3.1+x*0.13)*2.4;
          const lean=(hsh-0.5)*16;
          ctx.fillStyle=layer?'rgba(86,178,104,0.95)':'rgba(40,116,70,0.95)';
          ctx.beginPath();
          ctx.moveTo(x-3.4,GROUND_Y+4);
          ctx.quadraticCurveTo(x-1+sway*0.35,GROUND_Y-h*0.6,x+lean+sway,GROUND_Y-h);
          ctx.quadraticCurveTo(x+2+sway*0.3,GROUND_Y-h*0.55,x+3.4,GROUND_Y+4);
          ctx.closePath();ctx.fill();
          ctx.strokeStyle='rgba(205,245,205,0.45)';ctx.lineWidth=1.1;
          ctx.beginPath();ctx.moveTo(x,GROUND_Y+2);ctx.quadraticCurveTo(x+sway*0.35,GROUND_Y-h*0.6,x+lean+sway,GROUND_Y-h+2);ctx.stroke();
          if(layer===1&&hsh>0.72){ // nodding seed head
            ctx.fillStyle='#b9d189';
            ctx.beginPath();ctx.ellipse(x+lean+sway,GROUND_Y-h-7,3.6,8,sway*0.03,0,7);ctx.fill();
          }
        }
      }
      ctx.fillStyle='rgba(210,255,220,0.85)';ctx.font='700 19px Georgia,serif';ctx.textAlign='center';ctx.fillText('🌿 stealth grass',g.x+g.w/2,GROUND_Y-148);}
    for(const tr of this.cfg.traps){if(tr.x+tr.w<visL||tr.x>visR)continue;
      // earth mound + pooled blood at the base
      ctx.fillStyle='#33241a';ctx.beginPath();ctx.ellipse(tr.x+tr.w/2,GROUND_Y+4,tr.w*0.58,17,0,0,7);ctx.fill();
      ctx.fillStyle='rgba(110,12,16,0.75)';ctx.beginPath();ctx.ellipse(tr.x+tr.w*0.42,GROUND_Y+6,tr.w*0.3,8,0,0,7);ctx.fill();
      ctx.fillStyle='rgba(150,20,24,0.55)';ctx.beginPath();ctx.ellipse(tr.x+tr.w*0.66,GROUND_Y+10,tr.w*0.2,6,0,0,7);ctx.fill();
      // sharpened bamboo stakes: culm shading, split tips, bloodied points
      let si=0;
      for(let x=tr.x+14;x<tr.x+tr.w-6;x+=23,si++){
        const hsh=Math.abs(Math.sin(x*3.7)*43758.5)%1;
        const h=52+hsh*34, tilt=(hsh-0.5)*17, wdt=13+hsh*5;
        const tipX=x+tilt, tipY=GROUND_Y-h;
        const grad=ctx.createLinearGradient(x-wdt/2,0,x+wdt/2,0);
        grad.addColorStop(0,'#7d9a5e');grad.addColorStop(0.38,'#c4d69a');grad.addColorStop(0.62,'#93b06e');grad.addColorStop(1,'#5c7a44');
        ctx.fillStyle=grad;
        ctx.beginPath();ctx.moveTo(x-wdt/2,GROUND_Y+4);
        ctx.quadraticCurveTo(x-wdt*0.34,GROUND_Y-h*0.55,tipX,tipY);
        ctx.quadraticCurveTo(x+wdt*0.34,GROUND_Y-h*0.55,x+wdt/2,GROUND_Y+4);ctx.closePath();ctx.fill();
        // split/grain lines + node ring near base
        ctx.strokeStyle='rgba(70,95,50,0.65)';ctx.lineWidth=1.6;
        ctx.beginPath();ctx.moveTo(x-2,GROUND_Y);ctx.quadraticCurveTo(x+tilt*0.4,GROUND_Y-h*0.5,tipX,tipY+7);ctx.stroke();
        ctx.fillStyle='rgba(60,85,42,0.85)';ctx.fillRect(x-wdt/2,GROUND_Y-16-hsh*10,wdt,4);
        // reddish blood: soaked tip, drip streaks, spatter
        const blood=ctx.createLinearGradient(0,tipY,0,tipY+h*0.52);
        blood.addColorStop(0,'rgba(165,18,22,0.96)');blood.addColorStop(0.55,'rgba(130,14,18,0.75)');blood.addColorStop(1,'rgba(110,12,16,0)');
        ctx.fillStyle=blood;
        ctx.beginPath();ctx.moveTo(tipX,tipY);
        ctx.quadraticCurveTo(x-wdt*0.3,GROUND_Y-h*0.62,x-wdt*0.26,GROUND_Y-h*0.44);
        ctx.lineTo(x+wdt*0.24,GROUND_Y-h*0.5);
        ctx.quadraticCurveTo(x+wdt*0.3,GROUND_Y-h*0.66,tipX,tipY);ctx.closePath();ctx.fill();
        ctx.strokeStyle='rgba(140,16,20,0.85)';ctx.lineWidth=2.6;ctx.lineCap='round';
        ctx.beginPath();ctx.moveTo(tipX-2,tipY+12);ctx.lineTo(x-3,GROUND_Y-h*(0.3+hsh*0.24));ctx.stroke();
        if(si%2===0){ctx.beginPath();ctx.moveTo(tipX+3,tipY+16);ctx.lineTo(x+4,GROUND_Y-h*0.36);ctx.stroke();}
        ctx.fillStyle='rgba(150,20,24,0.8)';
        ctx.beginPath();ctx.arc(x-wdt*0.7,GROUND_Y-3,3.2,0,7);ctx.arc(x+wdt*0.8,GROUND_Y-8-hsh*14,2.4,0,7);ctx.fill();
      }
      // warning sign stake
      ctx.fillStyle='#6e5236';ctx.fillRect(tr.x+tr.w/2-3,GROUND_Y-96,6,42);
      ctx.fillStyle='#8a6c42';ctx.beginPath();ctx.roundRect(tr.x+tr.w/2-34,GROUND_Y-124,68,32,4);ctx.fill();
      ctx.strokeStyle='#57451f';ctx.lineWidth=2;ctx.stroke();
      ctx.fillStyle='#7e1420';ctx.font='900 19px Georgia,serif';ctx.textAlign='center';ctx.fillText('⚠ 危',tr.x+tr.w/2,GROUND_Y-101);}
    const cx=this.cfg.campX; if(cx&&cx>visL&&cx<visR){ // bandit camp: tents, fire, crates, ledger table
      this._drawTent(cx-205,1,['#6e5a3c','#8a7350','#54432c']); this._drawTent(cx+175,-1,['#5c5240','#77694e','#463d2e']);
      const fl=1+Math.sin(t*11)*0.16;ctx.fillStyle='rgba(255,150,50,0.9)';ctx.beginPath();ctx.ellipse(cx,GROUND_Y-26,20*fl,34*fl,0,0,7);ctx.fill();ctx.fillStyle='#ffd76a';ctx.beginPath();ctx.ellipse(cx,GROUND_Y-18,10,18*fl,0,0,7);ctx.fill();
      ctx.fillStyle='#6e5236';ctx.fillRect(cx+64,GROUND_Y-52,86,12);ctx.fillRect(cx+72,GROUND_Y-40,10,40);ctx.fillRect(cx+132,GROUND_Y-40,10,40);
      ctx.fillStyle='#f0e2c4';ctx.fillRect(cx+82,GROUND_Y-66,48,16);ctx.fillStyle='#8e2f2f';ctx.beginPath();ctx.arc(cx+118,GROUND_Y-58,6,0,7);ctx.fill();
      ctx.fillStyle='rgba(255,240,210,0.92)';ctx.font='700 20px Georgia,serif';ctx.textAlign='center';ctx.fillText('🏕 Bandit Camp',cx,GROUND_Y-196);}
  }
  _drawSkyLayer(img, cam, viewW) {
    // One moon, no tiling/mirror: pan a crop across the painting instead.
    const ctx = this.ctx;
    const scale = Math.max(viewW / img.width, VIEW_H / img.height) * 1.18;
    const drawW = img.width * scale, drawH = img.height * scale;
    const maxPan = Math.max(0, drawW - viewW);
    const x = -clamp(cam * 0.035, 0, maxPan);
    ctx.drawImage(img, x, VIEW_H - drawH, drawW, drawH);
  }

  _featheredTile(img, opts = {}) {
    const cacheKey = `_feathered_${opts.topFeather ?? 0.14}_${opts.sideFeather ?? 0.16}`;
    if (img[cacheKey]) return img[cacheKey];
    const c = document.createElement('canvas');
    c.width = img.width; c.height = img.height;
    const g = c.getContext('2d');
    g.drawImage(img, 0, 0);
    g.globalCompositeOperation = 'destination-in';
    const hg = g.createLinearGradient(0, 0, c.width, 0);
    const sf = opts.sideFeather ?? 0.16;
    hg.addColorStop(0, 'rgba(0,0,0,0)'); hg.addColorStop(sf, 'rgba(0,0,0,1)');
    hg.addColorStop(1 - sf, 'rgba(0,0,0,1)'); hg.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = hg; g.fillRect(0, 0, c.width, c.height);
    const vg = g.createLinearGradient(0, 0, 0, c.height);
    const tf = opts.topFeather ?? 0.14;
    vg.addColorStop(0, tf > 0 ? 'rgba(0,0,0,0)' : 'rgba(0,0,0,1)'); vg.addColorStop(Math.max(tf, 0.001), 'rgba(0,0,0,1)');
    vg.addColorStop(0.88, 'rgba(0,0,0,1)'); vg.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = vg; g.fillRect(0, 0, c.width, c.height);
    img[cacheKey] = c;
    return c;
  }

  _tileLayer(img, offset, bottomY, drawH, opts = {}) {
    // Feather-edged overlapping repeats: no mirror kaleidoscope, no hard
    // vertical/horizontal seam, canopy tops dissolve into the sky.
    const ctx = this.ctx;
    const viewW = this._viewW();
    const tile = this._featheredTile(img, opts);
    const drawW = drawH * (img.width / img.height);
    const step = drawW * (1 - (opts.sideFeather ?? 0.16)); // overlap = feather width
    const startTile = Math.floor(offset / step);
    const endTile = Math.floor((offset + viewW) / step);
    for (let t = startTile; t <= endTile; t++) {
      const x = t * step - offset;
      ctx.drawImage(tile, x, bottomY - drawH, drawW, drawH);
    }
  }

  _drawPlatform(p) {
    const ctx = this.ctx;
    ctx.save(); ctx.translate(0, 22); // ridge top = standing surface p.y
    const cx = p.x + p.w / 2;
    // v35: gray shadow/trapezoid under floating platform removed entirely
    // painterly tiled rooftop: curved eaves, ridge and tile rows
    ctx.fillStyle = this._grad(`platRoof:${p.y}`, (c) => {
      const g = c.createLinearGradient(0, p.y - 30, 0, p.y + 28);
      g.addColorStop(0, '#6d4a4d'); g.addColorStop(0.45, '#4c343c'); g.addColorStop(1, '#2e222b');
      return g;
    });
    ctx.beginPath();
    ctx.moveTo(p.x - 18, p.y + 8);
    ctx.quadraticCurveTo(p.x + 8, p.y - 18, p.x + 54, p.y - 24);
    ctx.lineTo(p.x + p.w - 54, p.y - 24);
    ctx.quadraticCurveTo(p.x + p.w - 8, p.y - 18, p.x + p.w + 18, p.y + 8);
    ctx.quadraticCurveTo(cx, p.y + 25, p.x - 18, p.y + 8);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,205,170,0.28)'; ctx.lineWidth = 3;
    for (let row = 0; row < 3; row++) {
      const y = p.y - 13 + row * 11;
      ctx.beginPath(); ctx.moveTo(p.x + 4, y); ctx.quadraticCurveTo(cx, y + 10, p.x + p.w - 4, y); ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(12,7,10,0.38)'; ctx.lineWidth = 2.5;
    for (let x = p.x + 26; x < p.x + p.w - 8; x += 34) {
      ctx.beginPath(); ctx.moveTo(x, p.y - 22); ctx.quadraticCurveTo(x + 5, p.y, x, p.y + 17); ctx.stroke();
    }
    // ridge beam + warm wooden fascia the player actually stands on
    ctx.fillStyle = '#7a4b38';
    ctx.beginPath(); ctx.roundRect(p.x + 42, p.y - 32, p.w - 84, 13, 6); ctx.fill();
    ctx.fillStyle = '#8a5f3d'; ctx.fillRect(p.x - 8, p.y + 13, p.w + 16, 13);
    ctx.fillStyle = '#5d3d27'; ctx.fillRect(p.x - 8, p.y + 23, p.w + 16, 5);
    ctx.fillStyle = 'rgba(255,183,197,0.65)';
    for (let x = p.x + 28; x < p.x + p.w; x += 68) { ctx.beginPath(); ctx.ellipse(x, p.y - 25, 14, 4, -0.15, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
  }

  // Ancient Japanese house under an archer: the archer stands on the main
  // roof ridge (platform surface), Ren climbs via the annex step-roof.
  // Tiled curved roof, plaster + timber walls, glowing shoji, noren curtain,
  // hanging lantern, stone foundation — dusk-tinted to blend with parallax.
  _drawArcherHouse(p) {
    const ctx = this.ctx;
    const v2 = p.house === 2;
    const bx = p.x - 26; const bw = p.w + 52; const cx = p.x + p.w / 2;
    const wallTop = p.y + 62; const ground = GROUND_Y;
    const timber = '#4a3220'; const timberDark = '#35220f';
    ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';

    // ground shadow + warm light pool from the windows/lantern
    ctx.fillStyle = 'rgba(8,4,10,0.34)';
    ctx.beginPath(); ctx.ellipse(cx, ground + 14, bw * 0.62, 17, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = this._grad(`housePool:${p.x}`, (c) => {
      const g = c.createRadialGradient(cx, ground - 40, 20, cx, ground - 40, bw * 0.72);
      g.addColorStop(0, 'rgba(255,190,100,0.20)'); g.addColorStop(1, 'rgba(255,190,100,0)');
      return g;
     }); ctx.beginPath(); ctx.ellipse(cx, ground - 40, bw * 0.72, 150, 0, 0, Math.PI * 2); ctx.fill();

    // ---- annex (lower attached wing Ren climbs first) ----
    const a = p.annex;
    if (a) {
      const ax = a.x - 8; const aw = a.w + 30;
      ctx.fillStyle = this._grad(`annexWall:${a.y}`, (c) => {
        const g = c.createLinearGradient(0, a.y, 0, ground);
        g.addColorStop(0, '#d9c8a6'); g.addColorStop(1, '#b39b72');
        return g;
      }); ctx.fillRect(ax + 12, a.y + 30, aw - 24, ground - a.y - 30);
      ctx.fillStyle = timber;
      for (const px of [ax + 12, ax + aw / 2 - 6, ax + aw - 24]) ctx.fillRect(px, a.y + 30, 12, ground - a.y - 30);
      ctx.fillRect(ax + 12, a.y + 96, aw - 24, 10);
      // small glowing shoji on the annex
      this._shoji(ax + 34, a.y + 52, 58, 62);
      // lean-to tiled roof, top surface = annex platform y
      ctx.fillStyle = this._grad(`annexRoof:${a.y}`, (c) => {
        const g = c.createLinearGradient(0, a.y - 8, 0, a.y + 46);
        g.addColorStop(0, '#55606e'); g.addColorStop(1, '#30363f');
        return g;
      });
      ctx.beginPath();
      ctx.moveTo(ax - 14, a.y + 30);
      ctx.quadraticCurveTo(ax + 4, a.y + 2, ax + 34, a.y - 2);
      ctx.lineTo(ax + aw - 20, a.y - 2);
      ctx.quadraticCurveTo(ax + aw + 8, a.y + 4, ax + aw + 16, a.y + 26);
      ctx.quadraticCurveTo(cx - 60, a.y + 44, ax - 14, a.y + 30);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(200,215,235,0.25)'; ctx.lineWidth = 2.5;
      for (let i = 0; i < 3; i++) {
        const yy = a.y + 8 + i * 10;
        ctx.beginPath(); ctx.moveTo(ax + 2, yy); ctx.quadraticCurveTo(ax + aw / 2, yy + 9, ax + aw, yy); ctx.stroke();
      }
      ctx.fillStyle = '#6b4a30'; ctx.beginPath(); ctx.roundRect(ax + 18, a.y - 11, aw - 36, 12, 5); ctx.fill();
    }

    // ---- main walls: warm plaster, two storeys ----
    ctx.fillStyle = this._grad(`houseWall:${p.x}`, (c) => {
      const g = c.createLinearGradient(0, wallTop, 0, ground);
      g.addColorStop(0, v2 ? '#e6d3b8' : '#ecdfc6');
      g.addColorStop(0.55, '#d8c29c'); g.addColorStop(1, '#b09468');
      return g;
    }); ctx.fillRect(bx, wallTop, bw, ground - wallTop);
    // plaster panel shading between timbers
    ctx.fillStyle = 'rgba(120,84,44,0.10)';
    for (let x = bx + 44; x < bx + bw - 30; x += 88) ctx.fillRect(x, wallTop + 8, 40, ground - wallTop - 46);
    // timber frame: pillars + beams
    ctx.fillStyle = timber;
    for (let x = bx; x <= bx + bw - 10; x += 88) ctx.fillRect(x, wallTop, 13, ground - wallTop);
    ctx.fillRect(bx + bw - 13, wallTop, 13, ground - wallTop);
    ctx.fillRect(bx - 4, wallTop, bw + 8, 14);                    // eave beam
    ctx.fillRect(bx - 4, wallTop + 118, bw + 8, 12);              // storey beam
    ctx.fillStyle = timberDark;
    ctx.fillRect(bx - 4, ground - 34, bw + 8, 10);                // sill beam
    // upper shoji windows, glowing
    const winW = 92; const winY = wallTop + 26;
    for (const wx of [bx + 30, cx - winW / 2, bx + bw - 30 - winW]) this._shoji(wx, winY, winW, 78);
    // lower floor: door with noren curtain + window + sign board
    const doorX = bx + 42; const doorY = wallTop + 142; const doorW = 96; const doorH = ground - doorY - 30;
    ctx.fillStyle = '#2e1d10'; ctx.fillRect(doorX, doorY, doorW, doorH);
    ctx.fillStyle = 'rgba(255,196,110,0.30)'; ctx.fillRect(doorX + doorW / 2 - 2, doorY, 4, doorH);
    const noren = v2 ? '#7e2434' : '#2c3e63';
    for (let i = 0; i < 3; i++) { // split curtain panels, gently uneven hem
      const nx = doorX - 4 + i * ((doorW + 8) / 3);
      ctx.fillStyle = noren;
      ctx.beginPath();
      ctx.moveTo(nx, doorY - 6); ctx.lineTo(nx + (doorW + 8) / 3 - 3, doorY - 6);
      ctx.lineTo(nx + (doorW + 8) / 3 - 3, doorY + 58 + (i % 2) * 7);
      ctx.quadraticCurveTo(nx + (doorW + 8) / 6, doorY + 50 + (i % 2) * 7, nx, doorY + 58 + (i % 2) * 7);
      ctx.closePath(); ctx.fill();
    }
    ctx.strokeStyle = 'rgba(245,238,220,0.92)'; ctx.lineWidth = 3.4; // crest ring
    ctx.beginPath(); ctx.arc(doorX + doorW / 2, doorY + 24, 15, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = 'rgba(245,238,220,0.92)';
    ctx.beginPath(); ctx.arc(doorX + doorW / 2, doorY + 24, 4.5, 0, Math.PI * 2); ctx.fill();
    this._shoji(bx + bw - 152, doorY + 6, 112, 92);
    // vertical wooden sign board with kanji
    const signX = doorX + doorW + 22;
    ctx.fillStyle = '#5d3d22'; ctx.beginPath(); ctx.roundRect(signX, doorY - 4, 40, 104, 5); ctx.fill();
    ctx.strokeStyle = '#2e1d10'; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = '#f3e3bc'; ctx.font = '700 34px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText(v2 ? '茶' : '宿', signX + 20, doorY + 42);
    ctx.font = '700 22px Georgia, serif';
    ctx.fillText(v2 ? '屋' : '場', signX + 20, doorY + 78);
    // hanging paper lantern under the eave
    const lx = bx + bw - 44; const ly = wallTop + 34;
    ctx.fillStyle = this._grad(`lampGlow:${lx},${ly}`, (c) => {
      const g = c.createRadialGradient(lx, ly + 22, 4, lx, ly + 22, 86);
      g.addColorStop(0, 'rgba(255,205,110,0.55)'); g.addColorStop(1, 'rgba(255,205,110,0)');
      return g;
     }); ctx.beginPath(); ctx.ellipse(lx, ly + 22, 86, 86, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = timberDark; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(lx, wallTop + 8); ctx.lineTo(lx, ly); ctx.stroke();
    ctx.fillStyle = this._grad(`lamp:${lx}`, (c) => {
      const g = c.createLinearGradient(lx - 17, 0, lx + 17, 0);
      g.addColorStop(0, '#e8a75c'); g.addColorStop(0.5, '#ffe3ae'); g.addColorStop(1, '#e8a75c');
      return g;
    });
    ctx.beginPath(); ctx.ellipse(lx, ly + 24, 18, 25, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(140,80,30,0.55)'; ctx.lineWidth = 2;
    for (const off of [-11, 0, 11]) { ctx.beginPath(); ctx.ellipse(lx, ly + 24, Math.abs(off) + 3, 25, 0, 0, Math.PI * 2); ctx.stroke(); }
    ctx.fillStyle = '#3a2413'; ctx.fillRect(lx - 9, ly - 3, 18, 6); ctx.fillRect(lx - 9, ly + 46, 18, 6);
    // stone foundation + veranda deck + step stones
    ctx.fillStyle = '#6d675f'; ctx.fillRect(bx - 8, ground - 26, bw + 16, 26);
    ctx.strokeStyle = 'rgba(30,26,24,0.55)'; ctx.lineWidth = 2.4;
    for (let x = bx + 26; x < bx + bw; x += 54) { ctx.beginPath(); ctx.moveTo(x, ground - 26); ctx.lineTo(x - 8, ground); ctx.stroke(); }
    ctx.fillStyle = '#7a5636'; ctx.fillRect(bx - 20, ground - 8, bw + 40, 9);
    ctx.fillStyle = 'rgba(40,24,12,0.5)';
    for (let x = bx - 8; x < bx + bw + 16; x += 34) ctx.fillRect(x, ground - 8, 3, 9);
    ctx.fillStyle = '#8a8378';
    for (const [sx2, sw] of [[doorX + 8, 76], [doorX + 22, 52]]) {
      ctx.beginPath(); ctx.ellipse(sx2 + sw / 2, ground + 8, sw / 2, 8, 0, 0, Math.PI * 2); ctx.fill();
    }

    // ---- main roof: curved kawara tiles, upturned eaves, ridge the
    // archer stands on (ridge top = platform surface p.y) ----
    const eaveY = p.y + 74; const exL = p.x - 82; const exR = p.x + p.w + 82;
    ctx.fillStyle = this._grad(`houseRoof:${p.y}`, (c) => {
      const g = c.createLinearGradient(0, p.y - 14, 0, eaveY);
      g.addColorStop(0, '#5d6878'); g.addColorStop(0.5, '#434c5a'); g.addColorStop(1, '#2b313c');
      return g;
    });
    ctx.beginPath();
    ctx.moveTo(p.x - 14, p.y - 4);
    ctx.lineTo(p.x + p.w + 14, p.y - 4);
    ctx.quadraticCurveTo(p.x + p.w + 58, p.y + 30, exR, eaveY - 16);      // right slope
    ctx.quadraticCurveTo(exR + 10, eaveY - 2, exR - 16, eaveY + 2);       // upturned tip
    ctx.quadraticCurveTo(cx, eaveY + 22, exL + 16, eaveY + 2);            // eave underside
    ctx.quadraticCurveTo(exL - 10, eaveY - 2, exL, eaveY - 16);
    ctx.quadraticCurveTo(p.x - 58, p.y + 30, p.x - 14, p.y - 4);          // left slope
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(14,16,22,0.65)'; ctx.lineWidth = 3; ctx.stroke();
    // tile rows following the curve + vertical ribs
    ctx.strokeStyle = 'rgba(205,220,240,0.20)'; ctx.lineWidth = 3;
    for (let i = 1; i <= 4; i++) {
      const t = i / 5; const yy = p.y + (eaveY - p.y) * t;
      const inset = 14 + 62 * t;
      ctx.beginPath();
      ctx.moveTo(p.x - inset, yy - 8 * t);
      ctx.quadraticCurveTo(cx, yy + 13, p.x + p.w + inset, yy - 8 * t);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(12,14,20,0.34)'; ctx.lineWidth = 2.6;
    for (let x = p.x - 40; x <= p.x + p.w + 40; x += 36) {
      const spread = (x - cx) * 0.16;
      ctx.beginPath(); ctx.moveTo(x, p.y + 2);
      ctx.quadraticCurveTo(x + spread * 0.5, p.y + 38, x + spread, eaveY - 4); ctx.stroke();
    }
    // sakura petals settled on the roof
    ctx.fillStyle = 'rgba(255,183,197,0.55)';
    for (let x = p.x + 36; x < p.x + p.w; x += 74) {
      ctx.beginPath(); ctx.ellipse(x, p.y + 16 + ((x * 7) % 23), 15, 4.5, -0.12, 0, Math.PI * 2); ctx.fill();
    }
    // ridge beam + end ornaments (onigawara)
    ctx.fillStyle = this._grad(`houseRidge:${p.y}`, (c) => {
      const g = c.createLinearGradient(0, p.y - 16, 0, p.y + 4);
      g.addColorStop(0, '#7c8798'); g.addColorStop(1, '#454e5c');
      return g;
    });
    ctx.beginPath(); ctx.roundRect(p.x - 22, p.y - 15, p.w + 44, 16, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(14,16,22,0.6)'; ctx.lineWidth = 2.6; ctx.stroke();
    ctx.fillStyle = 'rgba(215,228,245,0.35)';
    for (let x = p.x + 8; x < p.x + p.w; x += 44) { ctx.beginPath(); ctx.arc(x, p.y - 15, 9, Math.PI, 0); ctx.fill(); }
    for (const ox of [p.x - 26, p.x + p.w + 26]) {
      ctx.fillStyle = '#525d6e';
      ctx.beginPath();
      ctx.moveTo(ox - 13, p.y + 2); ctx.quadraticCurveTo(ox - 15, p.y - 34, ox, p.y - 42);
      ctx.quadraticCurveTo(ox + 15, p.y - 34, ox + 13, p.y + 2); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(14,16,22,0.6)'; ctx.stroke();
      ctx.fillStyle = 'rgba(255,214,150,0.85)';
      ctx.beginPath(); ctx.arc(ox, p.y - 24, 5, 0, Math.PI * 2); ctx.fill();
    }
    // warm dusk rim along the ridge + atmospheric tint to sit in the village
    ctx.strokeStyle = 'rgba(255,196,140,0.5)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(p.x - 20, p.y - 15); ctx.lineTo(p.x + p.w + 20, p.y - 15); ctx.stroke();
    // v32: no atmospheric tint/veil rectangles — they showed as gray boxes.
    ctx.restore();
  }

  // Glowing shoji window: warm paper, dark lattice, wooden frame.
  _shoji(x, y, w, h) {
    const ctx = this.ctx;
    ctx.fillStyle = this._grad(`shojiGlow:${x},${y},${w},${h}`, (c) => {
      const g = c.createRadialGradient(x + w / 2, y + h / 2, 6, x + w / 2, y + h / 2, w * 0.95);
      g.addColorStop(0, 'rgba(255,205,120,0.40)'); g.addColorStop(1, 'rgba(255,205,120,0)');
      return g;
     }); ctx.beginPath(); ctx.ellipse(x + w / 2, y + h / 2, w * 0.95, h * 0.95, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = this._grad(`shojiPaper:${y},${h}`, (c) => {
      const g = c.createLinearGradient(0, y, 0, y + h);
      g.addColorStop(0, '#ffe9bb'); g.addColorStop(0.6, '#ffd98f'); g.addColorStop(1, '#f2b96e');
      return g;
    }); ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = 'rgba(90,58,28,0.75)'; ctx.lineWidth = 2.6;
    for (let gx = x + w / 4; gx < x + w; gx += w / 4) { ctx.beginPath(); ctx.moveTo(gx, y); ctx.lineTo(gx, y + h); ctx.stroke(); }
    for (let gy = y + h / 3; gy < y + h; gy += h / 3) { ctx.beginPath(); ctx.moveTo(x, gy); ctx.lineTo(x + w, gy); ctx.stroke(); }
    ctx.strokeStyle = '#4a3220'; ctx.lineWidth = 6; ctx.strokeRect(x, y, w, h);
  }

  _drawShuriken(sh) {
    const ctx = this.ctx;
    if (sh.trail?.length) {
      sh.trail.forEach((tp, i) => {
        ctx.save(); ctx.globalAlpha = (i + 1) / sh.trail.length * 0.34;
        ctx.fillStyle = '#bfe3ff'; ctx.beginPath(); ctx.arc(tp.x, tp.y, 4 + i * 1.15, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      });
    }
    ctx.save(); ctx.translate(sh.x, sh.y);
    // motion trail
    ctx.strokeStyle = 'rgba(210,230,255,0.55)'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    const tx = -Math.sign(sh.vx);
    for (const off of [-11, 0, 11]) {
      ctx.beginPath(); ctx.moveTo(tx * 22, off); ctx.lineTo(tx * 86, off * 1.8); ctx.stroke();
    }
    ctx.rotate(sh.rot);
    ctx.fillStyle = this._grad('shurikenSteel', (c) => {
      const g = c.createLinearGradient(-30, -30, 30, 30);
      g.addColorStop(0, '#f2f7fc'); g.addColorStop(0.5, '#9fb4c8'); g.addColorStop(1, '#5d7186');
      return g;
    }); ctx.strokeStyle = 'rgba(20,28,38,0.8)'; ctx.lineWidth = 2;
    ctx.beginPath(); // four-point ninja star
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const aL = a - 0.42; const aR = a + 0.42;
      ctx.lineTo(Math.cos(aL) * 12, Math.sin(aL) * 12);
      ctx.lineTo(Math.cos(a) * 32, Math.sin(a) * 32);
      ctx.lineTo(Math.cos(aR) * 12, Math.sin(aR) * 12);
    }
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#26313e'; ctx.beginPath(); ctx.arc(0, 0, 7, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }


  // Realistic sakura petal: notched tip, pink gradient, centre vein,
  // soft edge. Cached gradient; caller sets translate/rotate/scale.
  _petalShape(size, alpha = 1) {
    const ctx = this.ctx;
    if (!this._petalGrad) {
      const g = ctx.createLinearGradient(0, size, 0, -size);
      g.addColorStop(0, '#e87a9a'); g.addColorStop(0.45, '#ffb7c9');
      g.addColorStop(0.82, '#ffd9e2'); g.addColorStop(1, '#fff2f5');
      this._petalGrad = g;
    }
    ctx.save(); ctx.globalAlpha = alpha; ctx.fillStyle = this._petalGrad;
    ctx.beginPath();
    ctx.moveTo(0, size * 0.9);
    ctx.bezierCurveTo(-size * 0.95, size * 0.35, -size * 0.8, -size * 0.55, -size * 0.34, -size * 0.92);
    ctx.quadraticCurveTo(-size * 0.12, -size * 0.62, 0, -size * 0.98); // notch
    ctx.quadraticCurveTo(size * 0.12, -size * 0.62, size * 0.34, -size * 0.92);
    ctx.bezierCurveTo(size * 0.8, -size * 0.55, size * 0.95, size * 0.35, 0, size * 0.9);
    ctx.fill();
    ctx.strokeStyle = 'rgba(190,90,115,0.4)'; ctx.lineWidth = 1; ctx.stroke();
    ctx.strokeStyle = 'rgba(215,110,140,0.55)';
    ctx.beginPath(); ctx.moveTo(0, size * 0.8); ctx.quadraticCurveTo(size * 0.06, 0, 0, -size * 0.8); ctx.stroke();
    ctx.restore();
  }

  // Realistic stone well at spawn / checkpoint respawn points:
  // coursed stone ring, dark water, timber posts, tiled roof,
  // windlass + rope + wooden bucket, moss and wet sheen.
  _drawWell(x, active) {
    const ctx = this.ctx; const g = GROUND_Y; const t = performance.now() / 1000;
    ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.fillStyle = 'rgba(5,3,8,0.38)';
    ctx.beginPath(); ctx.ellipse(x, g + 10, 92, 14, 0, 0, 7); ctx.fill();
    if (active) { // gentle respawn glow
      ctx.fillStyle = this._grad(`wellGlow:${x}`, (c) => {
        const gr = c.createRadialGradient(x, g - 70, 4, x, g - 70, 130);
        gr.addColorStop(0, 'rgba(150,220,255,0.34)'); gr.addColorStop(1, 'rgba(150,220,255,0)');
        return gr;
      }); ctx.beginPath(); ctx.arc(x, g - 70, 130, 0, Math.PI * 2); ctx.fill();
    }
    // stone base platform
    ctx.fillStyle = '#4c4a52'; ctx.beginPath(); ctx.roundRect(x - 78, g - 12, 156, 14, 5); ctx.fill();
    ctx.fillStyle = 'rgba(230,235,240,0.22)'; ctx.fillRect(x - 78, g - 12, 156, 3);
    // coursed stone ring (3 rows of offset blocks, shaded)
    for (let row = 0; row < 3; row++) {
      const ry = g - 12 - (row + 1) * 21, off = row % 2 ? 17 : 0;
      for (let bx = -66 + off; bx < 60; bx += 34) {
        const hsh = Math.abs(Math.sin((x + bx) * 0.37 + row * 2.1)) % 1;
        const grad = ctx.createLinearGradient(x + bx, ry, x + bx, ry + 21);
        grad.addColorStop(0, hsh > 0.5 ? '#7d7a84' : '#6d6a74');
        grad.addColorStop(1, '#3f3d46');
        ctx.fillStyle = grad;
        ctx.beginPath(); ctx.roundRect(x + bx, ry, 32, 20, 5); ctx.fill();
        ctx.strokeStyle = 'rgba(15,13,20,0.55)'; ctx.lineWidth = 1.6; ctx.stroke();
        if (hsh > 0.72) { ctx.fillStyle = 'rgba(90,140,80,0.5)'; ctx.beginPath(); ctx.ellipse(x + bx + 9, ry + 16, 8, 3.4, 0.2, 0, 7); ctx.fill(); } // moss
      }
    }
    // rim + dark water with moon glint
    ctx.fillStyle = '#8a8792'; ctx.beginPath(); ctx.ellipse(x, g - 76, 70, 17, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#0a1622'; ctx.beginPath(); ctx.ellipse(x, g - 77, 58, 13, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = `rgba(190,225,255,${0.35 + Math.sin(t * 2.2 + x) * 0.14})`; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.ellipse(x - 8, g - 78, 30, 6, 0, Math.PI * 1.08, Math.PI * 1.72); ctx.stroke();
    // timber posts + crossbeam + windlass
    for (const px of [-62, 62]) {
      const grad = ctx.createLinearGradient(x + px - 8, 0, x + px + 8, 0);
      grad.addColorStop(0, '#4a3421'); grad.addColorStop(0.45, '#7a5a38'); grad.addColorStop(1, '#3c2a1a');
      ctx.fillStyle = grad; ctx.fillRect(x + px - 8, g - 196, 16, 128);
      ctx.strokeStyle = 'rgba(30,20,12,0.6)'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(x + px - 3, g - 192); ctx.lineTo(x + px - 3, g - 74); ctx.stroke();
    }
    ctx.fillStyle = '#5d422a'; ctx.beginPath(); ctx.roundRect(x - 76, g - 206, 152, 15, 5); ctx.fill();
    // windlass drum with rope wraps + crank handle
    ctx.fillStyle = '#8a6a42'; ctx.beginPath(); ctx.roundRect(x - 44, g - 182, 88, 17, 8); ctx.fill();
    ctx.strokeStyle = '#c9b083'; ctx.lineWidth = 3;
    for (let rx = -34; rx <= 34; rx += 9) { ctx.beginPath(); ctx.moveTo(x + rx, g - 181); ctx.lineTo(x + rx, g - 166); ctx.stroke(); }
    ctx.strokeStyle = '#4a3421'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(x + 48, g - 174); ctx.lineTo(x + 66, g - 160); ctx.lineTo(x + 66, g - 142); ctx.stroke();
    // rope down to bucket (gentle sway)
    const sway = Math.sin(t * 1.3 + x * 0.01) * 5;
    ctx.strokeStyle = '#d8c49a'; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.moveTo(x, g - 166); ctx.quadraticCurveTo(x + sway * 0.5, g - 128, x + sway, g - 104); ctx.stroke();
    // wooden bucket: staves, iron bands, water top
    ctx.save(); ctx.translate(x + sway, g - 104); ctx.rotate(sway * 0.006);
    const bg2 = ctx.createLinearGradient(-21, 0, 21, 0);
    bg2.addColorStop(0, '#5d422a'); bg2.addColorStop(0.45, '#96754c'); bg2.addColorStop(1, '#4c3620');
    ctx.fillStyle = bg2;
    ctx.beginPath(); ctx.moveTo(-21, 0); ctx.lineTo(21, 0); ctx.lineTo(16, 34); ctx.lineTo(-16, 34); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(35,24,14,0.65)'; ctx.lineWidth = 1.6;
    for (const sx of [-12, -4, 4, 12]) { ctx.beginPath(); ctx.moveTo(sx, 1); ctx.lineTo(sx * 0.78, 33); ctx.stroke(); }
    ctx.fillStyle = '#2e3138'; ctx.fillRect(-20, 7, 40, 5); ctx.fillRect(-17.5, 25, 35, 5);
    ctx.fillStyle = '#16344a'; ctx.beginPath(); ctx.ellipse(0, 1, 20, 5, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = '#3a3f47'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 0, 19, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke(); // handle
    ctx.restore();
    // curved tiled roof
    ctx.fillStyle = this._grad('wellRoof', (c) => {
      const gr = c.createLinearGradient(0, g - 252, 0, g - 198);
      gr.addColorStop(0, '#5a4a56'); gr.addColorStop(0.55, '#3d3242'); gr.addColorStop(1, '#28202e');
      return gr;
    });
    ctx.beginPath();
    ctx.moveTo(x - 102, g - 198);
    ctx.quadraticCurveTo(x - 58, g - 238, x - 34, g - 244);
    ctx.lineTo(x + 34, g - 244);
    ctx.quadraticCurveTo(x + 58, g - 238, x + 102, g - 198);
    ctx.quadraticCurveTo(x, g - 184, x - 102, g - 198);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(220,225,240,0.3)'; ctx.lineWidth = 2.4;
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(x - 84 + i * 12, g - 206 - i * 11); ctx.quadraticCurveTo(x, g - 194 - i * 11, x + 84 - i * 12, g - 206 - i * 11); ctx.stroke(); }
    ctx.strokeStyle = 'rgba(10,8,16,0.4)'; ctx.lineWidth = 2.2;
    for (let tx = -72; tx <= 72; tx += 24) { ctx.beginPath(); ctx.moveTo(x + tx, g - 236 + Math.abs(tx) * 0.32); ctx.quadraticCurveTo(x + tx * 1.08, g - 214, x + tx * 1.16, g - 196); ctx.stroke(); }
    ctx.fillStyle = '#6e4f36'; ctx.beginPath(); ctx.roundRect(x - 40, g - 254, 80, 13, 6); ctx.fill();
    ctx.fillStyle = '#d9a441';
    for (const off of [-44, 44]) { ctx.beginPath(); ctx.arc(x + off, g - 247, 6, 0, 7); ctx.fill(); }
    ctx.restore();
  }

  // Realistic bandit tent: canvas panels with seams/patches, ridge
  // pole, guy ropes + pegs, dark doorway flap, hanging lantern.
  _drawTent(cx, flip, tone) {
    const ctx = this.ctx; const g = GROUND_Y; const t = performance.now() / 1000;
    ctx.save(); ctx.translate(cx, g); ctx.scale(flip, 1);
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.beginPath(); ctx.ellipse(0, 8, 128, 14, 0, 0, 7); ctx.fill();
    // guy ropes + pegs
    ctx.strokeStyle = 'rgba(216,196,154,0.75)'; ctx.lineWidth = 2.6;
    for (const [gx, gy] of [[-118, -64], [118, -64], [-96, -118], [96, -118]]) {
      ctx.beginPath(); ctx.moveTo(gx * 0.62, gy); ctx.lineTo(gx, 2); ctx.stroke();
      ctx.fillStyle = '#6e5236'; ctx.fillRect(gx - 3, -8, 6, 12);
    }
    // canvas body: two shaded slopes with panel seams
    const grad = ctx.createLinearGradient(-118, -160, 118, 0);
    grad.addColorStop(0, tone[0]); grad.addColorStop(0.5, tone[1]); grad.addColorStop(1, tone[2]);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(-118, 0); ctx.quadraticCurveTo(-64, -104, 0, -158);
    ctx.quadraticCurveTo(64, -104, 118, 0);
    ctx.quadraticCurveTo(0, 12, -118, 0); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(40,30,18,0.5)'; ctx.lineWidth = 2;
    for (const fx of [-78, -40, 40, 78]) {
      ctx.beginPath(); ctx.moveTo(fx, -2);
      ctx.quadraticCurveTo(fx * 0.72, -82, fx * 0.24, -146); ctx.stroke();
    }
    // ridge seam + patches + stains
    ctx.strokeStyle = 'rgba(255,240,210,0.35)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-104, -34); ctx.quadraticCurveTo(0, -52, 104, -34); ctx.stroke();
    ctx.fillStyle = 'rgba(120,90,55,0.65)';
    ctx.save(); ctx.translate(-62, -58); ctx.rotate(-0.24); ctx.fillRect(-17, -13, 34, 26);
    ctx.strokeStyle = 'rgba(60,44,26,0.8)'; ctx.lineWidth = 1.6; ctx.setLineDash([4, 3]); ctx.strokeRect(-17, -13, 34, 26); ctx.setLineDash([]); ctx.restore();
    ctx.fillStyle = 'rgba(52,40,24,0.28)';
    ctx.beginPath(); ctx.ellipse(58, -30, 30, 15, 0.3, 0, 7); ctx.fill();
    // doorway: dark interior + tied-back flaps
    ctx.fillStyle = '#120d09';
    ctx.beginPath(); ctx.moveTo(-36, 0); ctx.quadraticCurveTo(-20, -66, 0, -96);
    ctx.quadraticCurveTo(20, -66, 36, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,170,80,0.2)';
    ctx.beginPath(); ctx.ellipse(0, -26, 20, 24, 0, 0, 7); ctx.fill();
    for (const sd of [-1, 1]) {
      ctx.fillStyle = tone[1];
      ctx.beginPath(); ctx.moveTo(sd * 36, 0); ctx.quadraticCurveTo(sd * 22, -64, sd * 4, -94);
      ctx.quadraticCurveTo(sd * 34, -58, sd * 52, -8); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(40,30,18,0.55)'; ctx.lineWidth = 2; ctx.stroke();
    }
    // ridge pole ends + finial
    ctx.fillStyle = '#5d422a'; ctx.beginPath(); ctx.roundRect(-8, -176, 16, 26, 5); ctx.fill();
    ctx.fillStyle = '#d9a441'; ctx.beginPath(); ctx.arc(0, -178, 6, 0, 7); ctx.fill();
    // hanging lantern by the door, warm flicker
    const fl = 0.82 + Math.sin(t * 9 + cx) * 0.18;
    ctx.strokeStyle = '#3c2a1a'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(52, -104); ctx.lineTo(66, -86); ctx.stroke();
    ctx.fillStyle = `rgba(255,190,90,${0.3 * fl})`;
    ctx.beginPath(); ctx.arc(68, -70, 30, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffb85c'; ctx.beginPath(); ctx.ellipse(68, -70, 11, 15, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(120,60,20,0.8)'; ctx.lineWidth = 1.8;
    for (const ly of [-80, -70, -60]) { ctx.beginPath(); ctx.moveTo(58, ly); ctx.lineTo(78, ly); ctx.stroke(); }
    ctx.fillStyle = '#7e2430'; ctx.fillRect(61, -88, 14, 5); ctx.fillRect(61, -57, 14, 5);
    // ---- v30 tent quality pass: weave, panel shading, frame, detail ----
    // moonlit rim on the left slope + deep shade on the right
    ctx.strokeStyle = 'rgba(220,238,255,0.5)'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-116, -4); ctx.quadraticCurveTo(-64, -104, -2, -156); ctx.stroke();
    ctx.fillStyle = 'rgba(10,8,18,0.30)';
    ctx.beginPath(); ctx.moveTo(118, 0); ctx.quadraticCurveTo(64, -104, 6, -154);
    ctx.quadraticCurveTo(44, -80, 62, 0); ctx.closePath(); ctx.fill();
    // canvas weave: fine horizontal rows clipped to the tent body
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(-118, 0); ctx.quadraticCurveTo(-64, -104, 0, -158);
    ctx.quadraticCurveTo(64, -104, 118, 0); ctx.quadraticCurveTo(0, 12, -118, 0); ctx.closePath(); ctx.clip();
    ctx.strokeStyle = 'rgba(255,244,214,0.10)'; ctx.lineWidth = 1.4;
    for (let wy = -148; wy < 0; wy += 11) {
      ctx.beginPath(); ctx.moveTo(-120, wy); ctx.quadraticCurveTo(0, wy - 9, 120, wy); ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(30,22,14,0.16)';
    for (let wx = -108; wx <= 108; wx += 18) {
      ctx.beginPath(); ctx.moveTo(wx, 2); ctx.quadraticCurveTo(wx * 0.78, -84, wx * 0.3, -150); ctx.stroke();
    }
    // stitched panel seams (dashed) + reinforced corner triangles
    ctx.strokeStyle = 'rgba(46,34,20,0.75)'; ctx.lineWidth = 2; ctx.setLineDash([6, 4]);
    for (const fx of [-78, -40, 40, 78]) {
      ctx.beginPath(); ctx.moveTo(fx, -2); ctx.quadraticCurveTo(fx * 0.72, -82, fx * 0.24, -146); ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(70,52,32,0.8)';
    for (const sd of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(sd * 118, 0); ctx.lineTo(sd * 88, -2); ctx.lineTo(sd * 104, -34); ctx.closePath(); ctx.fill();
    }
    // second patch + mud splatter along the hem
    ctx.fillStyle = 'rgba(104,82,52,0.75)';
    ctx.save(); ctx.translate(70, -86); ctx.rotate(0.18); ctx.fillRect(-14, -11, 28, 22);
    ctx.strokeStyle = 'rgba(54,40,24,0.85)'; ctx.lineWidth = 1.6; ctx.setLineDash([4, 3]); ctx.strokeRect(-14, -11, 28, 22); ctx.setLineDash([]); ctx.restore();
    ctx.fillStyle = 'rgba(46,34,22,0.55)';
    for (let mi = 0; mi < 14; mi++) {
      const mx2 = -108 + mi * 16 + Math.sin(mi * 7.3 + cx) * 5;
      ctx.beginPath(); ctx.ellipse(mx2, -3 - (mi % 3) * 5, 6 + (mi % 4) * 2, 3.4, 0, 0, 7); ctx.fill();
    }
    ctx.restore();
    // wooden A-frame poles at the doorway + crossbar with hanging gear
    ctx.strokeStyle = '#5d422a'; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-44, 2); ctx.lineTo(-6, -112); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(44, 2); ctx.lineTo(6, -112); ctx.stroke();
    ctx.strokeStyle = 'rgba(240,222,170,0.45)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-42, -2); ctx.lineTo(-7, -108); ctx.stroke();
    ctx.strokeStyle = '#4c3620'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(-34, -78); ctx.lineTo(34, -78); ctx.stroke();
    // doorway flap edge sways in the night wind
    const flapSway = Math.sin(t * 1.8 + cx * 0.01) * 4;
    ctx.fillStyle = tone[0];
    ctx.beginPath(); ctx.moveTo(36, 0); ctx.quadraticCurveTo(24 + flapSway, -62, 5, -94);
    ctx.quadraticCurveTo(30 + flapSway, -54, 50 + flapSway, -6); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(40,30,18,0.55)'; ctx.lineWidth = 2; ctx.stroke();
    // waving crest banner on the ridge pole
    const wave = Math.sin(t * 3.4 + cx) * 5;
    ctx.fillStyle = '#8e2434';
    ctx.beginPath(); ctx.moveTo(2, -184);
    ctx.quadraticCurveTo(26, -190 + wave, 48, -182 + wave * 1.6);
    ctx.quadraticCurveTo(26, -172 + wave, 2, -168); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f3e2b8'; ctx.font = '900 13px Georgia,serif'; ctx.textAlign = 'center';
    ctx.fillText('影', 24, -176 + wave * 0.8);
    // ground mat + bedroll by the door
    ctx.fillStyle = 'rgba(96,76,48,0.9)';
    ctx.beginPath(); ctx.ellipse(0, 6, 62, 9, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(60,44,26,0.7)'; ctx.lineWidth = 1.6;
    for (let mx3 = -52; mx3 <= 52; mx3 += 13) { ctx.beginPath(); ctx.moveTo(mx3, 1); ctx.lineTo(mx3 + 6, 11); ctx.stroke(); }
    ctx.fillStyle = '#6d3a44'; ctx.beginPath(); ctx.roundRect(-86, -13, 44, 15, 7); ctx.fill();
    ctx.fillStyle = '#8e4a58'; ctx.beginPath(); ctx.ellipse(-84, -6, 7, 7, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(240,222,170,0.7)'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(-68, -13); ctx.lineTo(-68, 2); ctx.moveTo(-54, -13); ctx.lineTo(-54, 2); ctx.stroke();
    ctx.restore();
  }


  // Detailed bronze temple bell hanging in the checkpoint shrine:
  // wooden frame, iron chain links, engraved bands + kanji, soft halo
  // and subtle light rays. All gradients cached / shapes only (no
  // shadowBlur, no rectangular glow bounds -> no gray boxes).
  _drawTempleBell(x, topY, active) {
    const ctx = this.ctx; const t = performance.now() / 1000;
    const sway = Math.sin(t * 1.15 + x * 0.01) * 0.035;
    const pulse = active ? 0.85 + Math.sin(t * 2.4 + x) * 0.15 : 0.35;
    ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    // soft halo (circular, cached)
    ctx.fillStyle = this._grad(`bellHalo:${x}`, (c) => {
      const gr = c.createRadialGradient(x, topY + 34, 4, x, topY + 34, 86);
      gr.addColorStop(0, 'rgba(255,214,120,0.55)');
      gr.addColorStop(0.5, 'rgba(255,180,80,0.18)');
      gr.addColorStop(1, 'rgba(255,170,70,0)');
      return gr;
    });
    ctx.globalAlpha = pulse;
    ctx.beginPath(); ctx.arc(x, topY + 34, 86, 0, Math.PI * 2); ctx.fill();
    // subtle light rays
    ctx.save(); ctx.translate(x, topY + 34); ctx.rotate(Math.sin(t * 0.22 + x) * 0.05);
    ctx.fillStyle = 'rgba(255,220,150,0.10)';
    for (let i = 0; i < 8; i++) {
      ctx.save(); ctx.rotate((i / 8) * Math.PI * 2);
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(78, -5); ctx.lineTo(78, 5); ctx.closePath(); ctx.fill();
      ctx.restore();
    }
    ctx.restore(); ctx.globalAlpha = 1;
    // wooden frame: two posts + top beam with wood grain
    for (const px of [-34, 34]) {
      const wg = ctx.createLinearGradient(x + px - 6, 0, x + px + 6, 0);
      wg.addColorStop(0, '#3c2817'); wg.addColorStop(0.45, '#7a5636'); wg.addColorStop(1, '#2e1f12');
      ctx.fillStyle = wg; ctx.beginPath(); ctx.roundRect(x + px - 6, topY - 4, 12, 76, 3); ctx.fill();
      ctx.strokeStyle = 'rgba(30,18,10,0.65)'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(x + px - 2, topY + 2); ctx.lineTo(x + px - 2, topY + 68); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x + px + 2.5, topY + 6); ctx.lineTo(x + px + 2.5, topY + 64); ctx.stroke();
    }
    const bg = ctx.createLinearGradient(0, topY - 12, 0, topY + 2);
    bg.addColorStop(0, '#8a653f'); bg.addColorStop(1, '#4a3421');
    ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect(x - 44, topY - 12, 88, 13, 4); ctx.fill();
    ctx.strokeStyle = 'rgba(255,220,170,0.35)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(x - 42, topY - 10); ctx.lineTo(x + 42, topY - 10); ctx.stroke();
    // bell body, gently swaying from the beam
    ctx.save(); ctx.translate(x, topY + 1); ctx.rotate(sway);
    // hanging chain: alternating iron links
    ctx.strokeStyle = '#2b2e35'; ctx.lineWidth = 2.6;
    for (let i = 0; i < 4; i++) {
      ctx.save(); ctx.translate(0, 4 + i * 6); ctx.rotate(i % 2 ? 0.5 : -0.5);
      ctx.beginPath(); ctx.ellipse(0, 0, 3.2, 4.6, 0, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
    }
    // crown loop (ryuzu)
    ctx.strokeStyle = '#6e5326'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(0, 30, 7, Math.PI, 0); ctx.stroke();
    // bronze body: domed top flaring to a thick mouth rim
    const bronze = ctx.createLinearGradient(-27, 0, 27, 0);
    bronze.addColorStop(0, active ? '#5e451f' : '#4a3d2c');
    bronze.addColorStop(0.28, active ? '#c99b4a' : '#7d6a4a');
    bronze.addColorStop(0.5, active ? '#f2d488' : '#9a8663');
    bronze.addColorStop(0.74, active ? '#b4833a' : '#6d5c40');
    bronze.addColorStop(1, active ? '#4e3a1a' : '#3c3226');
    ctx.fillStyle = bronze;
    ctx.beginPath();
    ctx.moveTo(-13, 30);
    ctx.quadraticCurveTo(-24, 34, -25, 48);
    ctx.quadraticCurveTo(-26, 62, -29, 70);
    ctx.lineTo(29, 70);
    ctx.quadraticCurveTo(26, 62, 25, 48);
    ctx.quadraticCurveTo(24, 34, 13, 30);
    ctx.quadraticCurveTo(0, 25, -13, 30);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(40,28,12,0.8)'; ctx.lineWidth = 1.8; ctx.stroke();
    // mouth rim + dark inner mouth + clapper glow
    ctx.fillStyle = active ? '#8a6428' : '#574a36';
    ctx.beginPath(); ctx.ellipse(0, 70, 29, 6.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#1c1206';
    ctx.beginPath(); ctx.ellipse(0, 70.5, 23, 4.6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = active ? `rgba(255,220,140,${0.75 * pulse})` : 'rgba(160,140,100,0.5)';
    ctx.beginPath(); ctx.ellipse(0, 69, 7, 2.6, 0, 0, Math.PI * 2); ctx.fill();
    // engraved horizontal bands (kasagata / komano-tsume rows)
    ctx.strokeStyle = 'rgba(52,36,14,0.85)'; ctx.lineWidth = 2;
    for (const by of [40, 58]) { ctx.beginPath(); ctx.moveTo(-24.5, by); ctx.quadraticCurveTo(0, by + 3.5, 24.5, by); ctx.stroke(); }
    ctx.strokeStyle = 'rgba(255,236,190,0.5)'; ctx.lineWidth = 1.1;
    for (const by of [42, 60]) { ctx.beginPath(); ctx.moveTo(-24.5, by); ctx.quadraticCurveTo(0, by + 3.5, 24.5, by); ctx.stroke(); }
    // stud bosses (chi) in two rows
    ctx.fillStyle = active ? '#e8c476' : '#8d7a58';
    for (const ry of [46, 53]) for (let i = -2; i <= 2; i++) {
      ctx.beginPath(); ctx.arc(i * 10, ry + Math.abs(i) * 0.7, 2.1, 0, Math.PI * 2); ctx.fill();
    }
    // engraved kanji panel centre + vertical inscription lines
    ctx.fillStyle = 'rgba(46,32,12,0.9)';
    ctx.font = '700 15px serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('影', 0, 50);
    ctx.strokeStyle = 'rgba(52,36,14,0.55)'; ctx.lineWidth = 1.2;
    for (const lx of [-19, 19]) { ctx.beginPath(); ctx.moveTo(lx, 43); ctx.lineTo(lx, 57); ctx.stroke(); }
    // patina speckles + bright edge highlight
    ctx.fillStyle = 'rgba(90,140,110,0.35)';
    for (const [sx, sy] of [[-18, 63], [15, 66], [-8, 36], [20, 44]]) { ctx.beginPath(); ctx.ellipse(sx, sy, 3.4, 1.8, 0.4, 0, Math.PI * 2); ctx.fill(); }
    ctx.strokeStyle = `rgba(255,244,200,${0.55 * pulse})`; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(-9, 31); ctx.quadraticCurveTo(-19, 38, -20, 58); ctx.stroke();
    ctx.restore();
    ctx.restore();
  }

  _drawShrine(x, active) {
    const ctx = this.ctx; const g = GROUND_Y;
    ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.fillStyle = 'rgba(8,4,10,0.34)';
    ctx.beginPath(); ctx.ellipse(x, g + 10, 86, 13, 0, 0, Math.PI * 2); ctx.fill();
    if (active) {
      ctx.fillStyle = this._grad(`shrineGlow:${x}`, (c) => {
        const gr = c.createRadialGradient(x, g - 82, 4, x, g - 82, 118);
        gr.addColorStop(0, 'rgba(255,205,90,0.50)'); gr.addColorStop(1, 'rgba(255,205,90,0)');
        return gr;
      }); ctx.beginPath(); ctx.arc(x, g - 82, 118, 0, Math.PI * 2); ctx.fill();
    }
    // stone steps + plinth
    ctx.fillStyle = '#5d5a61'; ctx.beginPath(); ctx.roundRect(x - 62, g - 16, 124, 16, 4); ctx.fill();
    ctx.fillStyle = '#716d73'; ctx.beginPath(); ctx.roundRect(x - 50, g - 30, 100, 16, 4); ctx.fill();
    // pillars, side walls, inner chamber
    ctx.fillStyle = this._grad(`shrineStone:${x}`, (c) => {
      const gr = c.createLinearGradient(x - 44, 0, x + 44, 0);
      gr.addColorStop(0, '#55525b'); gr.addColorStop(0.5, '#7b767e'); gr.addColorStop(1, '#4c4952');
      return gr;
    });
    ctx.fillRect(x - 44, g - 112, 16, 84); ctx.fillRect(x + 28, g - 112, 16, 84);
    ctx.fillRect(x - 44, g - 42, 88, 14);
    ctx.fillStyle = '#211923'; ctx.fillRect(x - 27, g - 108, 54, 68);
    this._drawTempleBell(x, g - 104, active); // detailed bronze bell
    // shimenawa rope + paper streamers
    ctx.strokeStyle = '#c9a86a'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(x - 34, g - 104); ctx.quadraticCurveTo(x, g - 92, x + 34, g - 104); ctx.stroke();
    ctx.fillStyle = '#f3ead2';
    for (const off of [-20, 0, 20]) { ctx.beginPath(); ctx.moveTo(x + off - 6, g - 98); ctx.lineTo(x + off + 6, g - 98); ctx.lineTo(x + off, g - 78); ctx.closePath(); ctx.fill(); }
    // curved tiled roof with ridge ornaments
    ctx.fillStyle = this._grad('shrineRoof', (c) => {
      const gr = c.createLinearGradient(0, g - 150, 0, g - 104);
      gr.addColorStop(0, '#6a4a4d'); gr.addColorStop(1, '#38262e');
      return gr;
    });
    ctx.beginPath();
    ctx.moveTo(x - 72, g - 104); ctx.quadraticCurveTo(x - 48, g - 132, x - 30, g - 136);
    ctx.lineTo(x + 30, g - 136); ctx.quadraticCurveTo(x + 48, g - 132, x + 72, g - 104);
    ctx.quadraticCurveTo(x, g - 90, x - 72, g - 104); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,205,170,0.30)'; ctx.lineWidth = 2.5;
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(x - 58 + i * 8, g - 112 - i * 8); ctx.quadraticCurveTo(x, g - 100 - i * 8, x + 58 - i * 8, g - 112 - i * 8); ctx.stroke(); }
    ctx.fillStyle = '#7a4b38'; ctx.beginPath(); ctx.roundRect(x - 34, g - 146, 68, 12, 6); ctx.fill();
    ctx.fillStyle = '#d9a441';
    for (const off of [-38, 38]) { ctx.beginPath(); ctx.arc(x + off, g - 140, 6, 0, Math.PI * 2); ctx.fill(); }
    // sakura offering petals on steps
    ctx.fillStyle = 'rgba(255,183,197,0.75)';
    for (const off of [-42, -12, 24, 46]) { ctx.beginPath(); ctx.ellipse(x + off, g - 18, 8, 3, -0.3, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
  }

  _drawCoin(c, i) {
    const ctx = this.ctx;
    const t = performance.now() / 1000;
    const bobY = c.y + Math.sin(t * 2.6 + i * 1.3) * 7;
    const size = 52;
    ctx.save();
    ctx.translate(c.x, bobY);
    // glow halo (cached gradient, local coords) — no shadowBlur
    if (!this._coinHalo) {
      const halo = ctx.createRadialGradient(0, 0, 4, 0, 0, 46);
      halo.addColorStop(0, 'rgba(255,215,106,0.5)');
      halo.addColorStop(1, 'rgba(255,215,106,0)');
      this._coinHalo = halo;
    }
    ctx.fillStyle = this._coinHalo;
    ctx.beginPath(); ctx.arc(0, 0, 46, 0, Math.PI * 2); ctx.fill();
    ctx.scale(Math.max(0.16, Math.abs(Math.cos(t * 3.4 + i))), 1); // coin-flip spin
    if (this.coinSprite || this.kobanCoinImg) ctx.drawImage(this.coinSprite || this.kobanCoinImg, -size / 2, -size / 2, size, size);
    else {
      ctx.fillStyle = '#f5c542';
      ctx.beginPath(); ctx.arc(0, 0, size / 2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#8a6428';
      ctx.fillRect(-8, -8, 16, 16);
    }
    ctx.restore();
  }

  _drawSakuraPickup(s) {
    const ctx = this.ctx;
    const t = performance.now() / 1000;
    const bob = Math.sin(t * 2.1 + s.x * 0.01) * 7;
    ctx.save();
    ctx.translate(s.x, s.y + bob);
    // warm halo so it reads as a treasure, not a coin/star
    if (!this._sakuraHalo) {
      const halo = ctx.createRadialGradient(0, 0, 2, 0, 0, 58);
      halo.addColorStop(0, 'rgba(255,214,120,0.62)');
      halo.addColorStop(0.55, 'rgba(255,170,190,0.24)');
      halo.addColorStop(1, 'rgba(255,170,190,0)');
      this._sakuraHalo = halo;
      const petal = ctx.createLinearGradient(0, 0, 0, -34);
      petal.addColorStop(0, '#ffcf6e'); petal.addColorStop(0.55, '#ffb7c9'); petal.addColorStop(1, '#fff0d6');
      this._sakuraPetal = petal;
    }
    ctx.fillStyle = this._sakuraHalo;
    ctx.beginPath(); ctx.arc(0, 0, 58, 0, Math.PI * 2); ctx.fill();
    ctx.rotate(Math.sin(t * 0.9 + s.x) * 0.22);
    // five notched sakura petals, pink shading into gold
    for (let i = 0; i < 5; i++) {
      ctx.save(); ctx.rotate((i / 5) * Math.PI * 2);
      ctx.fillStyle = this._sakuraPetal;
      ctx.beginPath();
      ctx.moveTo(0, -3);
      ctx.bezierCurveTo(-17, -8, -19, -27, -8, -34);
      ctx.quadraticCurveTo(-3, -29, 0, -34);      // sakura notch
      ctx.quadraticCurveTo(3, -29, 8, -34);
      ctx.bezierCurveTo(19, -27, 17, -8, 0, -3);
      ctx.fill();
      ctx.strokeStyle = 'rgba(190,90,110,0.45)'; ctx.lineWidth = 1.6; ctx.stroke();
      ctx.restore();
    }
    ctx.fillStyle = '#fff6cf'; ctx.beginPath(); ctx.arc(0, 0, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#d98a2b';
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      ctx.beginPath(); ctx.arc(Math.cos(a) * 9, Math.sin(a) * 9, 2.2, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  _drawSealedGate() {
    const ctx = this.ctx;
    const gx = this.cfg.gateX;
    const locked = this._leaderShielded();
    const t = performance.now() / 1000;
    // Energy membrane first (behind pillars): a translucent seal filling
    // only the torii opening, soft feathered edges, slow vertical flow.
    if (locked) {
      const top = GROUND_Y - 452, bot = GROUND_Y - 4;
      ctx.save();
      ctx.beginPath();
      // wavy membrane silhouette so it never reads as a flat rectangle
      ctx.moveTo(gx - 128, bot);
      for (let y = bot; y >= top; y -= 36) ctx.lineTo(gx - 128 + Math.sin(y * 0.02 + t * 1.6) * 5, y);
      for (let y = top; y <= bot; y += 36) ctx.lineTo(gx + 128 + Math.sin(y * 0.02 - t * 1.6) * 5, y);
      ctx.closePath(); ctx.clip();
      ctx.fillStyle = this._grad(`gateSeal:${gx}`, (c) => {
        const gr = c.createLinearGradient(gx - 132, 0, gx + 132, 0);
        gr.addColorStop(0, 'rgba(70,150,235,0)');
        gr.addColorStop(0.18, 'rgba(90,175,250,0.20)');
        gr.addColorStop(0.5, 'rgba(150,215,255,0.34)');
        gr.addColorStop(0.82, 'rgba(90,175,250,0.20)');
        gr.addColorStop(1, 'rgba(70,150,235,0)');
        return gr;
      });
      ctx.globalAlpha = 0.85 + Math.sin(t * 2.2) * 0.15;
      ctx.fillRect(gx - 136, top, 272, bot - top);
      // flowing light streaks rising through the membrane
      ctx.lineCap = 'round';
      for (let i = 0; i < 9; i++) {
        const sx = gx - 104 + i * 26 + Math.sin(i * 7.3) * 6;
        const ph = ((t * 0.14 + i * 0.173) % 1);
        const sy = bot - ph * (bot - top);
        ctx.strokeStyle = `rgba(205,238,255,${0.34 * Math.sin(ph * Math.PI)})`;
        ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.moveTo(sx, sy + 44); ctx.quadraticCurveTo(sx + Math.sin(t * 2 + i) * 5, sy + 20, sx, sy - 12); ctx.stroke();
      }
      // faint vertical seal script columns
      ctx.fillStyle = 'rgba(220,242,255,0.30)';
      ctx.font = '600 19px Georgia, serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const glyphs = '封結界守護霊';
      for (let col = -1; col <= 1; col += 2) {
        for (let i = 0; i < 5; i++) {
          const gy = GROUND_Y - 96 - i * 74 + Math.sin(t * 1.3 + i + col) * 3;
          ctx.fillText(glyphs[(i + (col > 0 ? 3 : 0)) % glyphs.length], gx + col * 92, gy);
        }
      }
      ctx.restore();
    }
    this._drawTorii(gx, GROUND_Y, locked);
    if (!locked) return;
    // Refined seal medallion: thin double gold ring, tick runes, 封 centre.
    ctx.save(); ctx.translate(gx, GROUND_Y - 238);
    const halo = this._grad('sealHalo', (c) => {
      const gr = c.createRadialGradient(0, 0, 8, 0, 0, 96);
      gr.addColorStop(0, 'rgba(150,215,255,0.30)');
      gr.addColorStop(0.62, 'rgba(120,190,255,0.10)');
      gr.addColorStop(1, 'rgba(120,190,255,0)');
      return gr;
    });
    ctx.fillStyle = halo;
    ctx.beginPath(); ctx.arc(0, 0, 96, 0, Math.PI * 2); ctx.fill();
    ctx.save(); ctx.rotate(t * 0.22);
    ctx.strokeStyle = 'rgba(232,196,106,0.92)'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(0, 0, 66, 0, Math.PI * 2); ctx.stroke();
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2, long = i % 6 === 0;
      ctx.strokeStyle = `rgba(240,214,140,${long ? 0.95 : 0.55})`;
      ctx.lineWidth = long ? 2.6 : 1.6;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 58, Math.sin(a) * 58);
      ctx.lineTo(Math.cos(a) * (long ? 72 : 68), Math.sin(a) * (long ? 72 : 68));
      ctx.stroke();
    }
    ctx.restore();
    ctx.save(); ctx.rotate(-t * 0.15);
    ctx.strokeStyle = 'rgba(190,228,255,0.75)'; ctx.lineWidth = 1.8;
    ctx.setLineDash([10, 7]);
    ctx.beginPath(); ctx.arc(0, 0, 52, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
    ctx.fillStyle = 'rgba(8,14,30,0.78)';
    ctx.beginPath(); ctx.arc(0, 0, 45, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,222,150,0.9)'; ctx.lineWidth = 1.8; ctx.stroke();
    ctx.fillStyle = '#ffeec0'; ctx.font = '700 50px Georgia, serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('封', 0, 3);
    ctx.restore();
    // Elegant wooden plaque (gaku) mounted between the top beams:
    // remaining count, readable at a glance, part of the gate itself.
    const label = `${this._enemiesRemaining()} / ${this.cfg.total}  REMAINING`;
    ctx.font = '700 25px Georgia, serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const pw = Math.max(252, ctx.measureText(label).width + 58), ph = 46;
    const px = gx - pw / 2, py = GROUND_Y - 486;
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath(); ctx.roundRect(px + 3, py + 5, pw, ph, 7); ctx.fill();
    ctx.fillStyle = this._grad(`plaque:${gx}`, (c) => {
      const gr = c.createLinearGradient(0, py, 0, py + ph);
      gr.addColorStop(0, '#5a3d24'); gr.addColorStop(0.45, '#43301d'); gr.addColorStop(1, '#2c1f13');
      return gr;
    });
    ctx.beginPath(); ctx.roundRect(px, py, pw, ph, 7); ctx.fill();
    // wood grain
    ctx.strokeStyle = 'rgba(214,170,110,0.20)'; ctx.lineWidth = 1.3;
    for (let i = 0; i < 5; i++) {
      const gy = py + 8 + i * 8;
      ctx.beginPath(); ctx.moveTo(px + 10, gy);
      ctx.bezierCurveTo(px + pw * 0.3, gy + Math.sin(i * 4.1) * 2.4, px + pw * 0.7, gy - Math.sin(i * 3.3) * 2.4, px + pw - 10, gy);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(232,196,106,0.85)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(px + 4, py + 4, pw - 8, ph - 8, 5); ctx.stroke();
    // brass corner studs
    ctx.fillStyle = '#d9b96a';
    for (const [sx, sy] of [[px + 13, py + 13], [px + pw - 13, py + 13], [px + 13, py + ph - 13], [px + pw - 13, py + ph - 13]]) {
      ctx.beginPath(); ctx.arc(sx, sy, 3, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#ffe9b8';
    ctx.fillText(label, gx, py + ph / 2 + 1);
    ctx.restore();
  }

  _drawTorii(x, groundY, sealed = false) {
    const ctx = this.ctx;
    const t = performance.now() / 1000;
    // Vermilion lacquered timber: cylindrical shading per member,
    // dark weathered base, warm rim light on the sun side.
    const lacquer = (key, x0, x1) => this._grad(`torii:${key}:${Math.round(x)}`, (c) => {
      const gr = c.createLinearGradient(x0, 0, x1, 0);
      gr.addColorStop(0, '#4a1418'); gr.addColorStop(0.28, '#8e2b26');
      gr.addColorStop(0.52, '#b8442f'); gr.addColorStop(0.74, '#93301f');
      gr.addColorStop(1, '#3d1013');
      return gr;
    });
    const grain = (x0, y0, x1, y1, n, seed) => {
      ctx.strokeStyle = 'rgba(46,10,10,0.28)'; ctx.lineWidth = 1.4;
      for (let i = 0; i < n; i++) {
        const f = (i + 0.5) / n, wob = Math.sin(seed + i * 5.7) * 2.2;
        ctx.beginPath();
        ctx.moveTo(x0 + (x1 - x0) * f, y0);
        ctx.bezierCurveTo(x0 + (x1 - x0) * f + wob, y0 + (y1 - y0) * 0.35,
          x0 + (x1 - x0) * f - wob, y0 + (y1 - y0) * 0.7, x0 + (x1 - x0) * f, y1);
        ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(255,176,120,0.16)';
      ctx.beginPath(); ctx.moveTo(x0 + (x1 - x0) * 0.42, y0); ctx.lineTo(x0 + (x1 - x0) * 0.42, y1); ctx.stroke();
    };
    // stone bases (kamebara) with mossy tops
    for (const s of [-1, 1]) {
      const bx = x + s * 150;
      ctx.fillStyle = 'rgba(0,0,0,0.38)';
      ctx.beginPath(); ctx.ellipse(bx, groundY + 8, 52, 11, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = this._grad(`toriiStone:${s}:${Math.round(x)}`, (c) => {
        const gr = c.createLinearGradient(bx - 40, 0, bx + 40, 0);
        gr.addColorStop(0, '#3c3a3e'); gr.addColorStop(0.5, '#6d6a6e'); gr.addColorStop(1, '#2e2c30');
        return gr;
      });
      ctx.beginPath();
      ctx.moveTo(bx - 42, groundY + 6); ctx.lineTo(bx - 34, groundY - 26);
      ctx.quadraticCurveTo(bx, groundY - 38, bx + 34, groundY - 26);
      ctx.lineTo(bx + 42, groundY + 6); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(20,18,20,0.5)'; ctx.lineWidth = 1.6; ctx.stroke();
      ctx.fillStyle = 'rgba(96,128,74,0.55)';
      ctx.beginPath(); ctx.ellipse(bx - 16, groundY - 27, 17, 5, -0.25, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(bx + 20, groundY - 22, 12, 4, 0.3, 0, Math.PI * 2); ctx.fill();
    }
    // pillars: slight inward taper (uchikorobi), nemaki base rings
    for (const s of [-1, 1]) {
      const bx = x + s * 150, tx = x + s * 138;
      ctx.fillStyle = lacquer(`pillar${s}`, bx - 24, bx + 24);
      ctx.beginPath();
      ctx.moveTo(bx - 24, groundY - 18); ctx.lineTo(tx - 20, groundY - 478);
      ctx.lineTo(tx + 20, groundY - 478); ctx.lineTo(bx + 24, groundY - 18);
      ctx.closePath(); ctx.fill();
      grain(bx - 18, groundY - 30, bx + 18, groundY - 470, 5, s * 3.1);
      // weathered dark streaks near base
      ctx.fillStyle = 'rgba(30,8,8,0.30)';
      ctx.fillRect(bx - 24, groundY - 96, 48, 78);
      // nemaki (base wrap ring) + iron band
      ctx.fillStyle = '#571d1c'; ctx.fillRect(bx - 27, groundY - 52, 54, 34);
      ctx.fillStyle = 'rgba(255,176,120,0.20)'; ctx.fillRect(bx - 27, groundY - 52, 54, 4);
      ctx.fillStyle = '#2a2226'; ctx.fillRect(bx - 27, groundY - 24, 54, 7);
    }
    // nuki: lower crossbeam passing through pillars, wedge ends
    ctx.fillStyle = lacquer('nuki', x - 196, x + 196);
    ctx.beginPath();
    ctx.moveTo(x - 196, groundY - 372); ctx.lineTo(x + 196, groundY - 372);
    ctx.lineTo(x + 190, groundY - 340); ctx.lineTo(x - 190, groundY - 340);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,190,130,0.22)'; ctx.fillRect(x - 196, groundY - 372, 392, 4);
    ctx.fillStyle = 'rgba(30,8,8,0.35)'; ctx.fillRect(x - 190, groundY - 346, 380, 6);
    for (const s of [-1, 1]) { // kusabi wedges where nuki pierces pillars
      ctx.fillStyle = '#3a1512';
      ctx.beginPath();
      ctx.moveTo(x + s * 138 - 7, groundY - 378); ctx.lineTo(x + s * 138 + 7, groundY - 378);
      ctx.lineTo(x + s * 138 + 3, groundY - 334); ctx.lineTo(x + s * 138 - 3, groundY - 334);
      ctx.closePath(); ctx.fill();
    }
    // gakuzuka: centre strut between nuki and shimaki
    ctx.fillStyle = lacquer('gaku', x - 15, x + 15);
    ctx.fillRect(x - 15, groundY - 452, 30, 82);
    grain(x - 10, groundY - 446, x + 10, groundY - 376, 3, 8.4);
    // shimaki: second beam under kasagi
    ctx.fillStyle = lacquer('shimaki', x - 208, x + 208);
    ctx.beginPath();
    ctx.moveTo(x - 208, groundY - 478); ctx.lineTo(x + 208, groundY - 478);
    ctx.lineTo(x + 202, groundY - 450); ctx.lineTo(x - 202, groundY - 450);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(30,8,8,0.35)'; ctx.fillRect(x - 202, groundY - 456, 404, 6);
    // kasagi: top beam with gentle upward curve (sorimashi), dark cap edge
    ctx.fillStyle = lacquer('kasagi', x - 242, x + 242);
    ctx.beginPath();
    ctx.moveTo(x - 242, groundY - 514);
    ctx.quadraticCurveTo(x, groundY - 496, x + 242, groundY - 514);
    ctx.lineTo(x + 236, groundY - 476);
    ctx.quadraticCurveTo(x, groundY - 462, x - 236, groundY - 476);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(24,10,12,0.85)'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - 242, groundY - 514);
    ctx.quadraticCurveTo(x, groundY - 496, x + 242, groundY - 514);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,196,140,0.30)'; ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(x - 230, groundY - 502);
    ctx.quadraticCurveTo(x, groundY - 486, x + 230, groundY - 502);
    ctx.stroke();
    // shimenawa: sacred straw rope sagging between pillars under nuki,
    // twisted strands, tassels and white paper shide streamers
    const ropeY = groundY - 330, sag = 34;
    ctx.lineCap = 'round';
    for (let pass = 0; pass < 2; pass++) {
      ctx.strokeStyle = pass ? 'rgba(226,196,130,0.95)' : 'rgba(146,112,58,0.95)';
      ctx.lineWidth = pass ? 5 : 11;
      ctx.setLineDash(pass ? [7, 9] : []);
      ctx.beginPath();
      ctx.moveTo(x - 140, ropeY);
      ctx.quadraticCurveTo(x, ropeY + sag * 2, x + 140, ropeY);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    for (const fx of [-0.62, 0, 0.62]) { // tassels
      const px2 = x + fx * 140, py2 = ropeY + sag * 2 * (1 - fx * fx) + 4;
      ctx.strokeStyle = 'rgba(196,158,92,0.95)'; ctx.lineWidth = 3;
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath(); ctx.moveTo(px2 + i * 3, py2);
        ctx.quadraticCurveTo(px2 + i * 5 + Math.sin(t * 1.8 + i) * 2, py2 + 18, px2 + i * 6, py2 + 34);
        ctx.stroke();
      }
      ctx.fillStyle = '#8a6a34';
      ctx.beginPath(); ctx.ellipse(px2, py2 + 2, 9, 6, 0, 0, Math.PI * 2); ctx.fill();
    }
    for (const fx of [-0.34, 0.34]) { // shide paper zigzags, gentle sway
      const px2 = x + fx * 140, py2 = ropeY + sag * 2 * (1 - fx * fx) + 6;
      const sway = Math.sin(t * 1.5 + fx * 9) * 4;
      ctx.fillStyle = 'rgba(250,246,236,0.96)';
      ctx.strokeStyle = 'rgba(160,140,110,0.6)'; ctx.lineWidth = 1;
      ctx.beginPath();
      let cx2 = px2, cy2 = py2;
      ctx.moveTo(cx2 - 8, cy2);
      for (let i = 0; i < 4; i++) {
        const dir = i % 2 ? -1 : 1;
        cx2 += dir * 11 + sway * 0.3; cy2 += 15;
        ctx.lineTo(cx2 + (dir > 0 ? 8 : -8), cy2);
        ctx.lineTo(cx2, cy2 + 4);
      }
      ctx.lineTo(px2 - 8 + sway, py2 + 64);
      ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    if (sealed) { // soft seal light spilling onto pillars/ground
      ctx.fillStyle = this._grad(`gateSpill:${Math.round(x)}`, (c) => {
        const gr = c.createRadialGradient(x, groundY - 230, 30, x, groundY - 230, 300);
        gr.addColorStop(0, 'rgba(130,200,255,0.16)');
        gr.addColorStop(1, 'rgba(130,200,255,0)');
        return gr;
      });
      ctx.beginPath(); ctx.ellipse(x, groundY - 230, 300, 280, 0, 0, Math.PI * 2); ctx.fill();
    }
  }

  _renFrame() {
    const r = this.ren;
    const f = this.frames;
    if (!f) { this._renFrameKey = 'idle'; return null; }
    if (r.chargeT > 0) { this._renFrameKey = 'attack2'; return f.attack[1]; } // raised-sword charge pose, facing locked
    if (r.attackT > 0) {
      const total = r.attackKind === 'heavy' ? 0.62 : 0.38;
      const idx = clamp(Math.floor((1 - r.attackT / total) * 6), 0, 5);
      this._renFrameKey = `attack${idx + 1}`;
      return f.attack[idx];
    }
    if (!r.grounded) {
      // Frontflip: jump-3 is the true tuck (knees pulled to chest),
      // held through the rotation; grip anchor follows its fist.
      if (r.flipT > 0) { this._renFrameKey = 'jump3'; return f.jump[2]; }
      if (r.vy < -520) { this._renFrameKey = 'jump2'; return f.jump[1]; }
      if (r.vy < -80) { this._renFrameKey = 'jump3'; return f.jump[2]; }
      if (r.vy < 320) { this._renFrameKey = 'jump4'; return f.jump[3]; }
      this._renFrameKey = 'jump5'; return f.jump[4];
    }
    if (r.landT > 0) { this._renFrameKey = 'jump6'; return f.jump[5]; }
    if (Math.abs(r.vx) > 36 || r.dodgeT > 0) {
      const idx = Math.floor(r.runPhase) % f.run.length;
      this._renFrameKey = `run${idx + 1}`;
      return f.run[idx];
    }
    this._renFrameKey = 'idle';
    return f.idle[0];
  }

  _drawRen() {
    const ctx = this.ctx;
    const r = this.ren;
    // contact shadow (shrinks as Ren rises)
    const airH = clamp(GROUND_Y - r.y, 0, 420);
    ctx.fillStyle = `rgba(8,4,8,${0.42 - airH / 1400})`;
    ctx.beginPath();
    ctx.ellipse(r.x, (r.grounded ? r.y : GROUND_Y) + 10, 62 - airH * 0.06, 13, 0, 0, Math.PI * 2);
    ctx.fill();

    if (r.iframes > 0 && r.dodgeT <= 0 && this.state === 'playing') {
      ctx.globalAlpha = 0.82; // steady, no strobe flicker
    }
    const img = this._renFrame();
    const drawH = REN_H * (980 / 900); // source baseline 940/980, character height 900/980
    const drawW = drawH * (760 / 980);
    const drawFacing = r.chargeT > 0 ? r.chargeFacing : (r.attackT > 0 ? (r.attackFacing ?? r.facing) : r.facing);
    ctx.save();
    ctx.translate(r.x, r.y);
    ctx.scale(drawFacing, 1);
    // Landing knee-bend squash + recover (deepest right at touchdown,
    // easing back to full height as landT runs out; feet stay planted).
    if (r.grounded && r.landT > 0) {
      const k = clamp(r.landT / 0.2, 0, 1);
      ctx.scale(1 + 0.07 * k, 1 - 0.11 * k);
    }
    const flipping = r.flipT > 0 && !r.grounded;
    let flipP = 0;
    if (flipping) {
      // Frontflip double jump: full 360° forward around Ren's centre.
      // Local space is facing-flipped, so positive rotation is always
      // "forward", left or right. Height/boost unchanged (vy -1040).
      // Rotation physics: sigmoid ease — slow off the takeoff, fast
      // through the tuck, slow again as he opens for landing.
      flipP = clamp(1 - r.flipT / 0.58, 0, 1);
      const sig = (x) => Math.tanh(2.2 * (x - 0.42));
      const eased = (sig(flipP) - sig(0)) / (sig(1) - sig(0));
      const ang = eased * Math.PI * 2;
      const cy = -REN_H / 2; // rotation centre
      // Crimson scarf/cloth follow-through: ribbons lagging the
      // rotation behind his head, plus faint ghost sprites.
      ctx.lineCap = 'round';
      for (let i = 0; i < 4; i++) {
        const headA = -Math.PI / 2 + ang - i * 0.3;
        ctx.strokeStyle = `rgba(200,16,46,${0.42 - i * 0.1})`;
        ctx.lineWidth = 8.5 - i * 1.9;
        ctx.beginPath();
        ctx.arc(0, cy, 82 - i * 7, headA - 1.15, headA - 0.12);
        ctx.stroke();
      }
      if (img) {
        const baseAlpha = ctx.globalAlpha;
        for (const [lag, alpha] of [[0.6, 0.16], [1.15, 0.08]]) {
          if (ang - lag <= 0) continue;
          ctx.save();
          ctx.globalAlpha = baseAlpha * alpha;
          ctx.translate(0, cy); ctx.rotate(ang - lag); ctx.translate(0, -cy);
          ctx.drawImage(img, -drawW / 2, -(940 / 980) * drawH, drawW, drawH);
          ctx.restore();
        }
        ctx.globalAlpha = baseAlpha;
      }
      // Tuck squash along the body axis: knees-to-chest compression
      // peaks mid-flip and releases as he opens before landing.
      const tuck = Math.sin(Math.PI * clamp(flipP * 1.08, 0, 1));
      ctx.translate(0, cy); ctx.rotate(ang);
      ctx.scale(1 - 0.1 * tuck, 1 - 0.17 * tuck);
      ctx.translate(0, -cy);
    } else if (r.dodgeT > 0) ctx.rotate(-0.32 * (r.dodgeT / 0.34));
    if (img) {
      // Subtle warm rim-light halo so Ren's deep charcoal armour and
      // crimson scarf read clearly against the dark village background.
      // Halo sits behind the sprite; a low-alpha shadow pass rims the
      // silhouette edges, then the opaque sprite draws clean on top.
      const baseAlpha = ctx.globalAlpha;
      if (!this._renHalo) {
        const halo = ctx.createRadialGradient(0, -104, 12, 0, -104, 128);
        halo.addColorStop(0, 'rgba(255,186,110,0.20)');
        halo.addColorStop(0.62, 'rgba(255,120,80,0.08)');
        halo.addColorStop(1, 'rgba(255,120,80,0)');
        this._renHalo = halo;
      }
      const halo = this._renHalo;
      ctx.globalAlpha = baseAlpha;
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.ellipse(0, -104, 96, 128, 0, 0, Math.PI * 2);
      ctx.fill();
      // (shadowBlur rim pass removed: blurring the full sprite every
      // frame was expensive; the warm halo keeps the same readability)
      ctx.globalAlpha = baseAlpha;
      ctx.drawImage(img, -drawW / 2, -(940 / 980) * drawH, drawW, drawH);
      if (flipping) {
        // Arms grab shins: front arm reaches from shoulder to shin and
        // holds through the tuck, releasing as he opens (alpha by tuck).
        const grab = clamp(Math.sin(Math.PI * clamp(flipP * 1.08, 0, 1)) * 1.4, 0, 1);
        if (grab > 0.03) {
          ctx.save(); ctx.globalAlpha = baseAlpha * grab; ctx.lineCap = 'round';
          // One front arm only (the sprite's own arm is the other):
          // dark guard sleeve to a small hand gripping the shin.
          ctx.strokeStyle = '#2a2f3a'; ctx.lineWidth = 8;
          ctx.beginPath(); ctx.moveTo(24, -114);
          ctx.quadraticCurveTo(38, -94, 38, -76); ctx.stroke();
          ctx.strokeStyle = '#1d2129'; ctx.lineWidth = 8.5;
          ctx.beginPath(); ctx.moveTo(38, -76);
          ctx.quadraticCurveTo(38, -70, 37, -65); ctx.stroke();
          ctx.fillStyle = '#c98f66';
          ctx.beginPath(); ctx.ellipse(37, -63, 4, 3.2, 0.5, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        }
      }
    } else {
      this._drawFallbackRen();
    }
    this._drawRenKatana(); // grip-anchored overlay, or element glow on sprite blade (attack/charge)
    if (r.throwT > 0) { // ninja-star throw: arm whips from wind-back to release
      const tp = 1 - r.throwT / 0.22;
      const ease = 1 - Math.pow(1 - tp, 3);
      const handX = lerp(-14, 64, ease); const handY = lerp(-172, -122, ease);
      ctx.strokeStyle = `rgba(220,240,255,${0.75 * (1 - tp)})`; ctx.lineWidth = 6; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(16, -140, 52, -2.2 + tp * 1.5, -1.2 + tp * 1.5); ctx.stroke();
      ctx.strokeStyle = '#23232e'; ctx.lineWidth = 11;
      ctx.beginPath(); ctx.moveTo(12, -148); ctx.quadraticCurveTo(38, -150, handX, handY); ctx.stroke();
      ctx.strokeStyle = '#c8102e'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(30, -149); ctx.quadraticCurveTo(46, -146, handX - 8, handY + 3); ctx.stroke();
      ctx.fillStyle = '#e8b48f'; ctx.beginPath(); ctx.arc(handX, handY, 6, 0, Math.PI * 2); ctx.fill();
      if (tp < 0.45) { // star still in hand before release
        ctx.save(); ctx.translate(handX + 8, handY - 6); ctx.rotate(tp * 14);
        ctx.fillStyle = '#dfe9f2';
        ctx.beginPath();
        for (let i = 0; i < 4; i++) {
          const a = (i / 4) * Math.PI * 2;
          ctx.lineTo(Math.cos(a - 0.42) * 5, Math.sin(a - 0.42) * 5);
          ctx.lineTo(Math.cos(a) * 14, Math.sin(a) * 14);
          ctx.lineTo(Math.cos(a + 0.42) * 5, Math.sin(a + 0.42) * 5);
        }
        ctx.closePath(); ctx.fill(); ctx.restore();
      }
    }
    // hurt flash tint
    if (r.hurtT > 0 && img) {
      ctx.globalCompositeOperation = 'source-atop';
    }
    ctx.restore();
    ctx.globalAlpha = 1;

    if (r.chargeT > 0) { // steady charge glow (no flicker), grows with power
      const cp = clamp(r.chargeT / 0.75, 0, 1);
      ctx.save();
      ctx.strokeStyle = `rgba(${(this.swordStyle || ELEMENT_STYLE.STEEL).rgb},${0.35 + cp * 0.45})`;
      ctx.lineWidth = 2.5 + cp * 2;
      ctx.beginPath(); ctx.ellipse(r.x, r.y + 4, 52 + cp * 26, 13 + cp * 6, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }
    if (r.blocking) {
      ctx.strokeStyle = 'rgba(159,216,255,0.9)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(r.x + drawFacing * 44, r.y - 104, 62, r.facing > 0 ? -1.15 : Math.PI - 1.15, r.facing > 0 ? 1.15 : Math.PI + 1.15);
      ctx.stroke();
    }
    if (r.attackT > 0) { // slash arc — element colour of the equipped sword
      const total = r.attackKind === 'heavy' ? 0.62 : 0.38;
      const p = 1 - r.attackT / total;
      const st = this.swordStyle || ELEMENT_STYLE.STEEL;
      const radius = 104 + (this.sword?.range || 1.5) * 24 + (r.attackKind === 'heavy' ? 20 : 0);
      const a0 = -1.9 + p * 2.5;
      const start = drawFacing > 0 ? a0 : Math.PI - a0 - 0.95;
      const end = drawFacing > 0 ? a0 + 0.95 : Math.PI - a0;
      // translucent slash sector + ghost arcs + bright leading edge
      ctx.save();
      ctx.fillStyle = `rgba(${st.rgb},${r.attackKind === 'heavy' ? 0.16 : 0.11})`;
      ctx.beginPath(); ctx.moveTo(r.x + drawFacing * 26, r.y - 112);
      ctx.arc(r.x + drawFacing * 26, r.y - 112, radius, start, end); ctx.closePath(); ctx.fill();
      ctx.lineCap = 'round';
      for (const [off, alpha, width] of [[-0.16, 0.3, 3.5], [0, 0.9, r.attackKind === 'heavy' ? 6 : 4.5]]) {
        ctx.strokeStyle = `rgba(${st.rgb},${alpha})`;
        ctx.lineWidth = width;
        ctx.beginPath();
        ctx.arc(r.x + drawFacing * 26, r.y - 112, radius + off * 34,
          start + (drawFacing > 0 ? off : -off), end + (drawFacing > 0 ? off : -off));
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  // Visible katana in Ren's forward hand for idle/run/jump/block/dodge.
  // Local space is facing-flipped, so it flips with him automatically.
  _drawRenKatana() {
    const ctx = this.ctx; const r = this.ren;
    const st0 = this.swordStyle || ELEMENT_STYLE.STEEL;
    // Attack/charge sprites already carry the blade in Ren's fist:
    // no second overlay sword (that was the floating/double blade) —
    // only the equipped element's glow living along the sprite blade.
    if (r.attackT > 0 || r.chargeT > 0) {
      const seg = REN_BLADE_GLOW[this._renFrameKey];
      if (seg) {
        ctx.save(); ctx.lineCap = 'round';
        ctx.strokeStyle = `rgba(${st0.rgb},0.22)`; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.moveTo(seg[0], seg[1]); ctx.lineTo(seg[2], seg[3]); ctx.stroke();
        ctx.strokeStyle = `rgba(${st0.rgb},0.55)`; ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.moveTo(seg[0], seg[1]); ctx.lineTo(seg[2], seg[3]); ctx.stroke();
        ctx.restore();
      }
      return;
    }
    // Grip anchor = the actual fist of the current sprite frame
    // (idle/run/jump/flip/land), so the handle sits IN the fist in
    // both facings (local space is facing-flipped by the caller).
    const grip = REN_GRIP[this._renFrameKey] || REN_GRIP.idle;
    let handX = grip[0]; let handY = grip[1]; let angle = grip[2];
    if (r.blocking) angle = -0.85; // blade raised in guard, same fist
    // The equipped sword itself: blade length follows its range
    // (Tanto 0.8m short -> Odachi 2.6m long), colours from the catalog.
    const sw = this.sword || DEFAULT_SWORD;
    const st = this.swordStyle || ELEMENT_STYLE.STEEL;
    const len = clamp(70 + (sw.range || 1.5) * 36, 92, 172);
    ctx.save(); ctx.translate(handX, handY); ctx.rotate(angle); ctx.lineCap = 'round';
    // element power aura hugging the blade (wide soft under-stroke,
    // no shadowBlur — that was a lag source)
    ctx.strokeStyle = `rgba(${st.rgb},0.20)`; ctx.lineWidth = 13;
    ctx.beginPath(); ctx.moveTo(16, 0); ctx.quadraticCurveTo(len * 0.62, -3, len - 2, -1.4); ctx.stroke();
    ctx.strokeStyle = `rgba(${st.rgb},0.35)`; ctx.lineWidth = 6.5;
    ctx.beginPath(); ctx.moveTo(16, 0); ctx.quadraticCurveTo(len * 0.62, -3, len - 2, -1.4); ctx.stroke();
    // slim tsuka (handle) behind + through the fist, fine diamond wrap
    ctx.strokeStyle = sw.hiltColor || '#1c1a24'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(-24, 0); ctx.lineTo(9, 0); ctx.stroke();
    ctx.strokeStyle = st.deep; ctx.lineWidth = 1.6;
    for (let x = -21; x < 6; x += 6.5) { ctx.beginPath(); ctx.moveTo(x, -2.8); ctx.lineTo(x + 4.5, 2.8); ctx.stroke(); }
    ctx.fillStyle = sw.metalColor || '#d9a441'; ctx.beginPath(); ctx.arc(-26, 0, 3.6, 0, Math.PI * 2); ctx.fill(); // kashira
    // small tsuba (guard)
    ctx.fillStyle = sw.metalColor || '#b8862f'; ctx.beginPath(); ctx.ellipse(11, 0, 2.8, 8.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(20,14,8,0.65)'; ctx.lineWidth = 1.2; ctx.stroke();
    // thin curved blade tinted by element, bright cutting edge
    ctx.fillStyle = this._grad(`renBlade:${sw.id}|${sw.element}|${Math.round(len)}`, (c) => {
      const g = c.createLinearGradient(14, -3, len, 3);
      g.addColorStop(0, st.core); g.addColorStop(0.5, sw.bladeColor || '#b9c9da'); g.addColorStop(1, st.glow);
      return g;
    }); ctx.strokeStyle = 'rgba(24,34,48,0.7)'; ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(14, -3.1);
    ctx.quadraticCurveTo(len * 0.62, -6.5, len, -1.6);   // spine curve to kissaki tip
    ctx.quadraticCurveTo(len * 0.62, 2.2, 14, 3.1);      // cutting edge back
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.95)'; ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.moveTo(18, 2.4); ctx.quadraticCurveTo(len * 0.62, 1.6, len - 5, -1.2); ctx.stroke();
    // Element power living ON the blade: flames rise (FIRE), sparks
    // crackle (LIGHTNING), wisps drift (SHADOW), streaks flow (WIND),
    // dust/leaf flecks (EARTH/WOOD), glints run the edge (STEEL).
    // Deterministic pseudo-random by index+time — cheap, no allocation.
    const tNow = performance.now() / 1000;
    const charging = r.chargeT > 0;
    const pCount = this._quality === 'low' ? (charging ? 10 : 6) : (charging ? 16 : 10);
    for (let i = 0; i < pCount; i++) {
      const seed = Math.sin(i * 127.1 + 311.7) * 43758.5453;
      const frac = seed - Math.floor(seed);
      const cycle = (tNow * (0.55 + frac * 0.7) + frac * 7) % 1; // 0..1 life
      const bx = 20 + frac * (len - 30);
      const fade = Math.sin(cycle * Math.PI);
      if (fade <= 0.03) continue;
      ctx.globalAlpha = fade * (charging ? 0.95 : 0.75);
      if (st.kind === 'flame') {
        const fy = -4 - cycle * 26; const fr = 5.5 * (1 - cycle) + 1.2;
        ctx.fillStyle = cycle < 0.45 ? st.glow : st.deep;
        ctx.beginPath(); ctx.ellipse(bx + Math.sin(tNow * 9 + i) * 2.5, fy, fr * 0.62, fr, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = st.core;
        ctx.beginPath(); ctx.ellipse(bx, fy + 2, fr * 0.3, fr * 0.52, 0, 0, Math.PI * 2); ctx.fill();
      } else if (st.kind === 'spark') {
        ctx.strokeStyle = cycle < 0.5 ? st.core : st.glow; ctx.lineWidth = 1.7;
        const j1 = Math.sin(tNow * 43 + i * 17) * 7; const j2 = Math.cos(tNow * 51 + i * 23) * 7;
        ctx.beginPath(); ctx.moveTo(bx, 0); ctx.lineTo(bx + j1, -8 - cycle * 8); ctx.lineTo(bx + j2, -15 - cycle * 12); ctx.stroke();
      } else if (st.kind === 'wisp') {
        ctx.fillStyle = st.glow;
        ctx.beginPath(); ctx.ellipse(bx + Math.sin(tNow * 2.4 + i * 2.1) * 6, -5 - cycle * 20, 6.5 * (1 - cycle * 0.5), 3.6, 0.4, 0, Math.PI * 2); ctx.fill();
      } else if (st.kind === 'streak') {
        const sx = 18 + ((frac + tNow * 0.85) % 1) * (len - 26);
        ctx.strokeStyle = st.glow; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(sx, -4.5); ctx.quadraticCurveTo(sx + 13, -7.5, sx + 27, -5); ctx.stroke();
      } else { // dust / leaf / glint flecks drifting off the edge
        ctx.fillStyle = st.kind === 'glint' ? st.core : st.glow;
        ctx.beginPath(); ctx.ellipse(bx, -4 - cycle * 15, 2.6, 1.7, cycle * 3, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
    // Fingers wrap OVER the tsuka (drawn last, on top of the handle):
    // four finger segments across the grip + thumb, aligned to the
    // blade axis, so the fist visibly holds the sword.
    for (const fx of [-11, -6, -1, 4]) {
      ctx.fillStyle = '#e8b48f'; ctx.strokeStyle = 'rgba(120,72,44,0.9)'; ctx.lineWidth = 1.1;
      ctx.beginPath(); ctx.ellipse(fx, 0, 2.2, 4.2, 0.18, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    ctx.fillStyle = '#dda87c'; ctx.strokeStyle = 'rgba(120,72,44,0.9)'; ctx.lineWidth = 1.1;
    ctx.beginPath(); ctx.ellipse(7.5, -3.2, 3.8, 2.2, -0.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); // thumb
    ctx.restore();
  }

  _drawFallbackRen() {
    const ctx = this.ctx;
    ctx.fillStyle = '#23232e';
    ctx.fillRect(-26, -150, 52, 96);
    ctx.fillStyle = '#c33';
    ctx.fillRect(-30, -162, 60, 16);
    ctx.fillStyle = '#e8b48f';
    ctx.beginPath(); ctx.arc(0, -176, 21, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#23232e'; ctx.lineWidth = 17; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-12, -58); ctx.lineTo(-30, 0); ctx.moveTo(12, -58); ctx.lineTo(30, 0); ctx.stroke();
  }

  _drawAimLine(e) {
    const ctx = this.ctx;
    const p = clamp(e.stateT / 0.6, 0, 1);
    const aimAng = Math.atan2(e.aimY - (e.y - 138), e.aimX - e.x);
    const sx = e.x + Math.cos(aimAng) * 108; const sy = (e.y - 138) + Math.sin(aimAng) * 108;
    ctx.save();
    ctx.strokeStyle = `rgba(255,70,60,${0.35 + p * 0.55})`;
    ctx.lineWidth = 2 + p * 2.5;
    ctx.setLineDash([12, 10]);
    ctx.lineDashOffset = -performance.now() / 24;
    ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(e.aimX, e.aimY); ctx.stroke();
    ctx.setLineDash([]);
    // target ring closing in as the shot is about to loose
    ctx.strokeStyle = 'rgba(255,215,106,0.95)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(e.aimX, e.aimY, 34 - p * 16, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }

  _drawArrow(a) {
    const ctx = this.ctx;
    const ang = Math.atan2(a.vy, a.vx);
    ctx.save(); ctx.translate(a.x, a.y); ctx.rotate(ang);
    ctx.strokeStyle = '#e8d9b8'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-26, 0); ctx.lineTo(16, 0); ctx.stroke();
    ctx.fillStyle = '#dfe9f2';
    ctx.beginPath(); ctx.moveTo(16, -5); ctx.lineTo(30, 0); ctx.lineTo(16, 5); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#c22e3d';
    ctx.beginPath(); ctx.moveTo(-26, 0); ctx.lineTo(-38, -8); ctx.lineTo(-34, 0); ctx.lineTo(-38, 8); ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  _drawEnemy(e) {
    const ctx = this.ctx;
    const h = e.h;
    const dead = e.state === 'dead';
    if (dead && e.deadT > 1.15) return;
    const u = h / 178;
    const t = performance.now() / 1000;
    const moving = e.state === 'patrol' || e.state === 'chase';
    const swing = moving ? Math.sin(e.walkPhase) : 0;
    const bob = moving ? Math.abs(Math.cos(e.walkPhase)) * 4 * u : Math.sin(t * 2.1 + e.id * 1.7) * 1.7 * u;
    const flash = e.flashT > 0;
    const pat = ATTACK_PATTERNS[e.pattern] || ATTACK_PATTERNS.chop;
    const windDurDraw = pat.combo && e.comboStage === 1 ? 0.28 : pat.wind;
    const windupP = e.state === 'windup' ? clamp(e.stateT / windDurDraw, 0, 1)
      : e.state === 'aim' ? clamp(e.stateT / 0.6, 0, 1)
      : e.state === 'hold' ? 0.45 : 0;
    const isArcher = e.type === 'archer';
    const outfit = ENEMY_OUTFITS[e.outfit ?? (e.id % ENEMY_OUTFITS.length)] || ENEMY_OUTFITS[0];
    const F = (col) => col; // hit feedback is a soft overlay below, not a white-out strobe
    const easeOut = (p) => 1 - Math.pow(1 - p, 3);
    const easeInOut = (p) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
    const sway = Math.sin(t * 3.1 + e.id * 2.3 + (moving ? e.walkPhase * 0.7 : 0)); // cloth tails / cords

    // contact shadow stays on the ground even while the body falls
    ctx.fillStyle = 'rgba(6,3,8,0.46)';
    ctx.beginPath(); ctx.ellipse(e.x, e.y + 10, h * (dead ? 0.42 : 0.31), 12 * u, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(6,3,8,0.28)';
    ctx.beginPath(); ctx.ellipse(e.x, e.y + 10, h * 0.44, 17 * u, 0, 0, Math.PI * 2); ctx.fill();

    ctx.save();
    ctx.translate(e.x, e.y - bob);
    if (dead) {
      ctx.globalAlpha = clamp(1 - e.deadT / 1.15, 0, 1);
      ctx.rotate(e.facing * Math.min(1, e.deadT * 3.2) * 1.32);
    }
    ctx.scale(e.facing, 1);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';

    const cloth = F(outfit.cloth);
    const clothLight = F(outfit.light);
    const clothDark = F(outfit.dark);
    const trouser = F(outfit.trouser);
    const skin = F(outfit.skin || '#dca67e');
    const skinShade = F(outfit.skinShade || '#b97f58');
    const outline = flash ? 'rgba(255,255,255,0.9)' : 'rgba(12,8,8,0.72)';

    const limb = (x1, y1, x2, y2, w1, w2, fill) => {
      const dx = x2 - x1; const dy = y2 - y1; const len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len; const ny = dx / len;
      ctx.fillStyle = fill; ctx.strokeStyle = outline; ctx.lineWidth = 2.2 * u;
      ctx.beginPath();
      ctx.moveTo(x1 + nx * w1, y1 + ny * w1);
      ctx.lineTo(x2 + nx * w2, y2 + ny * w2);
      ctx.quadraticCurveTo(x2, y2 + w2 * 0.5, x2 - nx * w2, y2 - ny * w2);
      ctx.lineTo(x1 - nx * w1, y1 - ny * w1);
      ctx.quadraticCurveTo(x1, y1 - w1 * 0.4, x1 + nx * w1, y1 + ny * w1);
      ctx.closePath(); ctx.fill(); ctx.stroke();
    };
    // forearm guard (tekko) strapped over a forearm segment
    const armGuard = (x1, y1, x2, y2) => {
      const gx1 = x1 + (x2 - x1) * 0.18; const gy1 = y1 + (y2 - y1) * 0.18;
      const gx2 = x1 + (x2 - x1) * 0.82; const gy2 = y1 + (y2 - y1) * 0.82;
      limb(gx1, gy1, gx2, gy2, 9.5 * u, 8 * u, F(outfit.guard || outfit.dark));
      ctx.strokeStyle = F(outfit.accent); ctx.lineWidth = 2.6 * u;
      for (const tt of [0.3, 0.55, 0.8]) {
        const px = x1 + (x2 - x1) * tt; const py = y1 + (y2 - y1) * tt;
        const ang = Math.atan2(y2 - y1, x2 - x1) + Math.PI / 2;
        ctx.beginPath();
        ctx.moveTo(px - Math.cos(ang) * 8 * u, py - Math.sin(ang) * 8 * u);
        ctx.lineTo(px + Math.cos(ang) * 8 * u, py + Math.sin(ang) * 8 * u);
        ctx.stroke();
      }
    };

    // ---- legs: two-segment trousers, criss-cross wraps, varied footwear ----
    for (const side of [-1, 1]) {
      const ph = swing * side;
      const hipX = side * 12 * u; const hipY = -86 * u;
      const kneeX = hipX + ph * 27 * u + 5 * u; const kneeY = -47 * u - Math.max(0, ph) * 13 * u;
      const footX = hipX + ph * 45 * u; const footY = -3 * u - Math.max(0, -ph) * 17 * u;
      limb(hipX, hipY, kneeX, kneeY, 14 * u, 10.5 * u, side < 0 ? clothDark : trouser);
      // trouser cuff trim at the knee
      ctx.strokeStyle = F(outfit.trim); ctx.lineWidth = 3 * u;
      ctx.beginPath(); ctx.moveTo(kneeX - 10 * u, kneeY + 2 * u); ctx.lineTo(kneeX + 10 * u, kneeY - 2 * u); ctx.stroke();
      limb(kneeX, kneeY, footX, footY - 5 * u, 10 * u, 7 * u,
        e.leader ? F('#4a2c34') : (side < 0 ? clothDark : trouser));
      // criss-cross leg wraps (leader: armoured greave with gold bands)
      ctx.strokeStyle = F(e.leader ? '#c7a24d' : outfit.wrap); ctx.lineWidth = (e.leader ? 3.8 : 3.2) * u;
      for (let i = 0; i < 3; i++) {
        const tt = 0.4 + i * 0.2;
        const wx = kneeX + (footX - kneeX) * tt; const wy = kneeY + (footY - 5 * u - kneeY) * tt;
        ctx.beginPath(); ctx.moveTo(wx - 8 * u, wy - 4 * u); ctx.lineTo(wx + 8 * u, wy + 3 * u); ctx.stroke();
        if (!e.leader) { ctx.beginPath(); ctx.moveTo(wx - 8 * u, wy + 3 * u); ctx.lineTo(wx + 8 * u, wy - 4 * u); ctx.stroke(); }
      }
      // footwear: boots / straw sandals / white tabi + sandals
      if (outfit.foot === 'sandal' || outfit.foot === 'tabi') {
        if (outfit.foot === 'tabi') { // white split-toe sock
          ctx.fillStyle = F('#e9e2d2'); ctx.strokeStyle = outline; ctx.lineWidth = 1.8 * u;
          ctx.beginPath();
          ctx.moveTo(footX - 9 * u, footY - 10 * u); ctx.lineTo(footX + 8 * u, footY - 10 * u);
          ctx.quadraticCurveTo(footX + 22 * u, footY - 7 * u, footX + 23 * u, footY - 2 * u);
          ctx.lineTo(footX - 10 * u, footY - 2 * u); ctx.closePath(); ctx.fill(); ctx.stroke();
        } else { // bare foot
          ctx.fillStyle = skin; ctx.strokeStyle = outline; ctx.lineWidth = 1.8 * u;
          ctx.beginPath();
          ctx.moveTo(footX - 9 * u, footY - 9 * u); ctx.lineTo(footX + 7 * u, footY - 9 * u);
          ctx.quadraticCurveTo(footX + 22 * u, footY - 6 * u, footX + 23 * u, footY - 2 * u);
          ctx.lineTo(footX - 10 * u, footY - 2 * u); ctx.closePath(); ctx.fill(); ctx.stroke();
        }
        ctx.fillStyle = F('#a8845a'); // woven sandal sole
        ctx.beginPath(); ctx.roundRect(footX - 12 * u, footY - 3 * u, 38 * u, 4.5 * u, 2 * u); ctx.fill();
        ctx.strokeStyle = F(outfit.accent); ctx.lineWidth = 2.6 * u; // thong straps
        ctx.beginPath(); ctx.moveTo(footX + 16 * u, footY - 3 * u); ctx.lineTo(footX + 2 * u, footY - 11 * u); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(footX + 2 * u, footY - 11 * u); ctx.lineTo(footX - 8 * u, footY - 3 * u); ctx.stroke();
      } else { // boot with toe + coloured top band
        ctx.fillStyle = F('#1d1713'); ctx.strokeStyle = outline; ctx.lineWidth = 2 * u;
        ctx.beginPath();
        ctx.moveTo(footX - 10 * u, footY - 11 * u); ctx.lineTo(footX + 7 * u, footY - 11 * u);
        ctx.quadraticCurveTo(footX + 23 * u, footY - 7 * u, footX + 24 * u, footY);
        ctx.lineTo(footX - 11 * u, footY); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = F(outfit.accent);
        ctx.fillRect(footX - 10 * u, footY - 12 * u, 17 * u, 4 * u);
      }
    }

    if (isArcher) { // quiver with arrows on the back, outfit-coloured
      ctx.save(); ctx.translate(-24 * u, -148 * u); ctx.rotate(0.5);
      ctx.fillStyle = F(outfit.dark); ctx.strokeStyle = outline; ctx.lineWidth = 2.2 * u;
      ctx.beginPath(); ctx.roundRect(-9 * u, 0, 18 * u, 66 * u, 7 * u); ctx.fill(); ctx.stroke();
      ctx.fillStyle = F(outfit.accent); ctx.fillRect(-9 * u, 6 * u, 18 * u, 6 * u);
      ctx.strokeStyle = '#e8d9b8'; ctx.lineWidth = 3 * u;
      for (const qx of [-5, 0, 5]) { ctx.beginPath(); ctx.moveTo(qx * u, 4 * u); ctx.lineTo(qx * u, -20 * u); ctx.stroke();
        ctx.fillStyle = F(outfit.accent); ctx.beginPath(); ctx.moveTo(qx * u, -20 * u); ctx.lineTo((qx - 5) * u, -30 * u); ctx.lineTo((qx + 5) * u, -30 * u); ctx.closePath(); ctx.fill(); }
      ctx.restore();
    }
    // scabbard at the back hip with accent cord
    if (!isArcher) { ctx.save(); ctx.translate(-20 * u, -92 * u); ctx.rotate(0.62);
    ctx.fillStyle = F('#241b18');
    ctx.beginPath(); ctx.roundRect(-6 * u, 0, 12 * u, 74 * u, 6 * u); ctx.fill();
    ctx.fillStyle = F(outfit.accent); ctx.fillRect(-6 * u, 8 * u, 12 * u, 7 * u);
    ctx.fillRect(-6 * u, 58 * u, 12 * u, 5 * u);
    ctx.restore(); }

    // ---- back arm (sleeve + guard + hand), counter-swings while walking ----
    const backSwing = moving ? Math.sin(e.walkPhase + Math.PI) : Math.sin(t * 2.1 + e.id) * 0.25;
    const backHandX = (-34 + backSwing * 15) * u; const backHandY = -94 * u + Math.abs(backSwing) * 4 * u;
    const backElbowX = -27 * u + backSwing * 8 * u; const backElbowY = -116 * u;
    limb(-15 * u, -142 * u, backElbowX, backElbowY, 13 * u, 10 * u, clothDark);
    limb(backElbowX, backElbowY, backHandX, backHandY, 9 * u, 6.5 * u, skinShade);
    armGuard(backElbowX, backElbowY, backHandX, backHandY);
    ctx.fillStyle = skin; ctx.beginPath(); ctx.arc(backHandX, backHandY, 7.5 * u, 0, Math.PI * 2); ctx.fill();

    // ---- torso: layered kimono, woven pattern, double collar, sash ----
    const torsoPath = () => {
      ctx.beginPath();
      ctx.moveTo(-29 * u, -76 * u);
      ctx.quadraticCurveTo(-34 * u, -118 * u, -23 * u, -150 * u);
      ctx.quadraticCurveTo(0, -160 * u, 25 * u, -151 * u);
      ctx.quadraticCurveTo(36 * u, -116 * u, 31 * u, -76 * u);
      ctx.lineTo(15 * u, -64 * u); ctx.lineTo(-2 * u, -78 * u); ctx.lineTo(-16 * u, -64 * u);
      ctx.closePath();
    };
    ctx.fillStyle = this._grad(`torso:${e.outfit}|${u.toFixed(3)}`, (c) => {
      const g = c.createLinearGradient(-30 * u, 0, 34 * u, 0);
      g.addColorStop(0, clothDark); g.addColorStop(0.42, cloth); g.addColorStop(1, clothLight);
      return g;
    }); ctx.strokeStyle = outline; ctx.lineWidth = 2.6 * u;
    torsoPath(); ctx.fill(); ctx.stroke();
    if (!flash) { // woven pattern clipped inside the kimono
      ctx.save(); torsoPath(); ctx.clip();
      ctx.strokeStyle = outfit.trim; ctx.globalAlpha = 0.34; ctx.lineWidth = 2.2 * u;
      ctx.fillStyle = outfit.trim;
      if (outfit.pattern === 'waves') {
        for (let row = 0; row < 5; row++) for (let col = 0; col < 4; col++) {
          ctx.beginPath(); ctx.arc((-30 + col * 20 + (row % 2) * 10) * u, (-138 + row * 16) * u, 10 * u, Math.PI, 0); ctx.stroke();
        }
      } else if (outfit.pattern === 'diamonds') {
        for (let row = 0; row < 4; row++) for (let col = 0; col < 4; col++) {
          const cx = (-26 + col * 19 + (row % 2) * 9) * u; const cy = (-140 + row * 19) * u;
          ctx.beginPath(); ctx.moveTo(cx, cy - 8 * u); ctx.lineTo(cx + 7 * u, cy); ctx.lineTo(cx, cy + 8 * u); ctx.lineTo(cx - 7 * u, cy); ctx.closePath(); ctx.stroke();
        }
      } else if (outfit.pattern === 'stripes') {
        for (let i = -4; i < 7; i++) {
          ctx.beginPath(); ctx.moveTo((i * 15 - 22) * u, -62 * u); ctx.lineTo((i * 15 + 14) * u, -158 * u); ctx.stroke();
        }
      } else if (outfit.pattern === 'checks') {
        for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo((-32 + i * 16) * u, -160 * u); ctx.lineTo((-32 + i * 16) * u, -60 * u); ctx.stroke(); }
        for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(-36 * u, (-152 + i * 16) * u); ctx.lineTo(38 * u, (-152 + i * 16) * u); ctx.stroke(); }
      } else { // sakura dots
        for (let row = 0; row < 4; row++) for (let col = 0; col < 4; col++) {
          const cx = (-24 + col * 19 + (row % 2) * 9) * u; const cy = (-140 + row * 20) * u;
          for (let p = 0; p < 5; p++) {
            const a = (p / 5) * Math.PI * 2;
            ctx.beginPath(); ctx.arc(cx + Math.cos(a) * 4 * u, cy + Math.sin(a) * 4 * u, 3.2 * u, 0, Math.PI * 2); ctx.fill();
          }
        }
      }
      ctx.restore(); ctx.globalAlpha = 1;
    }
    // inner shirt + double layered collar in trim colour
    ctx.fillStyle = F(outfit.inner);
    ctx.beginPath(); ctx.moveTo(-8 * u, -154 * u); ctx.lineTo(13 * u, -152 * u); ctx.lineTo(3 * u, -116 * u); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = F(outfit.dark); ctx.lineWidth = 7 * u;
    ctx.beginPath(); ctx.moveTo(-17 * u, -151 * u); ctx.lineTo(12 * u, -108 * u); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(20 * u, -150 * u); ctx.lineTo(-8 * u, -112 * u); ctx.stroke();
    ctx.strokeStyle = F(outfit.trim); ctx.lineWidth = 3 * u;
    ctx.beginPath(); ctx.moveTo(-19 * u, -149 * u); ctx.lineTo(11 * u, -106 * u); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(22 * u, -148 * u); ctx.lineTo(-7 * u, -110 * u); ctx.stroke();
    // cloth folds
    ctx.strokeStyle = 'rgba(0,0,0,0.30)'; ctx.lineWidth = 3 * u;
    for (const fx of [-19, -7, 17]) { ctx.beginPath(); ctx.moveTo(fx * u, -104 * u); ctx.quadraticCurveTo((fx + 4) * u, -86 * u, fx * u, -70 * u); ctx.stroke(); }
    // hem trim
    ctx.strokeStyle = F(outfit.trim); ctx.lineWidth = 3.4 * u;
    ctx.beginPath(); ctx.moveTo(-28 * u, -74 * u); ctx.lineTo(-16 * u, -64 * u); ctx.lineTo(-2 * u, -78 * u); ctx.lineTo(15 * u, -64 * u); ctx.lineTo(30 * u, -74 * u); ctx.stroke();
    // patterned sash belt + knot + two swaying hanging ends
    ctx.fillStyle = F(outfit.sash);
    ctx.beginPath(); ctx.roundRect(-30 * u, -102 * u, 62 * u, 15 * u, 4 * u); ctx.fill();
    if (!flash) {
      ctx.save(); ctx.beginPath(); ctx.roundRect(-30 * u, -102 * u, 62 * u, 15 * u, 4 * u); ctx.clip();
      ctx.strokeStyle = outfit.accent; ctx.globalAlpha = 0.8; ctx.lineWidth = 3 * u;
      for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo((-34 + i * 13) * u, -86 * u); ctx.lineTo((-26 + i * 13) * u, -104 * u); ctx.stroke(); }
      ctx.restore(); ctx.globalAlpha = 1;
    }
    ctx.fillStyle = F(outfit.accent);
    ctx.beginPath(); ctx.roundRect(8 * u, -101 * u, 15 * u, 13 * u, 3 * u); ctx.fill();
    ctx.strokeStyle = F(outfit.sash); ctx.lineWidth = 6 * u;
    ctx.beginPath(); ctx.moveTo(-24 * u, -90 * u);
    ctx.quadraticCurveTo((-34 + sway * 5) * u, -68 * u, (-27 + sway * 9) * u, -50 * u); ctx.stroke();
    ctx.lineWidth = 4.5 * u;
    ctx.beginPath(); ctx.moveTo(-18 * u, -90 * u);
    ctx.quadraticCurveTo((-24 + sway * 4) * u, -72 * u, (-19 + sway * 7) * u, -58 * u); ctx.stroke();
    if (e.leader) {
      // ornate lamellar armour: chest plates, gold cord, medallion, skirt plates
      for (let row = 0; row < 3; row++) {
        ctx.fillStyle = F(row % 2 ? '#5e2430' : '#74303c');
        ctx.beginPath(); ctx.roundRect((-24 + row * 2) * u, (-146 + row * 15) * u, (52 - row * 4) * u, 12 * u, 4 * u); ctx.fill();
        ctx.strokeStyle = flash ? '#fff' : 'rgba(231,190,105,0.85)'; ctx.lineWidth = 2 * u;
        ctx.beginPath(); ctx.moveTo(-22 * u, (-140 + row * 15) * u); ctx.lineTo(26 * u, (-140 + row * 15) * u); ctx.stroke();
        for (let rivet = 0; rivet < 5; rivet++) {
          ctx.fillStyle = F('#e7be69');
          ctx.beginPath(); ctx.arc((-16 + rivet * 10) * u, (-143 + row * 15) * u, 1.8 * u, 0, Math.PI * 2); ctx.fill();
        }
      }
      ctx.fillStyle = F('#e7be69'); ctx.beginPath(); ctx.arc(2 * u, -126 * u, 7 * u, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = F('#9d2233'); ctx.beginPath(); ctx.arc(2 * u, -126 * u, 3.4 * u, 0, Math.PI * 2); ctx.fill();
      for (let plate = 0; plate < 4; plate++) { // kusazuri skirt plates over the sash
        ctx.fillStyle = F(plate % 2 ? '#5e2430' : '#74303c'); ctx.strokeStyle = outline; ctx.lineWidth = 1.8 * u;
        ctx.beginPath(); ctx.roundRect((-28 + plate * 15) * u, -88 * u, 14 * u, 20 * u, 3 * u); ctx.fill(); ctx.stroke();
        ctx.fillStyle = F('#e7be69'); ctx.fillRect((-28 + plate * 15) * u, -71 * u, 14 * u, 3 * u);
      }
    }

    // ---- weapon arm: eased angles, never stiff snaps ----
    // idle sway + walk swing; windup raises with ease-in-out and a breath
    // of overshoot; strike whips down fast; recover follows through, settles.
    let armAngle;
    let bladeLag = 0; // blade trails the arm, catches up with a flick
    const idleSway = Math.sin(t * 1.9 + e.id * 1.3) * 0.055;
    if (isArcher) {
      const aimA = e.aimAngle ?? 0.35; // v30: arm+bow point at the player
      if (e.state === 'aim') armAngle = lerp(0.3, aimA, easeOut(windupP));
      else if (e.state === 'hold') armAngle = aimA + Math.sin(t * 7 + e.id) * 0.012; // held-draw tremble
      else if (e.state === 'recover') armAngle = aimA - Math.sin(clamp(e.stateT / 0.55, 0, 1) * Math.PI) * 0.14; // recoil lift
      else if (e.state === 'chase') armAngle = lerp(aimA, 0.38, 0.45); // bow lowered but tracking
      else armAngle = 0.35 + (moving ? Math.sin(e.walkPhase) * 0.2 : idleSway);
    } else if (e.state === 'windup') {
      const p = easeInOut(windupP);
      const from = pat.combo && e.comboStage === 1 ? pat.strikeAngle : 0.5;
      armAngle = lerp(from, pat.windAngle, p) - Math.sin(windupP * Math.PI) * 0.06;
      bladeLag = -Math.sin(windupP * Math.PI) * 0.3; // blade drags behind the raise
    } else if (e.state === 'strike') {
      const p = clamp(e.stateT / pat.strike, 0, 1);
      if (pat.spin) {
        armAngle = pat.windAngle + easeInOut(p) * Math.PI * 2; // full 360° whirl
        bladeLag = -0.25 * (1 - p);
      } else {
        armAngle = lerp(pat.windAngle, pat.strikeAngle, p * p * (3 - 2 * p) * 0.35 + Math.pow(p, 2.4) * 0.65);
        bladeLag = -(1 - p) * 0.38 + p * p * 0.1; // whip: lag, then flick past the arm
      }
    } else if (e.state === 'recover') {
      const p = clamp(e.stateT / 0.6, 0, 1);
      armAngle = lerp(pat.strikeAngle, 0.56, easeOut(p)) + Math.sin(p * Math.PI * 2.2) * 0.05 * (1 - p);
      bladeLag = Math.exp(-e.stateT * 5) * 0.22; // follow-through overshoot, settling
    } else {
      armAngle = 0.52 + (moving ? Math.sin(e.walkPhase) * 0.24 : idleSway);
      bladeLag = moving ? -Math.cos(e.walkPhase) * 0.17 : Math.sin(t * 1.9 + e.id * 1.3 - 0.8) * 0.07;
    }
    const shX = 19 * u; const shY = -143 * u + (moving ? Math.abs(Math.cos(e.walkPhase)) * 2 * u : Math.sin(t * 2.1 + e.id) * 1.2 * u);
    const elbowBend = isArcher && (e.state === 'aim' || e.state === 'hold') ? -0.12 : -0.38;
    const elbowX = shX + Math.cos(armAngle + elbowBend) * 34 * u;
    const elbowY = shY + Math.sin(armAngle + elbowBend) * 34 * u;
    const handX = elbowX + Math.cos(armAngle) * 34 * u;
    const handY = elbowY + Math.sin(armAngle) * 34 * u;
    limb(shX, shY, elbowX, elbowY, 14 * u, 10.5 * u, cloth);
    limb(elbowX, elbowY, handX, handY, 9 * u, 6.5 * u, skin);
    armGuard(elbowX, elbowY, handX, handY);
    // layered shoulder guard (leader: three lamellar plates)
    const plates = e.leader ? 3 : 2;
    for (let i = plates - 1; i >= 0; i--) {
      ctx.fillStyle = F(i % 2 ? outfit.dark : (e.leader ? '#74303c' : outfit.guard || outfit.dark));
      ctx.strokeStyle = outline; ctx.lineWidth = 2.2 * u;
      ctx.beginPath(); ctx.ellipse(shX - i * 2 * u, shY - 3 * u + i * 7 * u, (19 - i * 2) * u, 12 * u, -0.35, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = F(outfit.trim); ctx.lineWidth = 2 * u;
      ctx.beginPath(); ctx.arc(shX - i * 2 * u, shY - 3 * u + i * 7 * u, (15 - i * 2) * u, -0.4, 1.1); ctx.stroke();
    }

    if (isArcher) {
      // ---- bow (v30): whole assembly rotated by armAngle so bow,
      //      string, nocked arrow and draw hand all aim at the player
      //      (down from a rooftop, up if Ren is above) — never horizontal.
      const recovering = e.state === 'recover';
      const snapT = recovering ? e.stateT : 9;
      const recoil = recovering ? Math.exp(-snapT * 9) : 0;
      let draw = 0;
      if (e.state === 'aim') draw = easeOut(windupP);
      else if (e.state === 'hold') draw = 0.45 + Math.sin(t * 7 + e.id) * 0.015;
      else if (e.state === 'chase') draw = 0.14;
      else if (recovering) draw = Math.max(0, 0.95 * (1 - snapT / 0.07)); // string slams home
      const flex = draw * 9 * u - recoil * 5 * u; // limbs bend back under draw
      const vibrate = recovering && snapT < 0.4 ? Math.sin(snapT * 115) * 11 * u * Math.exp(-snapT * 16) : 0;
      const pullRelX = -6 * u - flex - draw * 36 * u + vibrate; // string pull, bow-local
      const gripX = handX + Math.cos(armAngle) * 16 * u;
      const gripY = handY + Math.sin(armAngle) * 16 * u;
      ctx.save();
      ctx.translate(gripX, gripY); ctx.rotate(armAngle);
      const bowX = -recoil * 7 * u; const bowY = 0; // recoil back along the arrow line
      const tipTopX = bowX - 6 * u - flex; const tipBotX = bowX - 6 * u - flex;
      const gripCurveX = bowX + 24 * u + draw * 5 * u;
      // bow limbs: tapered wood with pale belly + dark back edge
      ctx.strokeStyle = F('#3f2a18'); ctx.lineWidth = 8 * u; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(tipTopX, bowY - 74 * u);
      ctx.quadraticCurveTo(bowX + 30 * u, bowY - 34 * u, gripCurveX, bowY);
      ctx.quadraticCurveTo(bowX + 30 * u, bowY + 34 * u, tipBotX, bowY + 74 * u);
      ctx.stroke();
      ctx.strokeStyle = F('#7a532e'); ctx.lineWidth = 4.6 * u;
      ctx.beginPath();
      ctx.moveTo(tipTopX, bowY - 74 * u);
      ctx.quadraticCurveTo(bowX + 31 * u, bowY - 34 * u, gripCurveX + 1 * u, bowY);
      ctx.quadraticCurveTo(bowX + 31 * u, bowY + 34 * u, tipBotX, bowY + 74 * u);
      ctx.stroke();
      ctx.strokeStyle = F(outfit.accent); ctx.lineWidth = 3 * u; // wrapped grip + limb bands
      ctx.beginPath(); ctx.moveTo(gripCurveX - 2 * u, bowY - 13 * u); ctx.lineTo(gripCurveX - 2 * u, bowY + 13 * u); ctx.stroke();
      for (const ly of [-52, 52]) { ctx.beginPath(); ctx.moveTo(bowX + 12 * u, bowY + ly * u - 5 * u); ctx.lineTo(bowX + 18 * u, bowY + ly * u + 5 * u); ctx.stroke(); }
      // string: pulled to the draw hand; after release it vibrates around rest
      const pullX = bowX + pullRelX;
      ctx.strokeStyle = flash ? '#fff' : 'rgba(240,230,210,0.95)'; ctx.lineWidth = 2.4 * u;
      ctx.beginPath();
      ctx.moveTo(tipTopX, bowY - 74 * u); ctx.lineTo(pullX, bowY); ctx.lineTo(tipBotX, bowY + 74 * u);
      ctx.stroke();
      if (e.state === 'aim' || e.state === 'hold' || e.state === 'chase') { // nocked arrow, along aim line
        ctx.strokeStyle = '#e8d9b8'; ctx.lineWidth = 4 * u;
        ctx.beginPath(); ctx.moveTo(pullX, bowY); ctx.lineTo(bowX + 46 * u, bowY); ctx.stroke();
        ctx.fillStyle = draw > 0.75 ? '#ffd76a' : '#dfe9f2';
        if (draw > 0.4) { ctx.fillStyle = `rgba(255,205,80,${0.35 * draw})`; ctx.beginPath(); ctx.arc(bowX + 52 * u, bowY, 16 * u, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#ffd76a'; }
        ctx.beginPath(); ctx.moveTo(bowX + 46 * u, bowY - 5 * u); ctx.lineTo(bowX + 62 * u, bowY); ctx.lineTo(bowX + 46 * u, bowY + 5 * u); ctx.closePath(); ctx.fill();
        ctx.fillStyle = F(outfit.accent);
        ctx.beginPath(); ctx.moveTo(pullX, bowY); ctx.lineTo(pullX - 12 * u, bowY - 8 * u); ctx.lineTo(pullX - 8 * u, bowY); ctx.lineTo(pullX - 12 * u, bowY + 8 * u); ctx.closePath(); ctx.fill();
      }
      // gripping fingers wrapped on the bow grip (rotates with the bow)
      ctx.fillStyle = skin; ctx.strokeStyle = outline; ctx.lineWidth = 1.8 * u;
      ctx.beginPath(); ctx.ellipse(-8 * u, 0, 6.5 * u, 5.5 * u, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = skinShade; ctx.lineWidth = 2 * u;
      for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.arc(-8 * u, i * 4.5 * u, 5 * u, -1.1, 1.1); ctx.stroke(); }
      ctx.restore();
      // draw arm: hand rides the string on the aim line, snaps to cheek on release
      const pullWorldX = gripX + Math.cos(armAngle) * (pullRelX + 4 * u);
      const pullWorldY = gripY + Math.sin(armAngle) * (pullRelX + 4 * u);
      let drawHandX; let drawHandY;
      if (e.state === 'aim' || e.state === 'hold' || e.state === 'chase') {
        drawHandX = pullWorldX; drawHandY = pullWorldY;
      } else if (recovering) {
        const p = easeOut(clamp(snapT / 0.22, 0, 1));
        drawHandX = lerp(pullWorldX, -4 * u, p); drawHandY = lerp(pullWorldY, -148 * u, p);
      } else {
        drawHandX = backHandX; drawHandY = backHandY;
      }
      if (e.state !== 'patrol') {
        const dShX = 6 * u; const dShY = -140 * u;
        const dElX = (dShX + drawHandX) / 2 - 6 * u; const dElY = (dShY + drawHandY) / 2 + 16 * u;
        limb(dShX, dShY, dElX, dElY, 11 * u, 9 * u, cloth);
        limb(dElX, dElY, drawHandX, drawHandY, 8 * u, 6 * u, skin);
        ctx.fillStyle = skin; ctx.strokeStyle = outline; ctx.lineWidth = 1.8 * u;
        ctx.beginPath(); ctx.arc(drawHandX, drawHandY, 7.5 * u, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
    } else {
      // ---- katana: blade follows the arm with lag; ghost trail on strike ----
      let bladeA = armAngle - 0.42 + bladeLag;
      if (pat.bladeWind !== undefined && e.state === 'windup') bladeA = lerp(-0.1, pat.bladeWind, easeInOut(windupP));
      if (pat.bladeStrike !== undefined && e.state === 'strike') bladeA = pat.bladeStrike;
      if (pat.bladeStrike !== undefined && e.state === 'recover') bladeA = lerp(pat.bladeStrike, 0.14, easeOut(clamp(e.stateT / 0.6, 0, 1)));
      const bladeLen = (e.leader ? 106 : e.type==='spearman' ? 150 : 96) * u;
      const tipX = handX + Math.cos(bladeA) * bladeLen;
      const tipY = handY + Math.sin(bladeA) * bladeLen;
      const drawBlade = (ang, alpha, width, glow) => {
        // Blade-local space: gradient cached per length/flash instead
        // of recreated along the moving hand->tip line every frame.
        ctx.save(); ctx.globalAlpha = alpha;
        ctx.translate(handX, handY); ctx.rotate(ang);
        if (glow) { // cheap glow: wide translucent under-stroke, no shadowBlur
          ctx.strokeStyle = glow; ctx.globalAlpha = alpha * 0.35; ctx.lineWidth = width * 2.6;
          ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(bladeLen, 0); ctx.stroke();
          ctx.globalAlpha = alpha;
        }
        ctx.strokeStyle = this._grad(`enemyBlade:${Math.round(bladeLen)}|${flash ? 1 : 0}`, (c) => {
          const g = c.createLinearGradient(0, 0, bladeLen, 0);
          g.addColorStop(0, flash ? '#fff' : '#9fb2c4'); g.addColorStop(0.6, '#e8f1f8'); g.addColorStop(1, '#ffffff');
          return g;
        });
        ctx.lineWidth = width;
        ctx.beginPath(); ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(Math.cos(-0.13) * bladeLen * 0.6, Math.sin(-0.13) * bladeLen * 0.6, bladeLen, 0);
        ctx.stroke();
        ctx.restore();
      };
      if (e.state === 'windup') { // pattern-coloured arc tracing the raise
        ctx.strokeStyle = pat.color; ctx.globalAlpha = 0.2 + windupP * 0.4; ctx.lineWidth = 10 * u;
        ctx.beginPath(); ctx.arc(handX, handY, bladeLen * 0.92, 0.08, bladeA, true); ctx.stroke();
        ctx.globalAlpha = 1;
        drawBlade(bladeA, 1, 4 * u, pat.color);
      } else if (e.state === 'strike') {
        const p = clamp(e.stateT / pat.strike, 0, 1);
        // swept sector + ghost blades trailing the whip / whirl
        ctx.fillStyle = pat.color; ctx.globalAlpha = 0.11 * (1 - p * 0.5);
        ctx.beginPath(); ctx.moveTo(handX, handY);
        ctx.arc(handX, handY, bladeLen, pat.windAngle - 0.42, bladeA, pat.spin); ctx.closePath(); ctx.fill();
        ctx.globalAlpha = 1;
        for (let g = 1; g >= 1; g--) {
          const gp = clamp(p - g * 0.16, 0, 1);
          const gArm = pat.spin
            ? pat.windAngle + easeInOut(gp) * Math.PI * 2
            : lerp(pat.windAngle, pat.strikeAngle, gp * gp * (3 - 2 * gp) * 0.35 + Math.pow(gp, 2.4) * 0.65);
          drawBlade((pat.bladeStrike !== undefined ? pat.bladeStrike : gArm - 0.42 - (1 - gp) * 0.38) - g * 0.05, 0.16 + (3 - g) * 0.13, 5.5 * u, null);
        }
        drawBlade(bladeA, 1, 4 * u, 'rgba(255,170,110,0.8)');
        ctx.strokeStyle = 'rgba(255,230,210,0.9)'; ctx.lineWidth = 3.5 * u;
        ctx.beginPath(); ctx.arc(handX, handY, bladeLen, bladeA - 0.9, bladeA); ctx.stroke();
      } else {
        drawBlade(bladeA, 1, 4 * u, null);
        ctx.strokeStyle = 'rgba(255,255,255,0.95)'; ctx.lineWidth = 2.2 * u; // edge highlight
        ctx.beginPath(); ctx.moveTo(handX, handY - 2 * u);
        ctx.quadraticCurveTo(handX + Math.cos(bladeA - 0.13) * bladeLen * 0.6, handY + Math.sin(bladeA - 0.13) * bladeLen * 0.6 - 2 * u, tipX, tipY);
        ctx.stroke();
      }
      // wrapped grip behind the hand, guard, pommel — all on the blade axis
      ctx.strokeStyle = F('#2a2019'); ctx.lineWidth = 5.5 * u;
      ctx.beginPath();
      ctx.moveTo(handX - Math.cos(bladeA) * 22 * u, handY - Math.sin(bladeA) * 22 * u);
      ctx.lineTo(handX + Math.cos(bladeA) * 3 * u, handY + Math.sin(bladeA) * 3 * u);
      ctx.stroke();
      ctx.strokeStyle = F(outfit.accent); ctx.lineWidth = 2.4 * u; // diamond wrap in outfit colour
      for (let i = 1; i <= 3; i++) {
        const gx = handX - Math.cos(bladeA) * i * 6.5 * u; const gy = handY - Math.sin(bladeA) * i * 6.5 * u;
        const px = Math.cos(bladeA + Math.PI / 2) * 4.5 * u; const py = Math.sin(bladeA + Math.PI / 2) * 4.5 * u;
        ctx.beginPath(); ctx.moveTo(gx - px, gy - py); ctx.lineTo(gx + px, gy + py); ctx.stroke();
      }
      ctx.fillStyle = F(e.leader ? '#c7a24d' : '#8c6a35');
      ctx.beginPath(); ctx.ellipse(handX + Math.cos(bladeA) * 5 * u, handY + Math.sin(bladeA) * 5 * u, 5 * u, 11 * u, bladeA, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(handX - Math.cos(bladeA) * 23 * u, handY - Math.sin(bladeA) * 23 * u, 4.5 * u, 0, Math.PI * 2); ctx.fill();
      // gripping fingers wrapped around the handle, aligned to its axis
      ctx.save(); ctx.translate(handX - Math.cos(bladeA) * 6 * u, handY - Math.sin(bladeA) * 6 * u); ctx.rotate(bladeA);
      ctx.fillStyle = skin; ctx.strokeStyle = outline; ctx.lineWidth = 1.8 * u;
      ctx.beginPath(); ctx.ellipse(0, 0, 7 * u, 5.8 * u, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = skinShade; ctx.lineWidth = 2.2 * u;
      for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(i * 5 * u, -7 * u); ctx.quadraticCurveTo(i * 5 * u + 3 * u, 0, i * 5 * u, 7 * u); ctx.stroke(); }
      ctx.restore();
    }

    // ---- neck, face in profile, hair, headwear variation ----
    ctx.fillStyle = skinShade; ctx.fillRect(-3 * u, -158 * u, 13 * u, 15 * u);
    ctx.fillStyle = skin; ctx.strokeStyle = outline; ctx.lineWidth = 2.2 * u;
    ctx.beginPath();
    ctx.moveTo(-13 * u, -184 * u);
    ctx.quadraticCurveTo(12 * u, -192 * u, 17 * u, -174 * u);   // forehead
    ctx.lineTo(23 * u, -166 * u);                               // nose
    ctx.lineTo(16 * u, -162 * u);
    ctx.quadraticCurveTo(20 * u, -156 * u, 15 * u, -152 * u);   // lips
    ctx.quadraticCurveTo(17 * u, -145 * u, 9 * u, -142 * u);    // chin/jaw
    ctx.quadraticCurveTo(-8 * u, -140 * u, -13 * u, -152 * u);
    ctx.quadraticCurveTo(-18 * u, -170 * u, -13 * u, -184 * u);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = skinShade; ctx.beginPath(); ctx.arc(-4 * u, -164 * u, 4.6 * u, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = F('#17110e');
    ctx.beginPath(); ctx.ellipse(10 * u, -169 * u, 3.4 * u, 2.2 * u, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = F('#241a14'); ctx.lineWidth = 3.4 * u;
    ctx.beginPath(); ctx.moveTo(4 * u, -176 * u); ctx.lineTo(15 * u, -174 * u); ctx.stroke(); // stern brow
    ctx.lineWidth = 2.4 * u;
    ctx.beginPath(); ctx.moveTo(10 * u, -151 * u); ctx.lineTo(16 * u, -151 * u); ctx.stroke();
    ctx.fillStyle = 'rgba(40,28,22,0.5)';
    ctx.beginPath(); ctx.ellipse(6 * u, -146 * u, 10 * u, 5.5 * u, 0.25, 0, Math.PI); ctx.fill();
    // hair mass at the back of the head
    ctx.fillStyle = F('#1c1512');
    ctx.beginPath(); ctx.ellipse(-8 * u, -178 * u, 10 * u, 13 * u, 0.25, 0, Math.PI * 2); ctx.fill();

    if (outfit.head === 'headband') {
      // topknot + knotted headband with swaying tails
      ctx.fillStyle = F('#1c1512');
      ctx.beginPath(); ctx.ellipse(-2 * u, -193 * u, 8 * u, 6 * u, -0.3, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(3 * u, -198 * u, 4.5 * u, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = F(outfit.accent); ctx.strokeStyle = outline; ctx.lineWidth = 1.8 * u;
      ctx.beginPath(); ctx.roundRect(-16 * u, -188 * u, 36 * u, 10 * u, 4 * u); ctx.fill(); ctx.stroke();
      ctx.fillStyle = F(outfit.inner);
      ctx.beginPath(); ctx.arc(4 * u, -183 * u, 3.4 * u, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = F(outfit.accent); ctx.lineWidth = 5 * u;
      ctx.beginPath(); ctx.moveTo(-15 * u, -184 * u);
      ctx.quadraticCurveTo((-30 + sway * 4) * u, -168 * u, (-26 + sway * 8) * u, -146 * u); ctx.stroke();
      ctx.lineWidth = 4 * u;
      ctx.beginPath(); ctx.moveTo(-15 * u, -180 * u);
      ctx.quadraticCurveTo((-26 + sway * 3) * u, -162 * u, (-20 + sway * 6) * u, -144 * u); ctx.stroke();
    } else if (outfit.head === 'hood') {
      // cloth hood/wrap framing the face, knot at the side
      ctx.fillStyle = F(outfit.dark); ctx.strokeStyle = outline; ctx.lineWidth = 2.2 * u;
      ctx.beginPath();
      ctx.moveTo(-20 * u, -150 * u);
      ctx.quadraticCurveTo(-24 * u, -196 * u, 2 * u, -200 * u);
      ctx.quadraticCurveTo(24 * u, -198 * u, 22 * u, -176 * u);
      ctx.quadraticCurveTo(14 * u, -190 * u, -2 * u, -190 * u);
      ctx.quadraticCurveTo(-14 * u, -188 * u, -13 * u, -152 * u);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = F(outfit.trim); ctx.lineWidth = 3 * u;
      ctx.beginPath(); ctx.moveTo(20 * u, -178 * u); ctx.quadraticCurveTo(10 * u, -192 * u, -4 * u, -192 * u); ctx.stroke();
      ctx.fillStyle = F(outfit.accent);
      ctx.beginPath(); ctx.arc(-16 * u, -158 * u, 5 * u, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = F(outfit.accent); ctx.lineWidth = 4 * u;
      ctx.beginPath(); ctx.moveTo(-16 * u, -154 * u);
      ctx.quadraticCurveTo((-24 + sway * 4) * u, -138 * u, (-20 + sway * 7) * u, -124 * u); ctx.stroke();
    } else {
      // woven kasa hat with rim shadow, ring weave, chin cord
      ctx.fillStyle = this._grad(`hat:${e.outfit}|${u.toFixed(3)}`, (c) => {
        const g = c.createLinearGradient(0, -205 * u, 0, -168 * u);
        g.addColorStop(0, F(outfit.hat || '#c8a869'));
        g.addColorStop(1, F(outfit.hatDark || '#8f713f'));
        return g;
      }); ctx.strokeStyle = outline; ctx.lineWidth = 2.4 * u;
      ctx.beginPath();
      ctx.moveTo(-48 * u, -174 * u);
      ctx.quadraticCurveTo(-18 * u, -202 * u, 4 * u, -207 * u);
      ctx.quadraticCurveTo(30 * u, -202 * u, 56 * u, -174 * u);
      ctx.quadraticCurveTo(4 * u, -160 * u, -48 * u, -174 * u);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = 'rgba(90,62,30,0.55)'; ctx.lineWidth = 2 * u;
      for (const rr of [0.38, 0.62, 0.86]) {
        ctx.beginPath();
        ctx.moveTo((-48 + 52 * (1 - rr)) * u, (-174 - 30 * rr + 8) * u);
        ctx.quadraticCurveTo(4 * u, (-207 + 34 * (1 - rr)) * u, (56 - 52 * (1 - rr)) * u, (-174 - 30 * rr + 8) * u);
        ctx.stroke();
      }
      ctx.strokeStyle = F(outfit.accent); ctx.lineWidth = 3.4 * u; // hat band in outfit colour
      ctx.beginPath(); ctx.moveTo(-30 * u, -186 * u); ctx.quadraticCurveTo(4 * u, -196 * u, 38 * u, -186 * u); ctx.stroke();
      ctx.strokeStyle = 'rgba(30,20,14,0.65)'; ctx.lineWidth = 3.4 * u; // chin cord
      ctx.beginPath(); ctx.moveTo(-14 * u, -172 * u); ctx.quadraticCurveTo(2 * u, -148 * u, 13 * u, -160 * u); ctx.stroke();
      if (e.leader) { // red/gold plume + gold crest disc
        ctx.strokeStyle = '#c22e3d'; ctx.lineWidth = 8 * u;
        ctx.beginPath(); ctx.moveTo(2 * u, -205 * u);
        ctx.quadraticCurveTo((-38 + sway * 3) * u, -232 * u, (-68 + sway * 6) * u, -205 * u); ctx.stroke();
        ctx.strokeStyle = '#e7be69'; ctx.lineWidth = 3.4 * u;
        ctx.beginPath(); ctx.moveTo(2 * u, -205 * u);
        ctx.quadraticCurveTo((-34 + sway * 3) * u, -224 * u, (-60 + sway * 5) * u, -203 * u); ctx.stroke();
        ctx.fillStyle = F('#e7be69'); ctx.strokeStyle = outline; ctx.lineWidth = 1.8 * u;
        ctx.beginPath(); ctx.arc(4 * u, -203 * u, 7 * u, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = F('#9d2233'); ctx.beginPath(); ctx.arc(4 * u, -203 * u, 3 * u, 0, Math.PI * 2); ctx.fill();
      }
    }
    if (flash && !dead) { // soft hit tint, fades out — no strobe
      ctx.fillStyle = `rgba(255,240,220,${0.28 * clamp(e.flashT / 0.08, 0, 1)})`;
      ctx.beginPath(); ctx.ellipse(0, -100 * u, 46 * u, 104 * u, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();

    if (!dead) {
      if (e.state === 'windup' || e.state === 'aim') {
        const pulse = 1 + Math.sin(performance.now() / 150) * 0.07;
        ctx.save(); ctx.translate(e.x, e.y - h - 66 * u); ctx.scale(pulse, pulse);
        ctx.fillStyle = 'rgba(120,18,24,0.92)';
        ctx.beginPath(); ctx.arc(0, 0, 21 * u, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#ffd76a'; ctx.lineWidth = 3 * u; ctx.stroke();
        ctx.fillStyle = '#ffe9a8';
        ctx.font = `900 ${34 * u}px Georgia, serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        // distinct icon per sword pattern: ↓ chop ↔ sweep → thrust ⟳ spin ✕ combo
        ctx.fillText(e.state === 'windup' ? pat.icon : '!', 0, 2 * u);
        ctx.restore();
        // windup progress arc: exactly how long until the strike lands
        ctx.strokeStyle = e.state === 'windup' ? pat.color : 'rgba(255,207,77,0.95)'; ctx.lineWidth = 5 * u; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.arc(e.x, e.y - h - 66 * u, 29 * u, -Math.PI / 2, -Math.PI / 2 + windupP * Math.PI * 2); ctx.stroke();
      }
      if (e.leader && this._leaderShielded()) {
        const t = performance.now() / 1000;
        ctx.save();
        // refined shield: faint membrane + two thin counter-rotating arcs
        ctx.fillStyle = 'rgba(110,185,255,0.07)';
        ctx.beginPath(); ctx.ellipse(e.x, e.y - h * 0.52, 88, h * 0.60, 0, 0, Math.PI * 2); ctx.fill();
        ctx.lineCap = 'round';
        ctx.strokeStyle = `rgba(160,220,255,${0.55 + Math.sin(t * 3) * 0.15})`;
        ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.ellipse(e.x, e.y - h * 0.52, 88, h * 0.60, 0, t * 0.7, t * 0.7 + Math.PI * 1.25); ctx.stroke();
        ctx.strokeStyle = 'rgba(240,214,140,0.55)'; ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.ellipse(e.x, e.y - h * 0.52, 96, h * 0.65, 0, -t * 0.5, -t * 0.5 + Math.PI * 0.8); ctx.stroke();
        // elegant SEALED pill above the leader name (no emoji, no overlap)
        const ly = e.y - h - 88;
        ctx.font = '700 17px Georgia, serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        const lw = ctx.measureText('S E A L E D').width + 34;
        ctx.fillStyle = 'rgba(8,14,30,0.82)';
        ctx.beginPath(); ctx.roundRect(e.x - lw / 2, ly - 14, lw, 28, 14); ctx.fill();
        ctx.strokeStyle = 'rgba(190,228,255,0.8)'; ctx.lineWidth = 1.6; ctx.stroke();
        ctx.fillStyle = '#d8f0ff';
        ctx.fillText('S E A L E D', e.x, ly + 1);
        ctx.restore();
      }
      if (e.hp < e.maxHp || e.leader || e.type === 'archer' || e.type === 'spearman') {
        const w = e.leader ? 156 : 96;
        const bx = e.x - w / 2; const by = e.y - h - 36;
        ctx.fillStyle = 'rgba(8,5,8,0.78)';
        ctx.beginPath(); ctx.roundRect(bx - 3, by - 3, w + 6, 15, 4); ctx.fill();
        ctx.fillStyle = '#5c1f24'; ctx.fillRect(bx, by, w, 9);
        ctx.fillStyle = e.leader ? '#ff5a4d' : '#e8453c';
        ctx.fillRect(bx, by, w * clamp(e.hp / e.maxHp, 0, 1), 9);
        ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(bx, by, w * clamp(e.hp / e.maxHp, 0, 1), 3);
        if (e.type === 'archer') {
          ctx.fillStyle = '#f3d9a4'; ctx.font = '700 17px Georgia, serif'; ctx.textAlign = 'center';
          ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(10,6,8,0.85)';
          ctx.strokeText('ARCHER', e.x, by - 9);
          ctx.fillText('ARCHER', e.x, by - 9);
        }
        if (e.type === 'spearman') {
          ctx.fillStyle = '#bfe6ff'; ctx.font = '700 17px Georgia, serif'; ctx.textAlign = 'center';
          ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(10,6,8,0.85)';
          ctx.strokeText('SPEARMAN', e.x, by - 9); ctx.fillText('SPEARMAN', e.x, by - 9);
        }
        if (e.leader) {
          ctx.fillStyle = '#f3d9a4'; ctx.font = '700 21px Georgia, serif'; ctx.textAlign = 'center';
          ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(10,6,8,0.85)';
          ctx.strokeText(this.cfg.leaderName.toUpperCase(), e.x, by - 11);
          ctx.fillText(this.cfg.leaderName.toUpperCase(), e.x, by - 11);
        }
      }
    }
  }

}
