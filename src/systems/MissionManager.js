import * as THREE from 'three';

export const LEVEL_CATALOG = [
  {
    index: 0,
    num: 1,
    kanji: '壱',
    title: 'The First Shadow',
    jpTitle: '最初の影',
    subtitle: 'Night Village Infiltration',
    briefing: 'Infiltrate the occupied village, eliminate the captain, and recover the missing intelligence.',
    unlockHint: 'Unlocks: Shuriken [Q] & Silent Takedown [F]',
    image: '/level-1.jpg',
    theme: { sky: 0x090d18, fogDensity: 0.015, moonColor: 0xd9e5f8, weather: 'rain', fire: false },
  },
  {
    index: 1,
    num: 2,
    kanji: '弐',
    title: 'Village of Ash',
    jpTitle: '灰の村',
    subtitle: 'Burning Village Rescue',
    briefing: 'Rescue trapped villagers amidst the flames and defeat the occupying Ash Commander.',
    unlockHint: 'Unlocks: Smoke Bomb [R]',
    image: '/level-4.jpg',
    theme: { sky: 0x1a0b08, fogDensity: 0.018, moonColor: 0xffb38a, weather: 'embers', fire: true },
  },
  {
    index: 2,
    num: 3,
    kanji: '参',
    title: 'The Silent Forest',
    jpTitle: '静寂の森',
    subtitle: 'Bamboo Mist & Traps',
    briefing: 'Navigate the mist-shrouded forest, gather 2 bundle clues, and ambush the Forest Stalker.',
    unlockHint: 'Unlocks: Shadow Concealment [C]',
    image: '/level-3.jpg',
    theme: { sky: 0x081312, fogDensity: 0.024, moonColor: 0xb7e4dc, weather: 'rain', fire: false },
  },
  {
    index: 3,
    num: 4,
    kanji: '肆',
    title: 'Frozen Shrine',
    jpTitle: '凍える社',
    subtitle: 'Snow Mountain Temple',
    briefing: 'Activate 2 ancient shrine seals to open the sanctum path and defeat the Shrine Guardian.',
    unlockHint: 'Unlocks: Shadow Dash [X]',
    image: '/level-2.jpg',
    theme: { sky: 0x101926, fogDensity: 0.017, moonColor: 0xe6f2ff, weather: 'snow', fire: false },
  },
  {
    index: 4,
    num: 5,
    kanji: '伍',
    title: 'Crimson Harbor',
    jpTitle: '紅蓮の港',
    subtitle: 'Supply Network Sabotage',
    briefing: 'Sabotage 2 enemy supply caches along the harbor and defeat the Naval Commander.',
    unlockHint: 'Reward: +180 Koban & Steel Ingots',
    image: '/level-1.jpg',
    theme: { sky: 0x0c1120, fogDensity: 0.016, moonColor: 0xcbdcf7, weather: 'rain', fire: true },
  },
  {
    index: 5,
    num: 6,
    kanji: '陸',
    title: 'Fortress of Crows',
    jpTitle: '烏の城',
    subtitle: 'Castle Records Heist',
    briefing: 'Infiltrate the fortress, steal 2 classified clan records, and defeat the Crow Warden.',
    unlockHint: 'Reward: +220 Koban & Sakura Wood',
    image: '/level-4.jpg',
    theme: { sky: 0x0d0b18, fogDensity: 0.016, moonColor: 0xd8c8f8, weather: 'rain', fire: false },
  },
  {
    index: 6,
    num: 7,
    kanji: '漆',
    title: 'Hollow Mountain',
    jpTitle: '虚ろの山',
    subtitle: 'Underground Ancient Temple',
    briefing: 'Channel Shadow Arts to unlock 2 underground seals and vanquish the Hollow Phantom.',
    unlockHint: 'Reward: +260 Koban & Spirit Core',
    image: '/level-3.jpg',
    theme: { sky: 0x06060e, fogDensity: 0.026, moonColor: 0x9b87f5, weather: 'embers', fire: false },
  },
  {
    index: 7,
    num: 8,
    kanji: '捌',
    title: 'City of Embers',
    jpTitle: '熾火の都',
    subtitle: 'Burning Capital Defense',
    briefing: 'Rescue 3 civilians from the burning capital and defeat the Siege Warlord.',
    unlockHint: 'Reward: +300 Koban & Spirit Cores',
    image: '/level-4.jpg',
    theme: { sky: 0x1e0906, fogDensity: 0.019, moonColor: 0xff8a65, weather: 'embers', fire: true },
  },
  {
    index: 8,
    num: 9,
    kanji: '玖',
    title: 'The Broken Oath',
    jpTitle: '破られた誓い',
    subtitle: 'Conspiracy Revealed',
    briefing: 'Uncover 2 sealed betrayal scrolls and defeat the Shadow Enforcer guarding Kuro’s secret.',
    unlockHint: 'Reward: +360 Koban & Mythic Materials',
    image: '/level-2.jpg',
    theme: { sky: 0x120b18, fogDensity: 0.018, moonColor: 0xe2c2ff, weather: 'snow', fire: false },
  },
  {
    index: 9,
    num: 10,
    kanji: '拾',
    title: 'SHADOWBORN',
    jpTitle: '影の継承者',
    subtitle: 'Final Confrontation',
    briefing: 'Face Master Kuro at the Blood Moon Sanctum and decide the fate of the sealed bundle.',
    unlockHint: 'Final Chapter — Complete the Legend',
    image: '/level-5.jpg',
    isBoss: true,
    theme: { sky: 0x1c0508, fogDensity: 0.015, moonColor: 0xff4d4d, weather: 'embers', fire: true },
  },
];

