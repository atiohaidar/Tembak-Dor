import Phaser from "phaser";
import Player from "../prefabs/Player";
import Bullet from "../prefabs/Bullet";
import Enemy from "../prefabs/Enemy";
import ZigzagEnemy from "../prefabs/ZigzagEnemy";
import TankEnemy from "../prefabs/TankEnemy";
import ShooterEnemy from "../prefabs/ShooterEnemy";
import Boss from "../prefabs/Boss";
import PowerUp from "../prefabs/PowerUp";
import type { PowerUpType } from "../prefabs/PowerUp";
import { GAME, EFFECTS, UI, POWERUPS } from "../GameConfig";

export default class MainScene extends Phaser.Scene {
    private player!: Player;
    private bullets!: Phaser.Physics.Arcade.Group;
    private enemies!: Phaser.Physics.Arcade.Group;
    private enemyBullets!: Phaser.Physics.Arcade.Group;
    private powerUps!: Phaser.Physics.Arcade.Group;

    private score: number = 0;
    private lives: number = GAME.STARTING_LIVES;

    // Wave System
    private wave: number = 1;
    private enemiesKilledThisWave: number = 0;
    private currentSpawnInterval: number = GAME.SPAWN_INTERVAL;
    private spawnTimer!: Phaser.Time.TimerEvent;

    // Combo System
    private combo: number = 0;
    private comboDecayTimer: number = 0;
    private maxCombo: number = 0;

    // Power-up states
    private activePowerUps: Map<PowerUpType, Phaser.Time.TimerEvent> = new Map();
    private hasShield: boolean = false;
    private hasDoubleShot: boolean = false;
    private hasMultiShot: boolean = false;
    private isTimeFreeze: boolean = false;
    private speedMultiplier: number = 1;

    // UI
    private hudBackground!: Phaser.GameObjects.Graphics;
    private progressBar!: Phaser.GameObjects.Container;
    private progressBarFill!: Phaser.GameObjects.Graphics;
    private scoreText!: Phaser.GameObjects.Text;
    private livesText!: Phaser.GameObjects.Text;
    private waveText!: Phaser.GameObjects.Text;
    private comboText!: Phaser.GameObjects.Text;
    private isGameOver: boolean = false;
    private isPaused: boolean = false;
    private pauseOverlay: Phaser.GameObjects.Container | null = null;
    private escKey!: Phaser.Input.Keyboard.Key;

    // Visual
    private explosionEmitter!: Phaser.GameObjects.Particles.ParticleEmitter;
    private shieldGraphic: Phaser.GameObjects.Arc | null = null;
    private boss: Boss | null = null;

    // Tutorial
    private tutorialOverlay: Phaser.GameObjects.Container | null = null;
    private helpButton!: Phaser.GameObjects.Text;
    private static readonly TUTORIAL_SHOWN_KEY = "emoji-shooter-tutorial-shown";

    constructor() {
        super("MainScene");
    }

    create() {
        this.resetGameState();
        this.createTextures();
        this.createGroups();
        this.createPlayer();
        this.createUI();
        this.createStarfield();
        this.setupCollisions();
        this.setupPauseMenu();
        this.createHelpButton();

        // Show tutorial only on first visit
        if (!this.hasSeenTutorial()) {
            this.showTutorial();
            this.markTutorialAsSeen();
        } else {
            this.startWave();
        }

        this.scale.on('resize', this.handleResize, this);
    }

    private resetGameState(): void {
        this.isGameOver = false;
        this.score = 0;
        this.lives = GAME.STARTING_LIVES;
        this.wave = 1;
        this.enemiesKilledThisWave = 0;
        this.combo = 0;
        this.maxCombo = 0;
        this.hasShield = false;
        this.hasDoubleShot = false;
        this.speedMultiplier = 1;
        this.currentSpawnInterval = GAME.SPAWN_INTERVAL;
        this.activePowerUps.clear();
        this.isPaused = false;
    }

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

