import Phaser from "phaser";
import { UI } from "../GameConfig";
import MainScene from "../scenes/MainScene";
import SettingsManager from "./SettingsManager";
import HapticManager from "./HapticManager";

/**
 * OverlayManager - Handles fullscreen overlays
 * Tutorial, pause menus, and settings
 */
export default class OverlayManager {
    private scene: MainScene;

    // Overlays
    private tutorialOverlay: Phaser.GameObjects.Container | null = null;
    private pauseOverlay: Phaser.GameObjects.Container | null = null;
    private settingsOverlay: Phaser.GameObjects.Container | null = null;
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
        // Pause game directly (don't call setPaused to avoid showing pause overlay)
        this.scene.physics.pause();
        this.scene.waveManager?.pause();
        this.scene.isPaused = true;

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

        // Resume game directly (don't call setPaused to avoid overlay issues)
        this.scene.physics.resume();
        this.scene.waveManager?.resume();
        this.scene.isPaused = false;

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

        const shopBtn = this.scene.add.text(width / 2 - 80, height / 2 + 170, "🛒 TOKO", {
            fontFamily: UI.FONT_FAMILY, fontSize: "20px", color: "#ffd700"
        }).setOrigin(0.5).setInteractive({ useHandCursor: true });
        shopBtn.on('pointerdown', () => {
            this.hidePauseOverlay();
            // Open React ShopOverlay via event bus
            import("../inputEventBus").then(({ inputEventBus, INPUT_EVENTS }) => {
                inputEventBus.emit(INPUT_EVENTS.OPEN_SHOP);
            });
        });

        const settingsBtn = this.scene.add.text(width / 2 + 80, height / 2 + 170, "⚙️ PENGATURAN", {
            fontFamily: UI.FONT_FAMILY, fontSize: "20px", color: "#00ffff"
        }).setOrigin(0.5).setInteractive({ useHandCursor: true });
        settingsBtn.on('pointerdown', () => {
            this.showSettings();
        });

