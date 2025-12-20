/**
 * SettingsManager - Manages game settings with persistence
 * Handles audio volume, haptic feedback, and other preferences
 */

const SETTINGS_KEY = "emoji_shooter_settings";

export interface GameSettings {
    masterVolume: number;      // 0-100
    sfxVolume: number;         // 0-100
    musicVolume: number;       // 0-100
    hapticEnabled: boolean;    // Vibration for mobile
}

const DEFAULT_SETTINGS: GameSettings = {
    masterVolume: 100,
    sfxVolume: 100,
    musicVolume: 80,
    hapticEnabled: true
};

export default class SettingsManager {
    private static instance: SettingsManager;
    private settings: GameSettings;

    private constructor() {
        this.settings = this.load();
    }

    static getInstance(): SettingsManager {
        if (!SettingsManager.instance) {
            SettingsManager.instance = new SettingsManager();
        }
        return SettingsManager.instance;
    }

    private load(): GameSettings {
        try {
            const stored = localStorage.getItem(SETTINGS_KEY);
            if (stored) {
                return { ...DEFAULT_SETTINGS, ...JSON.parse(stored) };
            }
        } catch (e) {
            console.warn("Failed to load settings:", e);
        }
        return { ...DEFAULT_SETTINGS };
    }

    private save(): void {
        try {
            localStorage.setItem(SETTINGS_KEY, JSON.stringify(this.settings));
        } catch (e) {
            console.warn("Failed to save settings:", e);
        }
    }

    // ==================== GETTERS ====================
    getMasterVolume(): number {
        return this.settings.masterVolume;
    }

    getSfxVolume(): number {
        return this.settings.sfxVolume;
    }

    getMusicVolume(): number {
        return this.settings.musicVolume;
    }

    isHapticEnabled(): boolean {
        return this.settings.hapticEnabled;
    }

    // Calculated effective volumes
    getEffectiveSfxVolume(): number {
        return (this.settings.masterVolume / 100) * (this.settings.sfxVolume / 100);
    }

    getEffectiveMusicVolume(): number {
        return (this.settings.masterVolume / 100) * (this.settings.musicVolume / 100);
    }

    // ==================== SETTERS ====================
    setMasterVolume(value: number): void {
        this.settings.masterVolume = Math.max(0, Math.min(100, value));
        this.save();
    }

    setSfxVolume(value: number): void {
        this.settings.sfxVolume = Math.max(0, Math.min(100, value));
        this.save();
    }

    setMusicVolume(value: number): void {
        this.settings.musicVolume = Math.max(0, Math.min(100, value));
        this.save();
    }

    setHapticEnabled(enabled: boolean): void {
        this.settings.hapticEnabled = enabled;
        this.save();
    }

    // ==================== UTILITIES ====================
    getAllSettings(): GameSettings {
        return { ...this.settings };
    }

    resetToDefaults(): void {
        this.settings = { ...DEFAULT_SETTINGS };
        this.save();
    }
}
