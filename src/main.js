// SHADOWBORN — 2D. Menu/armory UI + Map 1 (Sakura Village) side-scroller.
// NOTE: the old 3D world (Environment/RenController/EnemyManager/
// ThirdPersonCamera/CombatSystem/MissionManager/InputManager) is disconnected
// and no longer imported. Those files remain in src/ as dead code for now;
// Continue/New Game can never load the 3D "Village of Ash" scene.
import './style.css';
import { SaveSystem } from './core/SaveSystem.js';
import { AudioEngine } from './core/AudioEngine.js';
import { getSwordById, getSwordStatsAtLevel, isSwordLocked } from './systems/SwordCatalog.js';
import { UIManager } from './ui/UIManager.js';
import { LoadingEffects } from './ui/LoadingEffects.js';
import { DragonLoader3D } from './ui/DragonLoader3D.js';
import { Map1, LEVEL2_CFG } from './game2d/Map1.js';
import { Prologue, PROLOGUE_SEEN_KEY } from './game2d/Prologue.js';

const root = document.getElementById('game-root');
const audio = new AudioEngine();
const ui = new UIManager(root);
const loadingFx = new LoadingEffects(document.getElementById('loading-fx-canvas'), 'main');
const forgeFx = new LoadingEffects(document.getElementById('forge-fx-canvas'), 'forge');
const dragonLoader = new DragonLoader3D(document.getElementById('dragon-canvas'));

let gameState = 'main';
let settingsReturnTo = 'main';
let settings = SaveSystem.loadSettings();
let armory = SaveSystem.loadArmory();

function equippedDamageBonus() {
  const sw = getSwordById(armory.equippedSword);
  const lv = (armory.swordLevels && armory.swordLevels[sw.id]) || 1;
  const st = getSwordStatsAtLevel(sw, lv);
  return Math.max(0, Math.round((st.damage - 20) / 4));
}

// The sword Ren actually carries into the level. Read fresh from the
// armory on every level start, so changing the equipped sword in the
// armory and then entering Map 1 shows the new blade in Ren's hand
// (length by range, element glow/power on the blade, HUD name).
function equippedSwordInfo() {
  const sw = getSwordById(armory.equippedSword);
  const lv = (armory.swordLevels && armory.swordLevels[sw.id]) || 1;
  const st = getSwordStatsAtLevel(sw, lv);
  const hex = (n, fallback) => (typeof n === 'number'
    ? `#${n.toString(16).padStart(6, '0')}` : fallback);
  return {
    id: sw.id,
    name: sw.name,
    jpName: sw.jpName || '',
    element: sw.element || 'STEEL',
    weaponType: sw.weaponType || 'Katana',
    rarity: sw.rarity || 'Common',
    level: lv,
    range: st.range,
    damage: st.damage,
    attackSpeed: st.attackSpeed,
    abilityName: sw.abilityName || '',
    abilityEffect: sw.abilityEffect || '',
    bladeColor: hex(sw.bladeColor, '#dbe6f5'),
    hiltColor: hex(sw.hiltColor, '#1c1a24'),
    metalColor: hex(sw.metalColor, '#b8862f'),
    scaleLength: sw.scaleLength || 1,
  };
}

const prologue = new Prologue(root);
function makeLevel(levelCfg, missionIndex) { return new Map1(root, { level: levelCfg,
  audio,
  onExit: () => {
    audio.setAmbienceActive(false);
    ui.setContinueEnabled(SaveSystem.hasSave());
    gameState = 'main';
    ui.showScreen('main');
  },
  onCheckpoint: (save) => {
    SaveSystem.saveProgress({ missionIndex, ...save });
    ui.setContinueEnabled(true);
  },
  onComplete: (stats) => {
    armory.koban += stats.koban;
    armory.materials.steel += 3;
    armory.materials.wood += 2;
    armory.materials.spirit += 1;
    SaveSystem.saveArmory(armory);
    SaveSystem.saveUnlockedLevel(Math.max(missionIndex + 1, SaveSystem.loadUnlockedLevel()));
    SaveSystem.clearProgress();
    ui.setContinueEnabled(false);
    audio.setAmbienceActive(false);
    gameState = 'levelmap';
    ui.showScreen('levelmap');
    renderLevelMap();
  },
}); }
const map1 = makeLevel(null, 0);
const map2 = makeLevel(LEVEL2_CFG, 1);

function startMap1(save = null) { startLevel(0, save); }
function startLevel(idx, save = null) {
  audio.init();
  gameState = 'playing';
  ui.showScreen('none'); // hide menu + old 3D HUD; Map1 draws its own HUD
  audio.setAmbienceActive(true);
  (idx === 1 ? map2 : map1).start({
    checkpointX: save?.checkpointX ?? 240,
    health: save?.health ?? 100,
    sakura: save?.sakura ?? 0,
    damageBonus: equippedDamageBonus(),
    sword: equippedSwordInfo(),
    koban: armory.koban,
  });
}