export class MissionManager {
  constructor(env, enemyManager, audio, ui, saveSystem) {
    this.env = env;
    this.enemyManager = enemyManager;
    this.audio = audio;
    this.ui = ui;
    this.saveSystem = saveSystem;

    this.missionIndex = 0;
    this.stage = 'objective'; // 'objective' | 'boss' | 'extract' | 'done'
    this.progressCount = 0;
    this.requiredCount = 1;
    this.checkpointReached = false;
    this.secretsFound = 0;
    this.dialogueTimer = 0;
    this.levelTime = 0;
  }

  startMission(index, ren) {
    this.missionIndex = Math.max(0, Math.min(LEVEL_CATALOG.length - 1, index));
    this.stage = 'objective';
    this.progressCount = 0;
    this.checkpointReached = false;
    this.secretsFound = 0;
    this.levelTime = 0;

    const lvl = LEVEL_CATALOG[this.missionIndex];
    this.env.applyLevelTheme(this.missionIndex, lvl.theme);
    this.env.setupLevelProps(this.missionIndex);
    this.enemyManager.spawnLevelWave(this.missionIndex);

    ren.reset(new THREE.Vector3(0, 0, 26));
    ren.setUnlockedAbilities({
      shuriken: true,
      takedown: true,
      smoke: this.missionIndex >= 1,
      shadowHide: this.missionIndex >= 2,
      shadowDash: this.missionIndex >= 3,
    });

    this.audio.setBossMode(Boolean(lvl.isBoss));

    if (this.missionIndex === 0) {
      this.requiredCount = 1;
      this.ui.setMission(`${lvl.title} (${lvl.jpTitle})`, 'Speak with Master Kuro [F] or infiltrate the village.');
      this.showDialogue('Master Kuro', 'Ren. A sealed bundle was taken. Recover the village intelligence—trust no one.', 4.8);
    } else if (this.missionIndex === 1 || this.missionIndex === 2 || this.missionIndex === 3 || this.missionIndex === 4 || this.missionIndex === 5 || this.missionIndex === 6 || this.missionIndex === 8) {
      this.requiredCount = 2;
      this.ui.setMission(`${lvl.title} (${lvl.jpTitle})`, `${lvl.briefing} (0 / 2)`);
      this.showDialogue('Ren', `${lvl.jpTitle} — ${lvl.briefing}`, 4.2);
    } else if (this.missionIndex === 7) {
      this.requiredCount = 3;
      this.ui.setMission(`${lvl.title} (${lvl.jpTitle})`, `${lvl.briefing} (0 / 3)`);
      this.showDialogue('Ren', 'The capital is burning! Rescue the 3 trapped civilians before the Siege Warlord strikes.', 4.5);
    } else {
      // Level 10 Final Boss
      this.requiredCount = 1;
      this.stage = 'boss';
      this.ui.setMission(`${lvl.title} (${lvl.jpTitle})`, 'Confront Master Kuro at the Blood Moon Sanctum.');
      this.showDialogue('Master Kuro', 'You came this far, Ren... Now learn why the bundle was sealed in blood!', 5.0);
    }
  }

  showDialogue(speaker, text, duration = 4.2) {
    this.dialogueTimer = duration;
    this.ui.showDialogue(speaker, text);
  }

