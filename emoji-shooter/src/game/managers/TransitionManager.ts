/**
 * TransitionManager - Handles screen fade transitions
 */

import Phaser from "phaser";

export default class TransitionManager {
    private scene: Phaser.Scene;
    private fadeOverlay: Phaser.GameObjects.Graphics | null = null;

    constructor(scene: Phaser.Scene) {
        this.scene = scene;
    }

    /**
     * Create the fade overlay graphics object
     */
    private createOverlay(): Phaser.GameObjects.Graphics {
        if (this.fadeOverlay) {
            this.fadeOverlay.destroy();
        }

        const width = this.scene.scale.width;
        const height = this.scene.scale.height;

        this.fadeOverlay = this.scene.add.graphics();
        this.fadeOverlay.fillStyle(0x000000, 1);
        this.fadeOverlay.fillRect(0, 0, width, height);
        this.fadeOverlay.setDepth(9999);

        return this.fadeOverlay;
    }

    /**
     * Fade in from black (reveal the scene)
     */
    fadeIn(duration: number = 500, onComplete?: () => void): void {
        const overlay = this.createOverlay();
        overlay.setAlpha(1);

        this.scene.tweens.add({
            targets: overlay,
            alpha: 0,
            duration: duration,
            ease: 'Power2',
            onComplete: () => {
                overlay.destroy();
                this.fadeOverlay = null;
                if (onComplete) onComplete();
            }
        });
    }

    /**
     * Fade out to black (hide the scene)
     */
    fadeOut(duration: number = 500, onComplete?: () => void): void {
        const overlay = this.createOverlay();
        overlay.setAlpha(0);

        this.scene.tweens.add({
            targets: overlay,
            alpha: 1,
            duration: duration,
            ease: 'Power2',
            onComplete: () => {
                if (onComplete) onComplete();
            }
        });
    }

    /**
     * Flash white effect (for explosions, etc)
     */
    flashWhite(duration: number = 100): void {
        const width = this.scene.scale.width;
        const height = this.scene.scale.height;

        const flash = this.scene.add.graphics();
        flash.fillStyle(0xffffff, 0.8);
        flash.fillRect(0, 0, width, height);
        flash.setDepth(9998);

        this.scene.tweens.add({
            targets: flash,
            alpha: 0,
            duration: duration,
            ease: 'Power2',
            onComplete: () => flash.destroy()
        });
    }

    /**
     * Update overlay size on resize
     */
    handleResize(): void {
        if (this.fadeOverlay) {
            const width = this.scene.scale.width;
            const height = this.scene.scale.height;
            this.fadeOverlay.clear();
            this.fadeOverlay.fillStyle(0x000000, 1);
            this.fadeOverlay.fillRect(0, 0, width, height);
        }
    }

    destroy(): void {
        if (this.fadeOverlay) {
            this.fadeOverlay.destroy();
            this.fadeOverlay = null;
        }
    }
}