function renderLevelMap() {
  const unlockedLevel = SaveSystem.loadUnlockedLevel();
  ui.renderLevelMap(unlockedLevel, (levelIdx) => {
    if (levelIdx === 0 || levelIdx === 1) {
      startLevel(levelIdx);
    } else {
      ui.showDialogue('SHADOWBORN', 'This chapter is still being forged. Levels 1–2 are ready to play.');
      setTimeout(() => ui.hideDialogue(), 2800);
    }
  });
}

function applySettings(next) {
  settings = { ...settings, ...next };
  SaveSystem.saveSettings(settings);
  audio.setSoundEnabled(settings.soundEnabled !== false);
  audio.setVolume(settings.masterVolume);
  audio.setMusicEnabled(settings.musicEnabled !== false);
  audio.setMusicVolume(settings.musicVolume ?? 0.75);
  audio.setSfxEnabled(settings.sfxEnabled !== false);
  audio.setSfxVolume(settings.sfxVolume ?? 0.85);
}

const LOADING_TIPS = [
  '"A/D move · Shift run · Space jump, Space again mid-air to frontflip — Ren returns home."',
  '"Press J for a light slash, K for a heavy strike."',
  '"Tap L to dodge through an attack. Hold L to block."',
  '"Watch the bandit raise his blade — that is your moment to dodge."',
  '"Golden Sakura hide on the rooftops. Jump to reach them."',
];

const MAIN_LOADING_DURATION_MS = 5000;

function runLoadingSequence(steps, onComplete, durationMs = 600) {
  gameState = 'loading';
  ui.showScreen('loading');
  // v37 animated loading video carries the motion; no dragon/fx overlay.
  audio.playLoadingTheme(durationMs / 1000);
  const tip = LOADING_TIPS[Math.floor(Math.random() * LOADING_TIPS.length)];
  ui.setLoadingProgress(0, steps[0].label, tip);
  const startTime = performance.now();
  let nextStepIdx = 0;
  const tick = (now) => {
    const progress = Math.min(1, (now - startTime) / durationMs);
    const percent = progress * 100;
    while (nextStepIdx < steps.length && percent >= steps[nextStepIdx].percent - 20) {
      steps[nextStepIdx].action?.();
      ui.setLoadingProgress(percent, steps[nextStepIdx].label);
      nextStepIdx++;
    }
    ui.setLoadingProgress(percent, steps[Math.min(nextStepIdx, steps.length - 1)]?.label);
    if (progress < 1) {
      requestAnimationFrame(tick);
    } else {
      audio.stopLoadingTheme();
      onComplete();
    }
  };
  requestAnimationFrame(tick);
}

// v39: dragon intro — plays once after the main loading theme and
// before the dashboard. Full-screen with sound; browsers block
// unmuted autoplay without a gesture, so fall back to muted playback
// with an Unmute button. Click or any key skips to the dashboard.
const dragonIntro = document.createElement('div');
dragonIntro.className = 'dragon-intro hidden';
dragonIntro.innerHTML = `
  <video class="dragon-intro-video" src="/dragon-intro.mp4"
    poster="/dragon-intro-poster.png" playsinline preload="auto"
    aria-label="Shadowborn dragon intro"></video>
  <button type="button" class="dragon-intro-unmute hidden">🔊 Unmute</button>
  <div class="dragon-intro-skip">Click or press any key to skip</div>`;
root.appendChild(dragonIntro);
const dragonVideo = dragonIntro.querySelector('.dragon-intro-video');
const dragonUnmute = dragonIntro.querySelector('.dragon-intro-unmute');

function playDragonIntro(onComplete) {
  gameState = 'dragon-intro';
  ui.showScreen('none');
  dragonIntro.classList.remove('hidden');
  dragonUnmute.classList.add('hidden');
  let done = false;
  let fallbackTimer = null;
  const finish = () => {
    if (done) return;
    done = true;
    clearTimeout(fallbackTimer);
    dragonVideo.pause();
    dragonIntro.removeEventListener('click', finish);
    window.removeEventListener('keydown', finish);
    dragonIntro.classList.add('hidden');
    onComplete();
  };
  dragonIntro.addEventListener('click', finish);
  window.addEventListener('keydown', finish);
  dragonVideo.onended = finish;
  dragonVideo.onerror = finish;
  // Safety net: never trap the player if the video stalls.
  fallbackTimer = setTimeout(finish, 9000);
  dragonUnmute.onclick = (e) => {
    e.stopPropagation();
    dragonVideo.muted = false;
    dragonVideo.volume = 1;
    dragonUnmute.classList.add('hidden');
    dragonVideo.play().catch(() => {});
  };
  dragonVideo.currentTime = 0;
  dragonVideo.muted = settings.soundEnabled === false;
  dragonVideo.volume = 1;
  const attempt = dragonVideo.play();
  if (attempt && attempt.catch) {
    attempt.catch(() => {
      // Unmuted autoplay blocked: play muted, offer unmute.
      dragonVideo.muted = true;
      dragonUnmute.classList.remove('hidden');
      dragonVideo.play().catch(finish);
    });
  }
}

applySettings(settings);
ui.applySettingsToInputs(settings);
ui.setContinueEnabled(SaveSystem.hasSave());

