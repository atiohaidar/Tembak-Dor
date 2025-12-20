import Phaser from "phaser";
import { UI, GAME } from "../GameConfig";
import MainScene from "../scenes/MainScene";

export default class UIManager {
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

    // Tutorial & Pause
    private tutorialOverlay: Phaser.GameObjects.Container | null = null;
    private pauseOverlay: Phaser.GameObjects.Container | null = null;
    private helpButton!: Phaser.GameObjects.Text;
    private escKey!: Phaser.Input.Keyboard.Key;

    // Callbacks
    private onPauseToggle: () => void;
    private onResume: () => void;
    private onRestart: () => void;

    private static readonly TUTORIAL_SHOWN_KEY = "emoji-shooter-tutorial-shown";

    constructor(scene: MainScene, onPauseToggle: () => void, onResume: () => void, onRestart: () => void) {
        this.scene = scene;
        this.onPauseToggle = onPauseToggle;
        this.onResume = onResume;
        this.onRestart = onRestart;

        this.createHUD();
        this.setupKeybindings();
    }

    private createHUD(): void {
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
        this.createHelpButton();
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

    private createHelpButton(): void {
        this.helpButton = this.scene.add.text(30, 30, "❓", {
            fontSize: "24px"
        }).setOrigin(0.5).setInteractive({ useHandCursor: true }).setDepth(100);

        this.helpButton.on('pointerover', () => this.helpButton.setScale(1.2));
        this.helpButton.on('pointerout', () => this.helpButton.setScale(1));
        this.helpButton.on('pointerdown', () => {
            if (!this.tutorialOverlay) {
                this.showTutorial();
            }
        });
    }

    private setupKeybindings(): void {
        if (this.scene.input.keyboard) {
            this.escKey = this.scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ESC);
            this.escKey.on('down', () => {
                // @ts-ignore
                if (!this.scene.isGameOver) {
                    if (this.tutorialOverlay) {
                        this.closeTutorial();
                    } else {
                        // Toggle pause via callback which handles scene pausing
                        this.onPauseToggle();
                    }
                }
            });
        }
    }

    // Update Methods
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

    public handleResize(width: number, height: number): void {
        if (this.hudBar) {
            this.hudBar.clear();
            this.hudBar.fillStyle(UI.COLORS.PANEL_BG, UI.COLORS.PANEL_ALPHA);
            this.hudBar.fillRect(0, 0, width, UI.HUD_HEIGHT);
        }
        if (this.livesText) this.livesText.setX(width - 40);
        if (this.coinText) this.coinText.setX(width - 120);
        if (this.waveText) this.waveText.setX(width / 2);
    }

    // Tutorial
    private hasSeenTutorial(): boolean {
        try {
            return localStorage.getItem(UIManager.TUTORIAL_SHOWN_KEY) === "true";
        } catch { return false; }
    }

    private markTutorialAsSeen(): void {
        try {
            localStorage.setItem(UIManager.TUTORIAL_SHOWN_KEY, "true");
        } catch { }
    }

    public checkShowTutorial(): boolean {
        if (!this.hasSeenTutorial()) {
            this.showTutorial();
            this.markTutorialAsSeen();
            return true;
        }
        return false;
    }

