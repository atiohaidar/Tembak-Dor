import Phaser from "phaser";
import Player from "../prefabs/Player";
import Bullet from "../prefabs/Bullet";
import { UI } from "../GameConfig";
import EffectManager from "../managers/EffectManager";
import WaveManager from "../managers/WaveManager";
import UIManager from "../managers/UIManager";
import PowerUpManager from "../managers/PowerUpManager";
import GameDataManager from "../managers/GameDataManager";
import HapticManager from "../managers/HapticManager";
import TransitionManager from "../managers/TransitionManager";
import StatsManager from "../managers/StatsManager";
import CollisionManager from "../managers/CollisionManager";
import AudioManager from "../managers/AudioManager";

export default class MainScene extends Phaser.Scene {
    // Groups
    private player!: Player;
    private bullets!: Phaser.Physics.Arcade.Group;
    private enemies!: Phaser.Physics.Arcade.Group;
    private enemyBullets!: Phaser.Physics.Arcade.Group;
    private powerUps!: Phaser.Physics.Arcade.Group;
    private coins!: Phaser.Physics.Arcade.Group;

    // Managers (public for cross-manager access)
    public effectManager!: EffectManager;
    public waveManager!: WaveManager;
    public uiManager!: UIManager;
    public powerUpManager!: PowerUpManager;
    public transitionManager!: TransitionManager;
    public statsManager!: StatsManager;
    public collisionManager!: CollisionManager;
    public audioManager!: AudioManager;

    // State
    private isGameOver: boolean = false;
    public isPaused: boolean = false;

    constructor() {
        super("MainScene");
    }

    // ==================== LIFECYCLE ====================

    preload(): void {
        // Preload audio files
        AudioManager.preloadSounds(this);
    }

    create() {
        this.isGameOver = false;
        this.isPaused = false;

        this.createTextures();
        this.createGroups();
        this.createPlayer();
        this.createStarfield();

        // Initialize Managers
        this.initializeManagers();

        // Apply purchased upgrades
        this.applyStartingUpgrades();

        // Initial UI Update
        this.uiManager.updateScore(this.statsManager.getScore());
        this.uiManager.updateLives(this.statsManager.getLives());
        this.uiManager.updateWave(this.waveManager.wave);

        // Check Tutorial or Start Wave
        if (!this.uiManager.checkShowTutorial()) {
            this.waveManager.startWave();
        }

        this.scale.on('resize', this.handleResize, this);

        // Fade in
        this.transitionManager.fadeIn(500);
    }

    private initializeManagers(): void {
        // Stats Manager
        this.statsManager = new StatsManager();
        this.statsManager.setCallbacks(
            (score) => this.uiManager?.updateScore(score),
            (lives) => this.uiManager?.updateLives(lives),
            (combo) => this.uiManager?.updateCombo(combo),
            (coins) => this.uiManager?.updateCoins(coins)
        );

        // Transition Manager
        this.transitionManager = new TransitionManager(this);

        // Effect Manager
        this.effectManager = new EffectManager(this);

        // Wave Manager
        this.waveManager = new WaveManager(
            this,
            this.enemies,
            this.enemyBullets,
            this.player,
            (wave) => this.uiManager?.showWaveAnnouncement(wave)
        );

        // UI Manager
        this.uiManager = new UIManager(
            this,
            () => this.setPaused(!this.isPaused),
            () => this.setPaused(false),
            () => this.scene.restart()
        );

        // PowerUp Manager
        this.powerUpManager = new PowerUpManager(
            this,
            this.powerUps,
            this.enemies,
            this.enemyBullets,
            this.player
        );

        // Audio Manager
        this.audioManager = new AudioManager(this);
        this.audioManager.init();

        // Collision Manager
        this.collisionManager = new CollisionManager(this);
        this.collisionManager.setupCollisions(
            this.bullets,
            this.enemies,
            this.player,
            this.powerUps,
            this.enemyBullets,
            this.coins
        );
    }

    private applyStartingUpgrades(): void {
        const gameData = GameDataManager.getInstance();
        if (gameData.shouldStartWithShield()) {
            this.powerUpManager.activateShieldFromUpgrade();
        }
    }

    update(_time: number, delta: number): void {
        if (this.isGameOver) return;

        this.player.update();
        this.powerUpManager?.update(_time, delta);
        this.statsManager.updateComboDecay(delta);

        // Check enemies off screen
        this.checkEnemiesOffScreen();
        this.cleanupEnemyBullets();
    }

    // ==================== GAME STATE ====================

    public setPaused(paused: boolean): void {
        this.isPaused = paused;
        if (paused) {
            this.physics.pause();
            this.waveManager.pause();
            this.uiManager.showPauseOverlay();
        } else {
            this.physics.resume();
            this.waveManager.resume();
            this.uiManager.hidePauseOverlay();
        }
    }

    /**
     * Called by CollisionManager or StatsManager when player should die
     */
    public triggerGameOver(): void {
        if (this.isGameOver) return;

        this.isGameOver = true;
        this.physics.pause();
        this.waveManager.destroy();
        this.player.setTint(0xff0000);
        HapticManager.onGameOver();
        this.audioManager?.playGameOver();

        this.showGameOverScreen();
    }

