/**
 * AudioManager - Handles all game audio (SFX and BGM)
 * Uses Phaser's sound system integrated with SettingsManager
 */

import Phaser from "phaser";
import SettingsManager from "./SettingsManager";

// Sound keys matching files in public/sounds/
export const SOUNDS = {
    SHOOT: 'sfx_shoot',
    HIT: 'sfx_hit',
    COIN: 'sfx_coin',
    POWERUP: 'sfx_powerup',
    EXPLOSION: 'sfx_explosion',
    GAME_OVER: 'sfx_gameover'
} as const;

export type SoundKey = typeof SOUNDS[keyof typeof SOUNDS];

export default class AudioManager {
    private scene: Phaser.Scene;
    private sounds: Map<string, Phaser.Sound.BaseSound> = new Map();
    private settings: SettingsManager;

    constructor(scene: Phaser.Scene) {
        this.scene = scene;
        this.settings = SettingsManager.getInstance();
    }

    /**
     * Preload all sound assets - call in scene preload
     */
    static preloadSounds(scene: Phaser.Scene): void {
        // Load from public/sounds/
        scene.load.audio(SOUNDS.SHOOT, 'sounds/tembak.wav');
        scene.load.audio(SOUNDS.HIT, 'sounds/kena.wav');
        scene.load.audio(SOUNDS.COIN, 'sounds/koin.wav');
        scene.load.audio(SOUNDS.POWERUP, 'sounds/power-up.wav');
        scene.load.audio(SOUNDS.EXPLOSION, 'sounds/bom.wav');
        scene.load.audio(SOUNDS.GAME_OVER, 'sounds/gameover.wav');
    }

    /**
     * Initialize sounds after preload
     */
    init(): void {
        this.createSound(SOUNDS.SHOOT);
        this.createSound(SOUNDS.HIT);
        this.createSound(SOUNDS.COIN);
        this.createSound(SOUNDS.POWERUP);
        this.createSound(SOUNDS.EXPLOSION);
        this.createSound(SOUNDS.GAME_OVER);
    }

    private createSound(key: string): void {
        try {
            if (this.scene.cache.audio.exists(key)) {
                const sound = this.scene.sound.add(key, { volume: this.getSfxVolume() });
                this.sounds.set(key, sound);
            }
        } catch (e) {
            console.warn(`Failed to create sound: ${key}`, e);
        }
    }

    private getSfxVolume(): number {
        return this.settings.getEffectiveSfxVolume();
    }

    /**
     * Play a sound effect
     */
    play(key: SoundKey): void {
        const sound = this.sounds.get(key);
        if (sound) {
            // Update volume from settings before playing
            (sound as any).setVolume?.(this.getSfxVolume());
            sound.play();
        }
    }

    // ==================== CONVENIENCE METHODS ====================

    playShoot(): void {
        this.play(SOUNDS.SHOOT);
    }

    playHit(): void {
        this.play(SOUNDS.HIT);
    }

    playCoin(): void {
        this.play(SOUNDS.COIN);
    }

    playPowerUp(): void {
        this.play(SOUNDS.POWERUP);
    }

    playExplosion(): void {
        this.play(SOUNDS.EXPLOSION);
    }

    playGameOver(): void {
        this.play(SOUNDS.GAME_OVER);
    }

    // ==================== VOLUME CONTROL ====================

    /**
     * Update all sound volumes (call when settings change)
     */
    updateVolumes(): void {
        const volume = this.getSfxVolume();
        this.sounds.forEach(sound => {
            (sound as any).setVolume?.(volume);
        });
    }

    /**
     * Mute/unmute all sounds
     */
    setMute(muted: boolean): void {
        this.scene.sound.mute = muted;
    }

    isMuted(): boolean {
        return this.scene.sound.mute;
    }
}
