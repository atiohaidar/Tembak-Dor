import MainScene from "../scenes/MainScene";
import HUDManager from "./HUDManager";
import OverlayManager from "./OverlayManager";

/**
 * UIManager - Coordinator for HUD and Overlay managers
 * Provides unified interface for UI operations
 */
export default class UIManager {
    public hud: HUDManager;
    public overlay: OverlayManager;

    constructor(scene: MainScene, onPauseToggle: () => void, onResume: () => void, onRestart: () => void) {

        // Initialize sub-managers
        this.hud = new HUDManager(scene);
        this.overlay = new OverlayManager(scene, onPauseToggle, onResume, onRestart);
    }

    // ==================== DELEGATED HUD METHODS ====================
    // Keep these for backward compatibility with MainScene

    public updateScore(score: number): void {
        this.hud.updateScore(score);
    }

    public updateLives(lives: number): void {
        this.hud.updateLives(lives);
    }

    public updateWave(wave: number): void {
        this.hud.updateWave(wave);
    }

    public updateCoins(coins: number): void {
        this.hud.updateCoins(coins);
    }

    public updateCombo(combo: number): void {
        this.hud.updateCombo(combo);
    }

    public showWaveAnnouncement(wave: number): void {
        this.hud.showWaveAnnouncement(wave);
    }

    // ==================== DELEGATED OVERLAY METHODS ====================

    public checkShowTutorial(): boolean {
        return this.overlay.checkShowTutorial();
    }

    public showPauseOverlay(): void {
        this.overlay.showPauseOverlay();
    }

    public hidePauseOverlay(): void {
        this.overlay.hidePauseOverlay();
    }
}