    private showGameOverScreen(): void {
        const stats = this.statsManager.getStats(this.waveManager.wave);
        const time = this.statsManager.getTimeSurvived();

        const gameData = GameDataManager.getInstance();
        const isNewHighScore = gameData.updateHighScore(stats.score);
        const highScore = gameData.getHighScore();

        const width = this.scale.width;
        const height = this.scale.height;

        this.transitionManager.fadeOut(300, () => {
            // Background
            const bg = this.add.graphics();
            bg.fillStyle(0x000000, 0.8);
            bg.fillRect(0, 0, width, height);
            bg.setDepth(1999);

            // Stats text
            const gameOverText = [
                isNewHighScore ? "🏆 REKOR BARU! 🏆" : "💀 PERMAINAN SELESAI",
                "",
                `📊 STATISTIK`,
                `━━━━━━━━━━━━━━━`,
                `⭐ Skor: ${stats.score}`,
                `🏅 Rekor: ${highScore}`,
                `👾 Musuh: ${stats.enemiesKilled}`,
                `⏱️ Waktu: ${time.formatted}`,
                `🌊 Wave: ${stats.waveReached}`,
                `🔥 Kombo: ${stats.maxCombo}x`,
                `🪙 Koin: +${stats.sessionCoins}`,
                "",
                "Klik untuk Ulang"
            ].join("\n");

            this.add.text(width / 2, height / 2, gameOverText, {
                fontFamily: UI.FONT_FAMILY,
                fontSize: "18px",
                color: isNewHighScore ? "#ffd700" : "#ffffff",
                align: 'center',
                lineSpacing: 6
            }).setOrigin(0.5).setDepth(2000);

            this.transitionManager.fadeIn(300);
        });

        this.input.once('pointerdown', () => {
            this.transitionManager.fadeOut(300, () => {
                this.scene.restart();
            });
        });
    }

    // ==================== HELPERS ====================

    public addScore(amount: number): void {
        this.statsManager.addScore(amount);
    }

    public addLife(): void {
        this.statsManager.addLife();
    }

    public getCoinsGroup(): Phaser.Physics.Arcade.Group {
        return this.coins;
    }

    private checkEnemiesOffScreen(): void {
        const height = this.scale.height;
        this.enemies.children.each((child: any) => {
            if (child.active && child.y > height + 50) {
                this.effectManager.createEscapeEffect(child.x);
                this.audioManager?.playExplosion();

                const isGameOver = this.statsManager.reduceLives();
                this.statsManager.resetCombo();

                this.cameras.main.shake(300, 0.01);
                this.cameras.main.flash(200, 255, 0, 0);

                child.destroy();

                if (isGameOver) {
                    this.triggerGameOver();
                }
            }
            return true;
        });
    }

    private cleanupEnemyBullets(): void {
        const height = this.scale.height;
        this.enemyBullets.children.each((bullet: any) => {
            if (bullet.active && (bullet.y > height + 50 || bullet.y < -50)) {
                bullet.destroy();
            }
            return true;
        });
    }

    private handleResize(gameSize: Phaser.Structs.Size): void {
        if (this.uiManager) {
            this.uiManager.handleResize(gameSize.width, gameSize.height);
        }
        if (this.player) {
            this.player.y = gameSize.height - 50;
            this.physics.world.setBounds(0, 0, gameSize.width, gameSize.height);
        }
    }

    // ==================== SETUP ====================

    private createTextures(): void {
        const graphics = this.make.graphics({ x: 0, y: 0 });
        graphics.fillStyle(0xffffff, 1);
        graphics.fillCircle(1, 1, 1);
        graphics.generateTexture('star', 2, 2);

        const pGraphics = this.make.graphics({ x: 0, y: 0 });
        pGraphics.fillStyle(0xffaa00, 1);
        pGraphics.fillRect(0, 0, 6, 6);
        pGraphics.generateTexture('particle_orange', 6, 6);

        pGraphics.clear();
        pGraphics.fillStyle(0x00ffff, 1);
        pGraphics.fillRect(0, 0, 4, 4);
        pGraphics.generateTexture('particle', 4, 4);
    }

    private createGroups(): void {
        this.bullets = this.physics.add.group({
            classType: Bullet,
            runChildUpdate: true,
            maxSize: 50
        });
        this.enemies = this.physics.add.group({ runChildUpdate: true });
        this.enemyBullets = this.physics.add.group({ runChildUpdate: true });
        this.powerUps = this.physics.add.group({ runChildUpdate: true });
        this.coins = this.physics.add.group({ runChildUpdate: true });
    }

    private createPlayer(): void {
        const startX = this.scale.width / 2;
        const startY = this.scale.height - 50;
        this.player = new Player(this, startX, startY, this.bullets);
    }

    private createStarfield(): void {
        const width = this.scale.width;

        this.add.particles(0, 0, 'star', {
            x: { min: 0, max: width },
            y: -50,
            lifespan: 10000,
            speedY: { min: 20, max: 50 },
            scale: { min: 0.5, max: 1 },
            alpha: { min: 0.4, max: 0.8 },
            frequency: 100,
            blendMode: 'ADD'
        });

        this.add.particles(0, 0, 'star', {
            x: { min: 0, max: width },
            y: -50,
            lifespan: 5000,
            speedY: { min: 100, max: 150 },
            scale: { min: 1, max: 1.5 },
            alpha: { min: 0.8, max: 1 },
            frequency: 300,
            blendMode: 'ADD'
        });
    }
}
