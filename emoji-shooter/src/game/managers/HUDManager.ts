import Phaser from "phaser";
import { UI, GAME } from "../GameConfig";
import MainScene from "../scenes/MainScene";

/**
 * HUDManager - Handles all HUD elements at the top of the screen
 * Score, lives, coins, wave, combo, and progress bar
 */
export default class HUDManager {
    private scene: MainScene;

    // HUD Elements
    private scoreText!: Phaser.GameObjects.Text;
    private coinText!: Phaser.GameObjects.Text;
    private livesText!: Phaser.GameObjects.Text;
    private waveText!: Phaser.GameObjects.Text;
    private comboText!: Phaser.GameObjects.Text;
    private progressBar!: Phaser.GameObjects.Container;
    private progressBarFill!: Phaser.GameObjects.Graphics;
    private hudBar!: Phaser.GameObjects.Graphics;
    private helpButton!: Phaser.GameObjects.Text;

    constructor(scene: MainScene, onHelpClick: () => void) {
        this.scene = scene;
        this.createHUD(onHelpClick);
    }

    private createHUD(onHelpClick: () => void): void {
        const width = this.scene.scale.width;

        // Dark HUD Bar Background
        this.hudBar = this.scene.add.graphics();
        this.hudBar.fillStyle(UI.COLORS.PANEL_BG, UI.COLORS.PANEL_ALPHA);
        this.hudBar.fillRect(0, 0, width, UI.HUD_HEIGHT);
        this.hudBar.setDepth(10);

        const fontStyle = {
            fontFamily: UI.FONT_FAMILY,
            fontSize: UI.SCORE.FONT_SIZE,
            color: UI.SCORE.COLOR,
        };

        // Score
        this.scoreText = this.scene.add.text(70, 22, "SKOR: 0", fontStyle);
        this.scoreText.setDepth(11);

        // Lives
        this.livesText = this.scene.add.text(width - 40, 30, `${UI.ICONS.HEART} ${GAME.STARTING_LIVES}`,
            { ...fontStyle, fontSize: UI.LIVES.FONT_SIZE, color: UI.LIVES.COLOR })
            .setOrigin(1, 0.5)
            .setDepth(11);

        // Coins (left of lives)
        this.coinText = this.scene.add.text(width - 120, 30, `🪙 0`,
            { ...fontStyle, fontSize: "16px", color: "#ffd700" })
            .setOrigin(1, 0.5)
            .setDepth(11);

        // Wave - Center-Top
        this.waveText = this.scene.add.text(width / 2, 22, "GELOMBANG 1",
            { ...fontStyle, color: "#00ffff" })
            .setOrigin(0.5, 0.5)
            .setDepth(11);

        // Combo
        this.comboText = this.scene.add.text(20, 70, "",
            { ...fontStyle, fontSize: "16px", color: "#ffff00" });

        // Progress Bar
        this.createProgressBar();

        // Help Button
        this.createHelpButton(onHelpClick);
    }

    private createProgressBar(): void {
        const width = this.scene.scale.width;
        const barWidth = 300;
        const barHeight = 6;
        const barX = (width - barWidth) / 2;
        const barY = 35;

        this.progressBar = this.scene.add.container(0, 0);
        this.progressBar.setDepth(11);

        const bg = this.scene.add.graphics();
        bg.fillStyle(UI.COLORS.PROGRESS_BAR_BG, 1);
        bg.fillRect(barX, barY, barWidth, barHeight);
        bg.lineStyle(1, UI.COLORS.PROGRESS_BAR_BORDER, 0.5);
        bg.strokeRect(barX, barY, barWidth, barHeight);
        this.progressBar.add(bg);

        this.progressBarFill = this.scene.add.graphics();
        this.updateProgressBarFill(0);
        this.progressBar.add(this.progressBarFill);
    }

    private createHelpButton(onHelpClick: () => void): void {
        this.helpButton = this.scene.add.text(30, 30, "❓", {
            fontSize: "24px"
        }).setOrigin(0.5).setInteractive({ useHandCursor: true }).setDepth(100);

        this.helpButton.on('pointerover', () => this.helpButton.setScale(1.2));
        this.helpButton.on('pointerout', () => this.helpButton.setScale(1));
        this.helpButton.on('pointerdown', onHelpClick);
    }

    // ==================== UPDATE METHODS ====================

    public updateScore(score: number): void {
        this.scoreText.setText(`SKOR: ${score}`);
        this.scene.tweens.add({
            targets: this.scoreText,
            scale: { from: UI.SCORE.POP_SCALE, to: 1 },
            duration: UI.SCORE.POP_DURATION,
            ease: 'Back.out'
        });
    }

    public updateLives(lives: number): void {
        this.livesText.setText(`${UI.ICONS.HEART} ${lives}`);
        this.scene.cameras.main.flash(200, 255, 100, 100, false);
        this.scene.tweens.add({
            targets: this.livesText,
            scale: { from: 1.5, to: 1 },
            duration: 300,
            ease: 'Back.out'
        });
    }

    public updateWave(wave: number): void {
        this.waveText.setText(`GELOMBANG ${wave}`);
    }

    public updateCoins(coins: number): void {
        this.coinText.setText(`🪙 ${coins}`);
        this.scene.tweens.add({
            targets: this.coinText,
            scale: { from: 1.3, to: 1 },
            duration: 150,
            ease: 'Back.out'
        });
    }

    public updateCombo(combo: number): void {
        if (combo >= 2) {
            const multiplier = Math.min(combo, GAME.COMBO.MAX_MULTIPLIER);
            this.comboText.setText(`KOMBO x${multiplier}`);
            this.comboText.setAlpha(1);
            this.scene.tweens.add({
                targets: this.comboText,
                scale: { from: 1.3, to: 1 },
                duration: 100
            });
        } else {
            this.comboText.setText("");
        }
    }

    public updateProgressBarFill(percentage: number): void {
        this.progressBarFill.clear();
        const width = this.scene.scale.width;
        const barWidth = 300;
        const barHeight = 6;
        const barX = (width - barWidth) / 2;
        const barY = 35;
        const fillWidth = Math.max(0, Math.min(percentage, 1)) * barWidth;

        this.progressBarFill.fillStyle(UI.COLORS.PROGRESS_BAR_FILL, 1);
        this.progressBarFill.fillRect(barX, barY, fillWidth, barHeight);
    }

    public showWaveAnnouncement(wave: number): void {
        const text = this.scene.add.text(this.scene.scale.width / 2, this.scene.scale.height / 2,
            `GELOMBANG ${wave}`, {
            fontFamily: UI.FONT_FAMILY,
            fontSize: "48px",
            color: "#00ffff",
            stroke: "#000",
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

    public handleResize(width: number, _height: number): void {
        if (this.hudBar) {
            this.hudBar.clear();
            this.hudBar.fillStyle(UI.COLORS.PANEL_BG, UI.COLORS.PANEL_ALPHA);
            this.hudBar.fillRect(0, 0, width, UI.HUD_HEIGHT);
        }
        if (this.livesText) this.livesText.setX(width - 40);
        if (this.coinText) this.coinText.setX(width - 120);
        if (this.waveText) this.waveText.setX(width / 2);
    }
}
