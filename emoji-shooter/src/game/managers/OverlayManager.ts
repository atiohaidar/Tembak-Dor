import Phaser from "phaser";
import { UI } from "../GameConfig";
import MainScene from "../scenes/MainScene";

/**
 * OverlayManager - Handles fullscreen overlays
 * Tutorial and pause menus
 */
export default class OverlayManager {
    private scene: MainScene;

    // Overlays
    private tutorialOverlay: Phaser.GameObjects.Container | null = null;
    private pauseOverlay: Phaser.GameObjects.Container | null = null;
    private escKey!: Phaser.Input.Keyboard.Key;

    // Callbacks
    private onPauseToggle: () => void;
    private onResume: () => void;
    private onRestart: () => void;

    private static readonly TUTORIAL_SHOWN_KEY = "emoji-shooter-tutorial-shown";

    constructor(
        scene: MainScene,
        onPauseToggle: () => void,
        onResume: () => void,
        onRestart: () => void
    ) {
        this.scene = scene;
        this.onPauseToggle = onPauseToggle;
        this.onResume = onResume;
        this.onRestart = onRestart;

        this.setupKeybindings();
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
                        this.onPauseToggle();
                    }
                }
            });
        }
    }

    // ==================== TUTORIAL ====================

    public get hasTutorialOpen(): boolean {
        return this.tutorialOverlay !== null;
    }

    private hasSeenTutorial(): boolean {
        try {
            return localStorage.getItem(OverlayManager.TUTORIAL_SHOWN_KEY) === "true";
        } catch { return false; }
    }

    private markTutorialAsSeen(): void {
        try {
            localStorage.setItem(OverlayManager.TUTORIAL_SHOWN_KEY, "true");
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

        this.scene.setPaused(false);

        // Start wave if first time
        if (this.scene.waveManager && this.scene.waveManager.wave === 1 && this.scene.waveManager.enemiesKilledThisWave === 0) {
            this.scene.waveManager.startWave();
        }
    }

    // ==================== PAUSE MENU ====================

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
            // Open React ShopOverlay via event bus
            import("../inputEventBus").then(({ inputEventBus, INPUT_EVENTS }) => {
                inputEventBus.emit(INPUT_EVENTS.OPEN_SHOP);
            });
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
