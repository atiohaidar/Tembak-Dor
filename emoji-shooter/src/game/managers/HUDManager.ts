import { UI } from "../GameConfig";
import MainScene from "../scenes/MainScene";
import { inputEventBus, INPUT_EVENTS } from "../inputEventBus";
import type { HudState } from "../inputEventBus";

/**
 * HUDManager - Sends score, lives, coins, wave, and combo to the React HUD
 * (components/Hud.tsx) and draws the wave announcement on the play field
 */
export default class HUDManager {
    private scene: MainScene;

    constructor(scene: MainScene) {
        this.scene = scene;
        this.send({ coins: 0, combo: 0 });
    }

    private send(hud: Partial<HudState>): void {
        inputEventBus.emit(INPUT_EVENTS.HUD, hud);
    }

    // ==================== UPDATE METHODS ====================

    public updateScore(score: number): void {
        this.send({ score });
    }

    public updateLives(lives: number): void {
        this.send({ lives });
        this.scene.cameras.main.flash(200, 255, 100, 100, false);
    }

    public updateWave(wave: number): void {
        this.send({ wave });
    }

    public updateCoins(coins: number): void {
        this.send({ coins });
    }

    public updateCombo(combo: number): void {
        this.send({ combo });
    }

    public showWaveAnnouncement(wave: number): void {
        this.updateWave(wave);

        const text = this.scene.add.text(this.scene.scale.width / 2, this.scene.scale.height / 2,
            `Gelombang ${wave}`, {
            fontFamily: UI.FONT_FAMILY,
            fontStyle: UI.FONT_STYLE,
            fontSize: "40px",
            color: UI.COLORS.TEXT,
            stroke: UI.STROKE,
            strokeThickness: 4
        }).setOrigin(0.5);
        text.setDepth(100);

        this.scene.tweens.add({
            targets: text,
            scale: { from: 0, to: 1.5 },
            alpha: { from: 1, to: 0 },
            duration: 1500,
            ease: "Power2",
            onComplete: () => text.destroy()
        });
    }
}