runLoadingSequence(
  [
    { percent: 35, label: 'Painting Sakura Village...' },
    { percent: 75, label: 'Sharpening Ren\'s blade...' },
    { percent: 100, label: 'Ready' },
  ],
  () => {
    // Main loading theme done -> dragon intro -> dashboard.
    playDragonIntro(() => {
      gameState = 'main';
      ui.showScreen('main');
    });
  },
  MAIN_LOADING_DURATION_MS
);

ui.bindHandlers({
  onNewGame: () => {
    audio.init();
    SaveSystem.clearProgress();
    ui.setContinueEnabled(false);
    const openLevels = () => { gameState = 'levelmap'; ui.showScreen('levelmap'); renderLevelMap(); };
    let seen = false;
    try { seen = localStorage.getItem(PROLOGUE_SEEN_KEY) === '1'; } catch {}
    if (!seen) { gameState = 'prologue'; ui.showScreen('none'); prologue.play(openLevels); }
    else openLevels();
  },
  onReplayStory: () => {
    audio.init();
    gameState = 'prologue';
    ui.showScreen('none');
    prologue.play(() => { gameState = 'main'; ui.showScreen('main'); });
  },
  onNextLevel: () => {
    gameState = 'levelmap';
    ui.showScreen('levelmap');
    renderLevelMap();
  },
  onCloseLevelMap: () => {
    gameState = 'main';
    ui.showScreen('main');
  },
  onContinue: () => {
    const save = SaveSystem.loadProgress();
    if (!save) return;
    audio.init();
    // Old 3D saves have no checkpointX: they restart Map 1 from the village
    // entrance instead of loading the removed 3D world.
    runLoadingSequence(
      [
        { percent: 55, label: 'Returning to Sakura Village...' },
        { percent: 100, label: 'Ready' },
      ],
      () => startLevel(save.missionIndex === 1 ? 1 : 0, save)
    );
  },
  onOpenArmory: () => {
    audio.init();
    const refreshArmory = (subView = 'showcase') => {
      armory.unlockedLevel = SaveSystem.loadUnlockedLevel();
      ui.renderArmory(armory, (swordId, actionType) => {
        const sword = getSwordById(swordId);
        if (isSwordLocked(sword, SaveSystem.loadUnlockedLevel())) return; // locked: cannot buy/equip/upgrade
        if (actionType === 'upgrade') {
          const curLv = (armory.swordLevels && armory.swordLevels[swordId]) || 1;
          const req = getSwordStatsAtLevel(sword, curLv).cost;
          const mats = armory.materials;
          if (armory.ownedSwords.includes(swordId) && curLv < 5 && mats.steel >= req.steel && mats.wood >= req.wood && mats.spirit >= req.spirit) {
            mats.steel -= req.steel;
            mats.wood -= req.wood;
            mats.spirit -= req.spirit;
            armory.swordLevels[swordId] = curLv + 1;
            audio.playClang();
          }
          SaveSystem.saveArmory(armory);
          refreshArmory('upgrade');
          return;
        }
        if (armory.ownedSwords.includes(swordId)) {
          armory.equippedSword = swordId;
        } else if (armory.koban >= sword.price) {
          armory.koban -= sword.price;
          armory.ownedSwords.push(swordId);
          armory.swordLevels[swordId] = 1;
          armory.equippedSword = swordId;
          audio.playClang();
        }
        SaveSystem.saveArmory(armory);
        refreshArmory('showcase');
      }, subView);
    };
    gameState = 'forge';
    ui.showScreen('forge');
    ui.setForgeProgress(0);
    forgeFx.start();
    audio.playClang();
    const start = performance.now();
    const stepForge = (now) => {
      const p = Math.min(1, (now - start) / 600);
      ui.setForgeProgress(p * 100);
      if (p < 1) {
        requestAnimationFrame(stepForge);
      } else {
        forgeFx.stop();
        refreshArmory();
        gameState = 'armory';
        ui.showScreen('armory');
      }
    };
    requestAnimationFrame(stepForge);
  },
  onCloseArmory: () => {
    gameState = 'main';
    ui.showScreen('main');
  },
  onOpenSettings: (from) => {
    settingsReturnTo = from === 'pause' ? 'main' : from;
    gameState = 'settings';
    ui.showScreen('settings');
  },
  onCloseSettings: () => {
    gameState = settingsReturnTo;
    ui.showScreen(settingsReturnTo);
  },
  onResetSettings: () => {
    const defaults = SaveSystem.defaultSettings();
    applySettings(defaults);
    ui.applySettingsToInputs(defaults);
  },
  onSettingsChange: (patch) => applySettings(patch),
  onResume: () => {
    // Old 3D pause screen is unreachable; Map1 has its own pause overlay.
    gameState = 'main';
    ui.showScreen('main');
  },
  onQuitToMenu: () => {
    map1.stop();
    ui.hideDialogue();
    audio.setBossMode(false);
    audio.setAmbienceActive(false);
    ui.setContinueEnabled(SaveSystem.hasSave());
    gameState = 'main';
    ui.showScreen('main');
  },
  onMenuHover: () => audio.playMenuHover(),
});