        this.explosionEmitter = this.add.particles(0, 0, 'particle_orange', {
            lifespan: 800,
            speed: { min: 100, max: 300 },
            angle: { min: 0, max: 360 },
            scale: { start: 1.5, end: 0 },
            alpha: { start: 1, end: 0 },
            blendMode: 'ADD',
            emitting: false,
            gravityY: 100
        });
    }

    private createGroups(): void {
        this.bullets = this.physics.add.group({
            classType: Bullet,
            runChildUpdate: true,
            maxSize: 50 // Reuse up to 50 bullets
        });
        this.enemies = this.physics.add.group({ runChildUpdate: true });
        this.enemyBullets = this.physics.add.group({ runChildUpdate: true });
        this.powerUps = this.physics.add.group({ runChildUpdate: true });
    }

    private createPlayer(): void {
        const startX = this.scale.width / 2;
        const startY = this.scale.height - 50;
        this.player = new Player(this, startX, startY, this.bullets);
    }

    private createUI(): void {
        const width = this.scale.width;

        // 1. HUD Background Panel
        this.hudBackground = this.add.graphics();
        this.hudBackground.fillStyle(UI.COLORS.PANEL_BG, UI.COLORS.PANEL_ALPHA);
        this.hudBackground.fillRect(0, 0, width, UI.HUD_HEIGHT);
        this.hudBackground.setDepth(10); // Ensure it's above game elements

        const fontStyle = {
            fontFamily: UI.FONT_FAMILY,
            fontSize: UI.SCORE.FONT_SIZE,
            color: UI.SCORE.COLOR,
        };

        // 2. Score (Left)
        this.scoreText = this.add.text(20, 20, "SKOR: 0", fontStyle);
        this.scoreText.setDepth(11);

        // 3. Lives (Right) - Using Hearts
        const hearts = UI.ICONS.HEART.repeat(this.lives);
        this.livesText = this.add.text(width - 20, 20, hearts, {
            ...fontStyle,
            fontSize: UI.LIVES.FONT_SIZE
        }).setOrigin(1, 0); // Align right
        this.livesText.setDepth(11);

        // 4. Wave Info (Center Top)
        this.waveText = this.add.text(width / 2, 10, `GELOMBANG ${this.wave}`, {
            ...fontStyle,
            fontSize: "16px",
            color: "#00ffff"
        }).setOrigin(0.5, 0);
        this.waveText.setDepth(11);

        // 5. Wave Progress Bar (Center Bottom of HUD)
        this.createProgressBar(width);

        // Combo display (Below HUD)
        this.comboText = this.add.text(20, UI.HUD_HEIGHT + 10, "",
            { ...fontStyle, fontSize: "16px", color: "#ffff00" });
        this.comboText.setDepth(10);
    }

    private createProgressBar(width: number): void {
        const barWidth = 300;
        const barHeight = 6;
        const barX = (width - barWidth) / 2;
        const barY = 35;

        // Container
        this.progressBar = this.add.container(0, 0);
        this.progressBar.setDepth(11);

        // Background/Border
        const bg = this.add.graphics();
        bg.fillStyle(UI.COLORS.PROGRESS_BAR_BG, 1);
        bg.fillRect(barX, barY, barWidth, barHeight);
        bg.lineStyle(1, UI.COLORS.PROGRESS_BAR_BORDER, 0.5);
        bg.strokeRect(barX, barY, barWidth, barHeight);
        this.progressBar.add(bg);

        // Fill
        this.progressBarFill = this.add.graphics();
        this.updateProgressBarFill(0); // Start empty
        this.progressBar.add(this.progressBarFill);
    }

    private updateProgressBarFill(percentage: number): void {
        this.progressBarFill.clear();

        const width = this.scale.width;
        const barWidth = 300;
        const barHeight = 6;
        const barX = (width - barWidth) / 2;
        const barY = 35;

        const fillWidth = Math.max(0, Math.min(percentage, 1)) * barWidth;

        this.progressBarFill.fillStyle(UI.COLORS.PROGRESS_BAR_FILL, 1);
        this.progressBarFill.fillRect(barX, barY, fillWidth, barHeight);
    }

    // ==================== TUTORIAL SYSTEM ====================
    private hasSeenTutorial(): boolean {
        try {
            return localStorage.getItem(MainScene.TUTORIAL_SHOWN_KEY) === "true";
        } catch {
            return false;
        }
    }

    private markTutorialAsSeen(): void {
        try {
            localStorage.setItem(MainScene.TUTORIAL_SHOWN_KEY, "true");
        } catch {
            // localStorage not available
        }
    }

    private createHelpButton(): void {
        this.helpButton = this.add.text(this.scale.width - 40, 60, "❓", {
            fontSize: "32px"
        }).setOrigin(0.5).setInteractive({ useHandCursor: true }).setDepth(100);

        this.helpButton.on('pointerover', () => this.helpButton.setScale(1.2));
        this.helpButton.on('pointerout', () => this.helpButton.setScale(1));
        this.helpButton.on('pointerdown', () => {
            if (!this.tutorialOverlay) {
                this.showTutorial();
            }
        });
    }

    private showTutorial(): void {
        const width = this.scale.width;
        const height = this.scale.height;

        // Pause the game state
        this.isPaused = true;
        this.physics.pause();
        if (this.spawnTimer) this.spawnTimer.paused = true;

        // Dark overlay
        const bg = this.add.graphics();
        bg.fillStyle(0x000000, 0.85);
        bg.fillRect(0, 0, width, height);

        // Title
        const title = this.add.text(width / 2, 60, "📖 CARA BERMAIN", {
            fontFamily: UI.FONT_FAMILY,
            fontSize: "36px",
            color: "#00ffff"
        }).setOrigin(0.5);

        // Controls list
        const controls = [
            "⌨️ KONTROL:",
            "",
            "W A S D  = Gerak ke segala arah",
            "SHIFT    = Sprint (lebih cepat)",
            "SPACE    = Tembak",
            "KLIK     = Tembak ke arah kursor",
            "ESC      = Jeda permainan",
            "",
            "🎯 TUJUAN:",
            "",
            "Tembak semua musuh sebelum lolos!",
            "Kumpulkan power-up untuk bonus.",
            "Bertahan selama mungkin!",
            "",
            "💡 POWER-UP:",
            "",
            "🛡️ Shield  ⚡ Speed  💣 Bomb",
            "🔫 Double  🎯 Multi  ❤️ Nyawa"
        ];

        const controlsText = this.add.text(width / 2, height / 2 - 50, controls.join("\n"), {
            fontFamily: UI.FONT_FAMILY,
            fontSize: "14px",
            color: "#ffffff",
            align: "center",
            lineSpacing: 8
        }).setOrigin(0.5);

        // Start button
        const startBtn = this.add.text(width / 2, height - 80, "▶ MULAI BERMAIN", {
            fontFamily: UI.FONT_FAMILY,
            fontSize: "24px",
            color: "#00ff00"
        }).setOrigin(0.5).setInteractive({ useHandCursor: true });

        startBtn.on('pointerover', () => startBtn.setScale(1.1));
        startBtn.on('pointerout', () => startBtn.setScale(1));
        startBtn.on('pointerdown', () => this.closeTutorial());

        // Store for cleanup
        this.tutorialOverlay = this.add.container(0, 0, [bg, title, controlsText, startBtn]);
        this.tutorialOverlay.setDepth(999);
    }

    private closeTutorial(): void {
        if (this.tutorialOverlay) {
            this.tutorialOverlay.destroy();
            this.tutorialOverlay = null;
        }
        this.physics.resume();
        if (this.spawnTimer) {
            this.spawnTimer.paused = false;
        } else {
            this.startWave();
        }
        this.isPaused = false;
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

    private setupCollisions(): void {
        this.physics.add.overlap(this.bullets, this.enemies,
            this.handleBulletEnemyCollision as any, undefined, this);
        this.physics.add.overlap(this.player, this.enemies,
            this.handlePlayerEnemyCollision as any, undefined, this);
        this.physics.add.overlap(this.player, this.powerUps,
            this.handlePowerUpCollision as any, undefined, this);
        this.physics.add.overlap(this.player, this.enemyBullets,
            this.handleEnemyBulletCollision as any, undefined, this);

        // Boss collisions
        this.physics.add.overlap(this.bullets, this.enemies, (bullet, enemy) => {
            if (this.boss && enemy === (this.boss as any)) {
                this.handleBulletBossCollision(bullet, this.boss);
            } else {
                this.handleBulletEnemyCollision(bullet, enemy);
            }
        }, undefined, this);
    }

    // ==================== PAUSE MENU ====================
    private setupPauseMenu(): void {
        if (this.input.keyboard) {
            this.escKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ESC);
            this.escKey.on('down', () => {
                if (!this.isGameOver) {
                    if (this.tutorialOverlay) {
                        this.closeTutorial();
                    } else {
                        this.togglePause();
                    }
                }
            });
        }
    }

    private togglePause(): void {
        if (this.isPaused) {
            this.resumeGame();
        } else {
            this.pauseGame();
        }
    }

    private pauseGame(): void {
        this.isPaused = true;
        this.physics.pause();
        if (this.spawnTimer) this.spawnTimer.paused = true;
        this.showPauseOverlay();
    }

    private resumeGame(): void {
        this.isPaused = false;
        this.physics.resume();
        if (this.spawnTimer) this.spawnTimer.paused = false;
        this.hidePauseOverlay();
    }

    private showPauseOverlay(): void {
        const width = this.scale.width;
        const height = this.scale.height;

        // Dark overlay
        const bg = this.add.graphics();
        bg.fillStyle(0x000000, 0.7);
        bg.fillRect(0, 0, width, height);

        // Pause title
        const title = this.add.text(width / 2, height / 2 - 80, "JEDA", {
            fontFamily: UI.FONT_FAMILY,
            fontSize: "48px",
            color: "#fff"
        }).setOrigin(0.5);

        // Resume button
        const resumeBtn = this.add.text(width / 2, height / 2, "▶ LANJUT", {
            fontFamily: UI.FONT_FAMILY,
            fontSize: "24px",
            color: "#00ff00"
        }).setOrigin(0.5).setInteractive({ useHandCursor: true });

        resumeBtn.on('pointerover', () => resumeBtn.setScale(1.1));
        resumeBtn.on('pointerout', () => resumeBtn.setScale(1));
        resumeBtn.on('pointerdown', () => this.resumeGame());

        // Restart button
        const restartBtn = this.add.text(width / 2, height / 2 + 50, "↻ ULANG", {
            fontFamily: UI.FONT_FAMILY,
            fontSize: "24px",
            color: "#ffff00"
        }).setOrigin(0.5).setInteractive({ useHandCursor: true });

        restartBtn.on('pointerover', () => restartBtn.setScale(1.1));
        restartBtn.on('pointerout', () => restartBtn.setScale(1));
        restartBtn.on('pointerdown', () => {
            this.hidePauseOverlay();
            this.scene.restart();
        });

        // Hint
        const hint = this.add.text(width / 2, height / 2 + 120, "Tekan ESC untuk lanjut", {
            fontFamily: UI.FONT_FAMILY,
            fontSize: "12px",
            color: "#888"
        }).setOrigin(0.5);

        // Store in container for cleanup
        this.pauseOverlay = this.add.container(0, 0, [bg, title, resumeBtn, restartBtn, hint]);
        this.pauseOverlay.setDepth(1000);
    }

    private hidePauseOverlay(): void {
        if (this.pauseOverlay) {
            this.pauseOverlay.destroy();
            this.pauseOverlay = null;
        }
    }

    private handleResize(gameSize: Phaser.Structs.Size): void {
        const width = gameSize.width;

        // Resize HUD Background
        if (this.hudBackground) {
            this.hudBackground.clear();
            this.hudBackground.fillStyle(UI.COLORS.PANEL_BG, UI.COLORS.PANEL_ALPHA);
            this.hudBackground.fillRect(0, 0, width, UI.HUD_HEIGHT);
        }

        // Reposition UI Elements
        if (this.livesText) this.livesText.setX(width - 20);
        if (this.waveText) this.waveText.setX(width / 2);

        // Recreate Progress Bar (simplest way to recenter)
        if (this.progressBar) {
            this.progressBar.destroy();
            this.createProgressBar(width);
        }

        // Update Combo Text position if needed
        if (this.comboText) {
            this.comboText.setY(UI.HUD_HEIGHT + 10);
        }

        if (this.player) {
            this.player.y = gameSize.height - 50;
            this.physics.world.setBounds(0, 0, gameSize.width, gameSize.height);
        }
    }

    // ==================== WAVE SYSTEM ====================
    private startWave(): void {
        this.enemiesKilledThisWave = 0;

        // Calculate spawn interval based on wave
        this.currentSpawnInterval = Math.max(
            GAME.WAVE.MIN_SPAWN_INTERVAL,
            GAME.SPAWN_INTERVAL - (this.wave - 1) * GAME.WAVE.SPAWN_RATE_DECREASE
        );

        if (this.spawnTimer) this.spawnTimer.destroy();
        this.spawnTimer = this.time.addEvent({
            delay: this.currentSpawnInterval,
            loop: true,
            callback: this.spawnEnemy,
            callbackScope: this
        });

        // Wave announcement
        this.showWaveAnnouncement();
    }

    private showWaveAnnouncement(): void {
        const text = this.add.text(this.scale.width / 2, this.scale.height / 2,
            `GELOMBANG ${this.wave}`, {
            fontFamily: UI.FONT_FAMILY,
            fontSize: "48px",
            color: "#00ffff",
            stroke: "#000",
            strokeThickness: 4
        }).setOrigin(0.5);

        this.tweens.add({
            targets: text,
            scale: { from: 0, to: 1.5 },
            alpha: { from: 1, to: 0 },
            duration: 1500,
            ease: "Power2",
            onComplete: () => text.destroy()
        });
    }

    private checkWaveComplete(): void {
        // Update progress bar
        const progress = this.enemiesKilledThisWave / GAME.WAVE.ENEMIES_PER_WAVE;
        this.updateProgressBarFill(progress);

        if (this.enemiesKilledThisWave >= GAME.WAVE.ENEMIES_PER_WAVE) {
            this.wave++;
            this.waveText.setText(`GELOMBANG ${this.wave}`);
            this.updateProgressBarFill(0); // Reset bar

            // Spawn boss every 5 waves
            if (this.wave % GAME.WAVE.BOSS_EVERY_N_WAVES === 0) {
                this.spawnBoss();
            } else {
                this.startWave();
            }
        }
    }

    // ==================== BOSS SYSTEM ====================
    private spawnBoss(): void {
        const bossText = this.add.text(this.scale.width / 2, this.scale.height / 2,
            "⚠️ BOSS DATANG ⚠️", {
            fontFamily: UI.FONT_FAMILY,
            fontSize: "32px",
            color: "#ff0000",
            stroke: "#000",
            strokeThickness: 4
        }).setOrigin(0.5);

        this.tweens.add({
            targets: bossText,
            scale: { from: 0, to: 1.5 },
            duration: 1000,
            yoyo: true,
            onComplete: () => {
                bossText.destroy();

                // Spawn boss
                this.boss = new Boss(
                    this,
                    this.scale.width / 2,
                    -100,
                    this.enemyBullets,
                    this.player
                );
                this.enemies.add(this.boss as any);
            }
        });
    }

    private handleBulletBossCollision(bulletObj: any, boss: Boss): void {
        bulletObj.destroy();

        const isDead = boss.takeDamage(1); // Regular damage

        // Flash boss
        this.tweens.add({
            targets: boss,
            alpha: { from: 0.5, to: 1 },
            duration: 50,
            yoyo: true
        });

        if (isDead) {
            this.createExplosion(boss.x, boss.y);
            this.createFloatingText(boss.x, boss.y, `BOSS KALAH!`, "#ffff00");

            this.score += boss.scoreValue;
            this.updateScoreDisplay();

            boss.destroy();
            this.boss = null;

            // Resume regular waves
            this.time.delayedCall(3000, () => {
                this.startWave();
            });
        }
    }

    // ==================== COMBO SYSTEM ====================
    private addCombo(): void {
        this.combo++;
        if (this.combo > this.maxCombo) this.maxCombo = this.combo;
        this.comboDecayTimer = GAME.COMBO.DECAY_TIME;
        this.updateComboDisplay();
    }

    private resetCombo(): void {
        this.combo = 0;
        this.updateComboDisplay();
    }

    private updateComboDisplay(): void {
        if (this.combo >= 2) {
            const multiplier = Math.min(this.combo, GAME.COMBO.MAX_MULTIPLIER);
            this.comboText.setText(`KOMBO x${multiplier}`);
            this.comboText.setAlpha(1);

            // Pop effect
            this.tweens.add({
                targets: this.comboText,
                scale: { from: 1.3, to: 1 },
                duration: 100
            });
        } else {
            this.comboText.setText("");
        }
    }

    private getComboMultiplier(): number {
        return Math.min(this.combo, GAME.COMBO.MAX_MULTIPLIER);
    }

    // ==================== ENEMY SPAWNING ====================
    private spawnEnemy(): void {
        if (this.isGameOver || this.isPaused) return;

        const width = this.scale.width;
        const x = Phaser.Math.Between(50, width - 50);

        // Random enemy type based on wave
        let enemy: Phaser.GameObjects.Text;
        const roll = Math.random();
        const waveMultiplier = this.wave;
        let velocityY = 150 + waveMultiplier * GAME.WAVE.ENEMY_SPEED_INCREASE;

        if (this.wave >= 3 && roll < 0.15) {
            // Shooter enemy (15% chance after wave 3)
            enemy = new ShooterEnemy(this, x, -50, this.enemyBullets, this.player, waveMultiplier);
        } else if (this.wave >= 2 && roll < 0.30) {
            // Tank enemy (15% chance after wave 2)
            enemy = new TankEnemy(this, x, -50, waveMultiplier);
        } else if (roll < 0.45) {
            // Zigzag enemy (15% base chance)
            enemy = new ZigzagEnemy(this, x, -50, waveMultiplier);
        } else {
            // Basic enemy
            enemy = new Enemy(this, x, -50);
        }

        // Add to group FIRST
        this.enemies.add(enemy);

        // Then ensure body is enabled and set velocity
        const body = enemy.body as Phaser.Physics.Arcade.Body;
        if (body) {
            body.enable = true;
            body.setVelocityY(velocityY);
        }

        // Spawn effect (only affects visual scale, not physics)
        this.tweens.add({
            targets: enemy,
            scale: { from: 0, to: 1 },
            duration: 400,
            ease: 'Back.out'
        });
    }

    // ==================== POWER-UPS ====================
    private spawnPowerUp(x: number, y: number): void {
        if (Math.random() > POWERUPS.DROP_CHANCE) return;

        const type = PowerUp.getRandomType();
        const powerUp = new PowerUp(this, x, y, type);
        this.powerUps.add(powerUp);
    }

    private handlePowerUpCollision(_player: any, powerUp: PowerUp): void {
        const type = powerUp.powerUpType;

        // Cancel existing timer if any
        const existingTimer = this.activePowerUps.get(type);
        if (existingTimer) existingTimer.destroy();

        this.activatePowerUp(type, powerUp.getDuration());
        this.createFloatingText(powerUp.x, powerUp.y, type.replace("_", " "), "#00ff00");
        powerUp.destroy();
    }

    private activatePowerUp(type: PowerUpType, duration: number): void {
        switch (type) {
            case "DOUBLE_SHOT":
                this.hasDoubleShot = true;
                this.player.hasDoubleShot = true;
                break;
            case "SHIELD":
                this.hasShield = true;
                this.showShieldEffect();
                break;
            case "SPEED_BOOST":
                this.speedMultiplier = POWERUPS.TYPES.SPEED_BOOST.multiplier;
                break;
            case "BOMB":
                this.triggerBomb();
                return; // No duration
            case "TIME_FREEZE":
                this.triggerTimeFreeze();
                break;
            case "MULTI_SHOT":
                this.hasMultiShot = true;
                this.player.hasMultiShot = true;
                break;
            case "EXTRA_LIFE":
                this.triggerExtraLife();
                return; // No duration
        }

        if (duration > 0) {
            const timer = this.time.delayedCall(duration, () => {
                this.deactivatePowerUp(type);
            });
            this.activePowerUps.set(type, timer);
        }
    }

    private deactivatePowerUp(type: PowerUpType): void {
        switch (type) {
            case "DOUBLE_SHOT":
                this.hasDoubleShot = false;
                this.player.hasDoubleShot = false;
                break;
            case "SHIELD":
                this.hasShield = false;
                if (this.shieldGraphic) {
                    this.shieldGraphic.destroy();
                    this.shieldGraphic = null;
                }
                break;
            case "SPEED_BOOST":
                this.speedMultiplier = 1;
                break;
            case "TIME_FREEZE":
                this.isTimeFreeze = false;
                // Restore enemy speeds
                this.enemies.children.each((enemy: any) => {
                    const body = enemy.body as Phaser.Physics.Arcade.Body;
                    if (body) {
                        body.velocity.y /= POWERUPS.TYPES.TIME_FREEZE.slowFactor;
                    }
                    return true;
                });
                break;
            case "MULTI_SHOT":
                this.hasMultiShot = false;
                this.player.hasMultiShot = false;
                break;
        }
        this.activePowerUps.delete(type);
    }

    private showShieldEffect(): void {
        if (this.shieldGraphic) this.shieldGraphic.destroy();
        this.shieldGraphic = this.add.circle(this.player.x, this.player.y, 40, 0x00ffff, 0.3);
        this.shieldGraphic.setStrokeStyle(2, 0x00ffff, 1);
    }

    private triggerBomb(): void {
        // Flash screen
        this.cameras.main.flash(500, 255, 255, 255);
        this.cameras.main.shake(300, 0.02);

        // Destroy all enemies
        this.enemies.children.each((enemy: any) => {
            this.createExplosion(enemy.x, enemy.y);
            this.score += enemy.scoreValue || GAME.KILL_SCORE;
            enemy.destroy();
            return true;
        });

        this.updateScoreDisplay();
    }

    private triggerTimeFreeze(): void {
        this.isTimeFreeze = true;

        // Visual effect - tint screen blue
        this.cameras.main.flash(200, 100, 100, 255, false);

        // Slow down all enemies
        this.enemies.children.each((enemy: any) => {
            const body = enemy.body as Phaser.Physics.Arcade.Body;
            if (body) {
                body.velocity.y *= POWERUPS.TYPES.TIME_FREEZE.slowFactor;
            }
            return true;
        });

        // Slow enemy bullets
        this.enemyBullets.children.each((bullet: any) => {
            const body = bullet.body as Phaser.Physics.Arcade.Body;
            if (body) {
                body.velocity.scale(POWERUPS.TYPES.TIME_FREEZE.slowFactor);
            }
            return true;
        });
    }

    private triggerExtraLife(): void {
        this.lives++;
        const hearts = UI.ICONS.HEART.repeat(this.lives);
        this.livesText.setText(hearts);

        // Heart animation
        this.cameras.main.flash(200, 255, 100, 100, false);
        this.tweens.add({
            targets: this.livesText,
            scale: { from: 1.5, to: 1 },
            duration: 300,
            ease: 'Back.out'
        });
    }

    // ==================== UPDATE ====================
    update(_time: number, delta: number): void {
        if (this.isGameOver) return;

        this.player.update();

        // Update shield position
        if (this.shieldGraphic && this.hasShield) {
            this.shieldGraphic.setPosition(this.player.x, this.player.y);
        }

        // Combo decay
        if (this.combo > 0) {
            this.comboDecayTimer -= delta;
            if (this.comboDecayTimer <= 0) {
                this.resetCombo();
            }
        }

        // Check enemies off screen
        const height = this.scale.height;
        this.enemies.children.each((child: any) => {
            if (child.y > height + 50) {
                this.reduceLives();
                this.resetCombo();
                child.destroy();
            }
            return true;
        });

        // Clean up enemy bullets
        this.enemyBullets.children.each((bullet: any) => {
            if (bullet.y > height + 50 || bullet.y < -50) {
                bullet.destroy();
            }
            return true;
        });

        // Clean up power-ups
        this.powerUps.children.each((powerUp: any) => {
            if (powerUp.y > height + 50) {
                powerUp.destroy();
            }
            return true;
        });
    }

    // ==================== COLLISIONS ====================
    private handleBulletEnemyCollision(bulletObj: any, enemyObj: any): void {
        bulletObj.destroy();

        // Check if enemy has HP system
        if (typeof enemyObj.takeDamage === 'function') {
            const isDead = enemyObj.takeDamage(1);
            if (!isDead) {
                // Enemy survived, just flash
                return;
            }
        }

        // Enemy killed
        this.createExplosion(enemyObj.x, enemyObj.y);

        const baseScore = enemyObj.scoreValue || GAME.KILL_SCORE;
        const multiplier = this.getComboMultiplier();
        const finalScore = baseScore * Math.max(1, multiplier);

        this.createFloatingText(enemyObj.x, enemyObj.y, `+${finalScore}`);

        this.score += finalScore;
        this.updateScoreDisplay();

        this.addCombo();
        this.enemiesKilledThisWave++;
        this.checkWaveComplete();

        // Chance to spawn power-up
        this.spawnPowerUp(enemyObj.x, enemyObj.y);

        enemyObj.destroy();
    }

    private handlePlayerEnemyCollision(_player: any, enemy: any): void {
        if (this.hasShield) {
            // Shield absorbs hit
            this.hasShield = false;
            if (this.shieldGraphic) {
                this.shieldGraphic.destroy();
                this.shieldGraphic = null;
            }
            this.createExplosion(enemy.x, enemy.y);
            enemy.destroy();
            return;
        }

        this.createExplosion(_player.x, _player.y);
        this.handleGameOver();
    }

    private handleEnemyBulletCollision(_player: any, bullet: any): void {
        bullet.destroy();

        if (this.hasShield) {
            this.hasShield = false;
            if (this.shieldGraphic) {
                this.shieldGraphic.destroy();
                this.shieldGraphic = null;
            }
            return;
        }

        this.reduceLives();
        this.resetCombo();
    }

    // ==================== UTILITIES ====================
    private reduceLives(): void {
        this.lives--;
        this.livesText.setText(`NYAWA: ${this.lives}`);
        this.cameras.main.shake(300, 0.01);
        this.cameras.main.flash(200, 255, 0, 0);

        if (this.lives <= 0) {
            this.handleGameOver();
        }
    }

    private updateScoreDisplay(): void {
        this.scoreText.setText(`SKOR: ${this.score}`);
        this.tweens.add({
            targets: this.scoreText,
            scale: { from: UI.SCORE.POP_SCALE, to: 1 },
            duration: UI.SCORE.POP_DURATION,
            ease: 'Back.out'
        });
    }

    private createFloatingText(x: number, y: number, message: string, color: string = "#ffff00"): void {
        const text = this.add.text(x, y, message, {
            fontFamily: UI.FONT_FAMILY,
            fontSize: UI.FLOATING_TEXT.FONT_SIZE,
            color: color,
            stroke: "#000",
            strokeThickness: 2
        }).setOrigin(0.5);

        this.tweens.add({
            targets: text,
            y: y - UI.FLOATING_TEXT.RISE_DISTANCE,
            alpha: { from: 1, to: 0 },
            duration: UI.FLOATING_TEXT.DURATION,
            ease: 'Quad.out',
            onComplete: () => text.destroy()
        });
    }

    private createExplosion(x: number, y: number): void {
        this.explosionEmitter.explode(EFFECTS.EXPLOSION.PARTICLE_COUNT, x, y);
        this.cameras.main.shake(
            EFFECTS.SHAKE.MEDIUM.duration,
            EFFECTS.SHAKE.MEDIUM.intensity
        );
    }

    private handleGameOver(): void {
        if (this.isGameOver) return;

        this.isGameOver = true;
        this.physics.pause();
        if (this.spawnTimer) this.spawnTimer.destroy();
        this.player.setTint(0xff0000);

        // Game over text with stats
        const gameOverText = `PERMAINAN SELESAI\n\nSkor Akhir: ${this.score}\nGelombang: ${this.wave}\nKombo Maks: ${this.maxCombo}x\n\nKlik untuk Ulang`;

        this.add.text(this.scale.width / 2, this.scale.height / 2, gameOverText, {
            fontFamily: UI.FONT_FAMILY,
            fontSize: "32px",
            color: "#ff0000",
            align: "center"
        }).setOrigin(0.5);

        this.input.once("pointerdown", () => {
            this.scene.restart();
        });
    }
}