    public showTutorial(): void {
        // Pause the game via MainScene method
        this.scene.setPaused(true);

        const width = this.scene.scale.width;
        const height = this.scene.scale.height;

        const bg = this.scene.add.graphics();
        bg.fillStyle(0x000000, 0.85);
        bg.fillRect(0, 0, width, height);

        const title = this.scene.add.text(width / 2, 60, "📖 CARA BERMAIN", {
            fontFamily: UI.FONT_FAMILY,
            fontSize: "36px",
            color: "#00ffff"
        }).setOrigin(0.5);

        const controls = [
            "⌨️ KONTROL:", "",
            "W A S D  = Gerak ke segala arah",
            "SHIFT    = Sprint (lebih cepat)",
            "SPACE    = Tembak",
            "KLIK     = Tembak ke arah kursor",
            "ESC      = Jeda permainan", "",
            "🎯 TUJUAN:", "",
            "Tembak semua musuh sebelum lolos!",
            "Kumpulkan power-up untuk bonus.",
            "Bertahan selama mungkin!", "",
            "💡 POWER-UP:", "",
            "🛡️ Shield  ⚡ Speed  💣 Bomb",
            "🔫 Double  🎯 Multi  ❤️ Nyawa"
        ];

        const controlsText = this.scene.add.text(width / 2, height / 2 - 50, controls.join("\n"), {
            fontFamily: UI.FONT_FAMILY,
            fontSize: "14px",
            color: "#ffffff",
            align: "center",
            lineSpacing: 8
        }).setOrigin(0.5);

        const startBtn = this.scene.add.text(width / 2, height - 80, "▶ MULAI BERMAIN", {
            fontFamily: UI.FONT_FAMILY,
            fontSize: "24px",
            color: "#00ff00"
        }).setOrigin(0.5).setInteractive({ useHandCursor: true });

        startBtn.on('pointerdown', () => this.closeTutorial());

        this.tutorialOverlay = this.scene.add.container(0, 0, [bg, title, controlsText, startBtn]).setDepth(999);
    }

    public closeTutorial(): void {
        if (this.tutorialOverlay) {
            this.tutorialOverlay.destroy();
            this.tutorialOverlay = null;
        }

        // Resume game via MainScene
        this.scene.setPaused(false);

        // If it's the very first time, start the wave if needed
        if (this.scene.waveManager && this.scene.waveManager.wave === 1 && this.scene.waveManager.enemiesKilledThisWave === 0) {
            this.scene.waveManager.startWave();
        }
    }

    // Pause Menu
    public showPauseOverlay(): void {
        const width = this.scene.scale.width;
        const height = this.scene.scale.height;

        const bg = this.scene.add.graphics();
        bg.fillStyle(0x000000, 0.7);
        bg.fillRect(0, 0, width, height);

        const title = this.scene.add.text(width / 2, height / 2 - 80, "JEDA", {
            fontFamily: UI.FONT_FAMILY, fontSize: "48px", color: "#fff"
        }).setOrigin(0.5);

        const resumeBtn = this.scene.add.text(width / 2, height / 2, "▶ LANJUT", {
            fontFamily: UI.FONT_FAMILY, fontSize: "24px", color: "#00ff00"
        }).setOrigin(0.5).setInteractive({ useHandCursor: true });
        resumeBtn.on('pointerdown', () => this.onResume());

        const restartBtn = this.scene.add.text(width / 2, height / 2 + 50, "↻ ULANG", {
            fontFamily: UI.FONT_FAMILY, fontSize: "24px", color: "#ffff00"
        }).setOrigin(0.5).setInteractive({ useHandCursor: true });
        restartBtn.on('pointerdown', () => {
            this.hidePauseOverlay();
            this.onRestart();
        });

        const hint = this.scene.add.text(width / 2, height / 2 + 120, "Tekan ESC untuk lanjut", {
            fontFamily: UI.FONT_FAMILY, fontSize: "12px", color: "#888"
        }).setOrigin(0.5);

        const shopBtn = this.scene.add.text(width / 2, height / 2 + 170, "🛒 TOKO", {
            fontFamily: UI.FONT_FAMILY, fontSize: "24px", color: "#ffd700"
        }).setOrigin(0.5).setInteractive({ useHandCursor: true });
        shopBtn.on('pointerdown', () => {
            this.hidePauseOverlay();
            // Launch ShopScene and pause MainScene
            this.scene.scene.pause("MainScene");
            this.scene.scene.launch("ShopScene");
        });

        this.pauseOverlay = this.scene.add.container(0, 0, [bg, title, resumeBtn, restartBtn, hint, shopBtn]).setDepth(1000);
    }

    public hidePauseOverlay(): void {
        if (this.pauseOverlay) {
            this.pauseOverlay.destroy();
            this.pauseOverlay = null;
        }
    }
}
