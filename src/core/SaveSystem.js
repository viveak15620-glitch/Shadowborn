const SAVE_KEY = 'shadowborn_save_v1';
const SETTINGS_KEY = 'shadowborn_settings_v1';
const ARMORY_KEY = 'shadowborn_armory_v1';
const LEVEL_KEY = 'shadowborn_unlocked_level_v1';

export class SaveSystem {
  static defaultSettings() {
    return {
      soundEnabled: true,
      masterVolume: 0.65,
      musicEnabled: true,
      musicVolume: 0.75,
      sfxEnabled: true,
      sfxVolume: 0.85,
      mouseSensitivity: 1.0,
      invertY: false,
      cameraFov: 60,
      graphicsQuality: 'high',
      shadowsEnabled: true,
      rainEnabled: true,
    };
  }

  static loadSettings() {
    try {
      const raw = localStorage.getItem(SETTINGS_KEY);
      if (!raw) return this.defaultSettings();
      return { ...this.defaultSettings(), ...JSON.parse(raw) };
    } catch {
      return this.defaultSettings();
    }
  }

  static saveSettings(settings) {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    } catch {
      // Ignore storage quota errors
    }
  }

  static loadArmory() {
    try {
      const raw = localStorage.getItem(ARMORY_KEY);
      const defaults = {
        koban: 350,
        ownedSwords: ['bokuto'],
        equippedSword: 'bokuto',
        swordLevels: { bokuto: 1 },
        materials: { steel: 14, wood: 8, spirit: 3 },
      };
      if (!raw) return defaults;
      const parsed = JSON.parse(raw);
      const owned = Array.isArray(parsed.ownedSwords) ? parsed.ownedSwords : ['bokuto'];
      if (!owned.includes('bokuto')) owned.unshift('bokuto');
      return {
        koban: typeof parsed.koban === 'number' ? parsed.koban : 350,
        ownedSwords: owned,
        equippedSword: parsed.equippedSword || 'bokuto',
        swordLevels: parsed.swordLevels || { bokuto: 1 },
        materials: parsed.materials || { steel: 14, wood: 8, spirit: 3 },
      };
    } catch {
      return {
        koban: 350,
        ownedSwords: ['bokuto'],
        equippedSword: 'bokuto',
        swordLevels: { bokuto: 1 },
        materials: { steel: 14, wood: 8, spirit: 3 },
      };
    }
  }

  static saveArmory(armory) {
    try {
      localStorage.setItem(ARMORY_KEY, JSON.stringify(armory));
    } catch {
      // Ignore
    }
  }

  static hasSave() {
    try {
      return Boolean(localStorage.getItem(SAVE_KEY));
    } catch {
      return false;
    }
  }

  static loadProgress() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  static saveProgress(data) {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify({
        missionIndex: data.missionIndex ?? 0,
        health: data.health ?? 100,
        shurikens: data.shurikens ?? 6,
        smokeBombs: data.smokeBombs ?? 3,
        bundleFound: Boolean(data.bundleFound),
        checkpointX: data.checkpointX ?? null,
        sakura: data.sakura ?? 0,
        timestamp: Date.now(),
      }));
    } catch {
      // Ignore storage quota errors
    }
  }

  static clearProgress() {
    try {
      localStorage.removeItem(SAVE_KEY);
    } catch {
      // Ignore
    }
  }

  static loadUnlockedLevel() {
    try {
      const val = parseInt(localStorage.getItem(LEVEL_KEY), 10);
      return Number.isFinite(val) ? Math.max(0, val) : 0;
    } catch {
      return 0;
    }
  }

  static saveUnlockedLevel(level) {
    try {
      localStorage.setItem(LEVEL_KEY, String(Math.max(0, level)));
    } catch {
      // Ignore
    }
  }
}
