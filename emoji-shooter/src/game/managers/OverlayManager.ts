import Phaser from "phaser";
import MainScene from "../scenes/MainScene";
import { inputEventBus, INPUT_EVENTS } from "../inputEventBus";
import type { GameAction } from "../inputEventBus";

/**
 * OverlayManager - Opens and closes the tutorial and pause screens
 * The screens themselves are drawn by React (components/GameDialog.tsx)
 */
export default class OverlayManager {
    private scene: MainScene;
    private isTutorialOpen: boolean = false;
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
        this.setupActions();
    }

    private setupKeybindings(): void {
        if (this.scene.input.keyboard) {
            this.escKey = this.scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ESC);
            this.escKey.on('down', () => {
                if (!this.scene.isGameOver) {
                    if (this.isTutorialOpen) {
                        this.closeTutorial();
                    } else {
                        this.onPauseToggle();
                    }
                }
            });
        }
    }

    // Buttons on the React screens
    private setupActions(): void {
        const handleAction = (action: GameAction) => {
            switch (action) {
                case 'pause':
                    if (!this.scene.isPaused && !this.scene.isGameOver) this.onPauseToggle();
                    break;
                case 'resume':
                    this.onResume();
                    break;
                case 'restart':
                    this.hidePauseOverlay();
                    this.onRestart();
                    break;
                case 'close-help':
                    this.closeTutorial();
                    break;
            }
        };
        const stopListening = () => inputEventBus.off(INPUT_EVENTS.ACTION, handleAction);

        inputEventBus.on(INPUT_EVENTS.ACTION, handleAction);
        // The scene makes a new manager on every restart
        this.scene.events.once(Phaser.Scenes.Events.SHUTDOWN, stopListening);
        this.scene.events.once(Phaser.Scenes.Events.DESTROY, stopListening);
    }

    // ==================== TUTORIAL ====================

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

        this.isTutorialOpen = true;
        inputEventBus.emit(INPUT_EVENTS.SCREEN, { name: 'help' });
    }

    public closeTutorial(): void {
        this.isTutorialOpen = false;
        inputEventBus.emit(INPUT_EVENTS.SCREEN, null);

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
        inputEventBus.emit(INPUT_EVENTS.SCREEN, { name: 'pause' });
    }

    public hidePauseOverlay(): void {
        inputEventBus.emit(INPUT_EVENTS.SCREEN, null);
    }
}