  update(dt, input, ren, takedownTarget, onLevelComplete, takedownPerformed = false) {
    this.levelTime += dt;
    if (this.dialogueTimer > 0) {
      this.dialogueTimer -= dt;
      if (this.dialogueTimer <= 0) {
        this.ui.hideDialogue();
      }
    }

    const lvl = LEVEL_CATALOG[this.missionIndex];
    let promptText = '';

    // Checkpoints
    if (!this.checkpointReached && ren.position.z < 0) {
      this.checkpointReached = true;
      this.saveSystem.saveProgress({
        missionIndex: this.missionIndex,
        health: ren.health,
        shurikens: ren.shurikens,
        smokeBombs: ren.smokeBombs,
        bundleFound: false,
      });
      this.showDialogue('Checkpoint', 'Shadow Lantern lit — progress saved.', 2.6);
    }

    // Secret Collectible Check
    const secretHit = this.env.checkSecretCollectible(ren.position);
    if (secretHit) {
      this.secretsFound += 1;
      this.audio.playClang();
      this.showDialogue('Secret Discovered', 'Ancient Shinobi Relic recovered (+50 Koban).', 2.8);
    }

    // Interactive Level Objectives (Scrolls, Villagers, Switches, Supply Barrels)
    const nearObj = this.env.getNearestObjective(ren.position);
    if (nearObj && this.stage === 'objective') {
      promptText = takedownTarget ? `[F] Silent Takedown (${takedownTarget.name})` : `[F] ${nearObj.label}`;
      if (!takedownPerformed && input.wasKeyPressed('KeyF')) {
        nearObj.completed = true;
        nearObj.mesh.visible = false;
        if (nearObj.light) nearObj.light.visible = false;
        this.progressCount += 1;
        this.audio.playClang();

        if (this.progressCount >= this.requiredCount) {
          this.stage = 'boss';
          this.audio.setBossMode(true);
          const boss = this.enemyManager.getBoss();
          this.ui.setMission(
            `${lvl.title} (${lvl.jpTitle})`,
            boss ? `Defeat ${boss.name} at the sanctum!` : 'Objective complete! Secure the area.'
          );
          this.showDialogue(
            boss ? boss.name : 'Ren',
            boss ? 'So you bypassed my guards! Face me now, Shadow!' : 'Target secured. Clear remaining threats.',
            4.2
          );
        } else {
          this.ui.setMission(
            `${lvl.title} (${lvl.jpTitle})`,
            `${lvl.briefing} (${this.progressCount} / ${this.requiredCount})`
          );
        }
      }
    }

    // Boss Defeat & Extraction / Completion
    const boss = this.enemyManager.getBoss();
    if (this.stage === 'boss' && !boss) {
      this.audio.setBossMode(false);
      this.stage = 'extract';
      this.env.bundleMesh.visible = true;
      this.env.bundleLight.visible = true;
      this.ui.setMission(`${lvl.title} (${lvl.jpTitle})`, 'Approach the glowing Seal [F] to complete the mission.');
      this.showDialogue('Ren', 'The commander has fallen. Time to claim the seal and move on.', 3.8);
    }

    if (this.stage === 'extract') {
      const distToSeal = ren.position.distanceTo(this.env.bundleMesh.position);
      if (distToSeal < 3.4) {
        promptText = takedownTarget ? `[F] Silent Takedown (${takedownTarget.name})` : this.missionIndex === 9 ? '[F] Claim the True Bundle' : '[F] Complete Mission';
        if (!takedownPerformed && input.wasKeyPressed('KeyF')) {
          this.stage = 'done';
          this.env.bundleMesh.visible = false;
          this.env.bundleLight.visible = false;
          const nextUnlocked = Math.min(LEVEL_CATALOG.length - 1, this.missionIndex + 1);
          const prevUnlocked = this.saveSystem.loadUnlockedLevel();
          if (nextUnlocked > prevUnlocked) {
            this.saveSystem.saveUnlockedLevel(nextUnlocked);
          }
          if (this.missionIndex === 9) {
            this.showDialogue('Ren', 'The seal is broken... Master Kuro sought to rewrite the clan. Now, I am Shadowborn.', 4.5);
          } else {
            this.showDialogue('Ren', `${lvl.title} complete. Moving closer to the truth behind the bundle.`, 3.5);
          }
          setTimeout(() => onLevelComplete?.(this.missionIndex, this.secretsFound, this.levelTime), 900);
        }
      }
    }

    if (!promptText && takedownTarget) {
      promptText = `[F] Silent Takedown (${takedownTarget.name})`;
    }
    this.ui.setPrompt(promptText);
  }
}