        this.pauseOverlay = this.scene.add.container(0, 0, [bg, title, resumeBtn, restartBtn, hint, shopBtn, settingsBtn]).setDepth(1000);
    }

    public hidePauseOverlay(): void {
        if (this.pauseOverlay) {
            this.pauseOverlay.destroy();
            this.pauseOverlay = null;
        }
    }

    // ==================== SETTINGS ====================

    public showSettings(): void {
        const width = this.scene.scale.width;
        const height = this.scene.scale.height;
        const settings = SettingsManager.getInstance();

        const elements: Phaser.GameObjects.GameObject[] = [];

        // Background
        const bg = this.scene.add.graphics();
        bg.fillStyle(0x000000, 0.9);
        bg.fillRect(0, 0, width, height);
        elements.push(bg);

        // Title
        const title = this.scene.add.text(width / 2, 60, "⚙️ PENGATURAN", {
            fontFamily: UI.FONT_FAMILY,
            fontSize: "32px",
            color: "#00ffff"
        }).setOrigin(0.5);
        elements.push(title);

        let yPos = 140;
        const sliderWidth = 200;
        const sliderHeight = 20;

        // Helper to create slider
        const createSlider = (label: string, value: number, onChange: (v: number) => void) => {
            const labelText = this.scene.add.text(width / 2, yPos, label, {
                fontFamily: UI.FONT_FAMILY,
                fontSize: "16px",
                color: "#ffffff"
            }).setOrigin(0.5);
            elements.push(labelText);

            yPos += 35;

            // Slider background
            const sliderBg = this.scene.add.graphics();
            sliderBg.fillStyle(0x333333, 1);
            sliderBg.fillRoundedRect(width / 2 - sliderWidth / 2, yPos, sliderWidth, sliderHeight, 5);
            elements.push(sliderBg);

            // Slider fill
            const sliderFill = this.scene.add.graphics();
            const fillWidth = (value / 100) * sliderWidth;
            sliderFill.fillStyle(0x00ffff, 1);
            sliderFill.fillRoundedRect(width / 2 - sliderWidth / 2, yPos, fillWidth, sliderHeight, 5);
            elements.push(sliderFill);

            // Value text
            const valueText = this.scene.add.text(width / 2 + sliderWidth / 2 + 30, yPos + sliderHeight / 2, `${value}%`, {
                fontFamily: UI.FONT_FAMILY,
                fontSize: "14px",
                color: "#00ffff"
            }).setOrigin(0, 0.5);
            elements.push(valueText);

            // Interactive zone
            const hitZone = this.scene.add.rectangle(
                width / 2, yPos + sliderHeight / 2,
                sliderWidth + 40, sliderHeight + 20,
                0x000000, 0
            ).setInteractive({ useHandCursor: true });
            elements.push(hitZone);

            hitZone.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
                const localX = pointer.x - (width / 2 - sliderWidth / 2);
                const newValue = Math.max(0, Math.min(100, Math.round((localX / sliderWidth) * 100)));
                onChange(newValue);
                this.hideSettings();
                this.showSettings(); // Refresh
            });

            yPos += 50;
        };

        // Master Volume
        createSlider("🔊 Volume Utama", settings.getMasterVolume(), (v) => settings.setMasterVolume(v));

        // SFX Volume
        createSlider("💥 Efek Suara", settings.getSfxVolume(), (v) => settings.setSfxVolume(v));

        // Music Volume
        createSlider("🎵 Musik", settings.getMusicVolume(), (v) => settings.setMusicVolume(v));

        yPos += 20;

        // Haptic toggle
        const hapticEnabled = settings.isHapticEnabled();
        const hapticAvailable = HapticManager.isAvailable();

        const hapticLabel = this.scene.add.text(width / 2 - 80, yPos, "📳 Getar (Mobile)", {
            fontFamily: UI.FONT_FAMILY,
            fontSize: "16px",
            color: hapticAvailable ? "#ffffff" : "#666666"
        }).setOrigin(0, 0.5);
        elements.push(hapticLabel);

        const hapticBtn = this.scene.add.text(width / 2 + 80, yPos, hapticEnabled ? "✅ ON" : "❌ OFF", {
            fontFamily: UI.FONT_FAMILY,
            fontSize: "16px",
            color: hapticEnabled ? "#00ff00" : "#ff4444",
            backgroundColor: "#222",
            padding: { x: 10, y: 5 }
        }).setOrigin(0.5);

        if (hapticAvailable) {
            hapticBtn.setInteractive({ useHandCursor: true });
            hapticBtn.on('pointerdown', () => {
                settings.setHapticEnabled(!hapticEnabled);
                if (!hapticEnabled) {
                    HapticManager.vibrate(50); // Test vibration
                }
                this.hideSettings();
                this.showSettings();
            });
        }
        elements.push(hapticBtn);

        yPos += 60;

        // Reset button
        const resetBtn = this.scene.add.text(width / 2, yPos, "↻ Reset ke Default", {
            fontFamily: UI.FONT_FAMILY,
            fontSize: "14px",
            color: "#888888"
        }).setOrigin(0.5).setInteractive({ useHandCursor: true });
        resetBtn.on('pointerdown', () => {
            settings.resetToDefaults();
            this.hideSettings();
            this.showSettings();
        });
        elements.push(resetBtn);

        // Close button
        const closeBtn = this.scene.add.text(width / 2, height - 80, "✖ TUTUP", {
            fontFamily: UI.FONT_FAMILY,
            fontSize: "24px",
            color: "#ff4444"
        }).setOrigin(0.5).setInteractive({ useHandCursor: true });
        closeBtn.on('pointerdown', () => {
            this.hideSettings();
            this.showPauseOverlay();
        });
        elements.push(closeBtn);

        this.settingsOverlay = this.scene.add.container(0, 0, elements).setDepth(1100);
    }

    public hideSettings(): void {
        if (this.settingsOverlay) {
            this.settingsOverlay.destroy();
            this.settingsOverlay = null;
        }
    }
}
