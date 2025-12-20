/**
 * HapticManager - Provides haptic feedback for mobile devices
 * Uses the Vibration API when available and enabled
 */

import SettingsManager from "./SettingsManager";

export default class HapticManager {
    /**
     * Trigger vibration if supported and enabled
     */
    static vibrate(pattern: number | number[]): void {
        const settings = SettingsManager.getInstance();
        if (settings.isHapticEnabled() && navigator.vibrate) {
            try {
                navigator.vibrate(pattern);
            } catch (e) {
                // Silently fail - vibration not critical
            }
        }
    }

    /**
     * Light vibration for shooting
     */
    static onShoot(): void {
        this.vibrate(10);
    }

    /**
     * Medium vibration when player gets hit
     */
    static onHit(): void {
        this.vibrate(50);
    }

    /**
     * Double pulse for collecting power-ups
     */
    static onPowerUp(): void {
        this.vibrate([20, 50, 20]);
    }

    /**
     * Triple pulse for coin collection
     */
    static onCoinCollect(): void {
        this.vibrate(15);
    }

    /**
     * Strong pattern for game over
     */
    static onGameOver(): void {
        this.vibrate([100, 50, 100, 50, 200]);
    }

    /**
     * Pulse for killing enemy
     */
    static onEnemyKill(): void {
        this.vibrate(20);
    }

    /**
     * Strong pulse for boss damage
     */
    static onBossDamage(): void {
        this.vibrate(30);
    }

    /**
     * Check if haptic is available on this device
     */
    static isAvailable(): boolean {
        return 'vibrate' in navigator;
    }
}
