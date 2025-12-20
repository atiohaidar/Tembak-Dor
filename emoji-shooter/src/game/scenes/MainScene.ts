import Phaser from "phaser";
import Player from "../prefabs/Player";
import Bullet from "../prefabs/Bullet";
import Boss from "../prefabs/Boss";
import PowerUp from "../prefabs/PowerUp";
import type { PowerUpType } from "../prefabs/PowerUp";
import { GAME, UI, POWERUPS } from "../GameConfig";
import EffectManager from "../managers/EffectManager";
import WaveManager from "../managers/WaveManager";
import UIManager from "../managers/UIManager";

export default class MainScene extends Phaser.Scene {
    private player!: Player;
    private bullets!: Phaser.Physics.Arcade.Group;
    private enemies!: Phaser.Physics.Arcade.Group;
    private enemyBullets!: Phaser.Physics.Arcade.Group;
    private powerUps!: Phaser.Physics.Arcade.Group;

    // Managers
    public effectManager!: EffectManager;
    public waveManager!: WaveManager;
    public uiManager!: UIManager;

    private score: number = 0;
    private lives: number = GAME.STARTING_LIVES;
    private isGameOver: boolean = false;
    public isPaused: boolean = false;

    // Combo System (State only)
    private combo: number = 0;
    private comboDecayTimer: number = 0;
    private maxCombo: number = 0;

    // Power-up states
    private activePowerUps: Map<PowerUpType, Phaser.Time.TimerEvent> = new Map();
    private hasShield: boolean = false;
    private shieldGraphic: Phaser.GameObjects.Graphics | Phaser.GameObjects.Shape | null = null;
    private hasDoubleShot: boolean = false;
    private hasMultiShot: boolean = false;
    private isTimeFreeze: boolean = false;
    private speedMultiplier: number = 1;

    constructor() {
        super("MainScene");
    }

    create() {
        this.resetGameState();
        this.createTextures();
        this.createGroups();
        this.createPlayer();
        this.createStarfield();
        this.setupCollisions();

        // 1. Effect Manager
        this.effectManager = new EffectManager(this);

        // 2. Wave Manager
        this.waveManager = new WaveManager(
            this,
            this.enemies,
            this.enemyBullets,
            this.player,
            (wave) => this.uiManager.showWaveAnnouncement(wave)
        );

        // 3. UI Manager
        this.uiManager = new UIManager(
            this,
            () => this.setPaused(!this.isPaused), // onPauseToggle
            () => this.setPaused(false), // onResume
            () => this.scene.restart() // onRestart
        );

        // Initial UI Update
        this.uiManager.updateScore(this.score);
        this.uiManager.updateLives(this.lives);
        this.uiManager.updateWave(this.waveManager.wave);

        // Check Tutorial or Start Wave
        if (this.uiManager.checkShowTutorial()) {
            // Tutorial shown, game paused by UIManager logic
        } else {
            this.waveManager.startWave();
        }

        this.scale.on('resize', this.handleResize, this);
    }

    public setPaused(paused: boolean): void {
        this.isPaused = paused;
        if (paused) {
            this.physics.pause();
            this.waveManager.pause();
        } else {
            this.physics.resume();
            this.waveManager.resume();
        }
    }

    private resetGameState(): void {
        this.isGameOver = false;
        this.score = 0;
        this.lives = GAME.STARTING_LIVES;
        this.combo = 0;
        this.maxCombo = 0;
        this.hasShield = false;
        this.hasDoubleShot = false;
        this.speedMultiplier = 1;
        this.activePowerUps.clear();
        this.isPaused = false;

        // Managers are reset when re-created in create(), or we could add reset methods.
        // Since scene.restart() re-runs create(), new managers are created.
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

        // Particle Orange is used by EffectManager, created here for registry availability.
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
        // We handle this inside handleBulletEnemyCollision by checking type, or separate overwrite?
        // Actually, if Boss is in 'enemies' group, it triggers handleBulletEnemyCollision.
        // We can handle instanceof Boss inside handleBulletEnemyCollision.
        // But the original code had explicit check. Explicit check is safer if we want custom logic.
        // But since we pass both (bullet, enemy) to the callback, we can check there.
        // The previous code had a wrapper callback. I'll stick to a single callback that checks type.
    }



    private handleResize(gameSize: Phaser.Structs.Size): void {
        const width = gameSize.width;

        // Delegate to Managers
        if (this.uiManager) this.uiManager.handleResize(width, gameSize.height);

        if (this.player) {
            this.player.y = gameSize.height - 50;
            this.physics.world.setBounds(0, 0, gameSize.width, gameSize.height);
        }
    }



    private handleBulletBossCollision(bulletObj: any, boss: Boss): void {
        bulletObj.destroy();

        // Use EffectManager for impact
        // this.effectManager.createImpact(boss.x, boss.y); // If implemented

        const isDead = boss.takeDamage(1);

        // Flash boss
        this.tweens.add({
            targets: boss,
            alpha: { from: 0.5, to: 1 },
            duration: 50,
            yoyo: true
        });

        if (isDead) {
            this.effectManager.createExplosion(boss.x, boss.y);
            this.effectManager.createFloatingText(boss.x, boss.y, `BOSS KALAH!`, "#ffff00");

            this.score += boss.scoreValue;
            this.uiManager.updateScore(this.score);

            boss.destroy();
            // this.boss = null; // Removed property

            // Resume regular waves via WaveManager
            this.time.delayedCall(3000, () => {
                this.waveManager.startWave();
            });
        }
    }

    // ==================== COMBO SYSTEM ====================
    private addCombo(): void {
        this.combo++;
        if (this.combo > this.maxCombo) this.maxCombo = this.combo;
        this.comboDecayTimer = GAME.COMBO.DECAY_TIME;
        this.uiManager.updateCombo(this.combo);
    }

    private resetCombo(): void {
        this.combo = 0;
        this.uiManager.updateCombo(0);
    }



    private getComboMultiplier(): number {
        return Math.min(this.combo, GAME.COMBO.MAX_MULTIPLIER);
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
        this.effectManager.createFloatingText(powerUp.x, powerUp.y, type.replace("_", " "), "#00ff00");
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
                // Store graphic from EffectManager
                this.shieldGraphic = this.effectManager.showShieldEffect(this.player.x, this.player.y);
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

    private triggerBomb(): void {
        // Flash screen
        this.cameras.main.flash(500, 255, 255, 255);
        this.cameras.main.shake(300, 0.02);

        // Destroy all enemies
        this.enemies.children.each((enemy: any) => {
            if (enemy.active) {
                this.effectManager.createExplosion(enemy.x, enemy.y);
                this.score += enemy.scoreValue || GAME.KILL_SCORE;
                enemy.destroy();
                this.waveManager.enemiesKilledThisWave++;
            }
            return true;
        });

        this.uiManager.updateScore(this.score);
        this.waveManager.checkWaveComplete();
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
        this.uiManager.updateLives(this.lives);
    }

    // ==================== UPDATE ====================
    update(time: number, delta: number): void {
        if (this.isGameOver) return;

        this.player.update();

        // Update shield position
        if (this.hasShield) {
            // Shield effect is handled by EffectManager, but moving it is tricky if we don't store reference.
            // EffectManager.showShieldEffect returns a graphic.
            // We should store it in EffectManager or MainScene?
            // MainScene previously stored `shieldGraphic`. 
            // I should probably move shield logic entirely to Player or EffectManager.
            // For now, let's just not update position or assume EffectManager handles it?
            // EffectManager doesn't preserve reference unless we modify it.
            // Let's modify MainScene to store the graphic returned by EffectManager.
            if (this.shieldGraphic && this.shieldGraphic.active) {
                this.shieldGraphic.setPosition(this.player.x, this.player.y);
            }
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
            if (child.active && child.y > height + 50) {
                this.reduceLives();
                this.resetCombo();
                child.destroy();
            }
            return true;
        });

        // Clean up enemy bullets
        this.enemyBullets.children.each((bullet: any) => {
            if (bullet.active && (bullet.y > height + 50 || bullet.y < -50)) {
                bullet.destroy();
            }
            return true;
        });

        // Clean up power-ups
        this.powerUps.children.each((powerUp: any) => {
            if (powerUp.active && powerUp.y > height + 50) {
                powerUp.destroy();
            }
            return true;
        });
    }

    // ==================== COLLISIONS ====================
    private handleBulletEnemyCollision(bulletObj: any, enemyObj: any): void {
        bulletObj.destroy();

        // Handle Boss
        if (enemyObj instanceof Boss) {
            this.handleBulletBossCollision(bulletObj, enemyObj);
            return;
        }

        // Check if enemy has HP system (normal enemies might not, but good check)
        if (typeof enemyObj.takeDamage === 'function') {
            const isDead = enemyObj.takeDamage(1);
            if (!isDead) {
                return;
            }
        }

        // Enemy killed
        this.effectManager.createExplosion(enemyObj.x, enemyObj.y);

        const baseScore = enemyObj.scoreValue || GAME.KILL_SCORE;
        const multiplier = this.getComboMultiplier();
        const finalScore = baseScore * Math.max(1, multiplier);

        this.effectManager.createFloatingText(enemyObj.x, enemyObj.y, `+${finalScore}`);

        this.score += finalScore;
        this.uiManager.updateScore(this.score);

        this.addCombo();
        this.waveManager.enemiesKilledThisWave++;
        this.waveManager.checkWaveComplete();

        // Chance to spawn power-up
        this.spawnPowerUp(enemyObj.x, enemyObj.y);

        enemyObj.destroy();
    }

    private handlePlayerEnemyCollision(_player: any, enemy: any): void {
        if (this.hasShield) {
            // Shield absorbs hit
            this.hasShield = false;
            // Shield graphic removal is handled by update() check or deactivatePowerUp logic if we had duration
            // But since it's one-time hit, we manually remove it or deactivate powerup?
            // "SHIELD" powerup might have duration or hit-count. Code implies hit-count (1 hit).
            // We should call deactivatePowerUp('SHIELD') to clean up logic/UI.
            this.deactivatePowerUp("SHIELD");

            this.effectManager.createExplosion(enemy.x, enemy.y);
            enemy.destroy();
            return;
        }

        this.effectManager.createExplosion(_player.x, _player.y);
        this.handleGameOver();
    }

    private handleEnemyBulletCollision(_player: any, bullet: any): void {
        bullet.destroy();

        if (this.hasShield) {
            this.deactivatePowerUp("SHIELD");
            return;
        }

        this.reduceLives();
        this.resetCombo();
    }

    // ==================== UTILITIES ====================
    private reduceLives(): void {
        this.lives--;
        this.uiManager.updateLives(this.lives);
        this.cameras.main.shake(300, 0.01);
        this.cameras.main.flash(200, 255, 0, 0);

        if (this.lives <= 0) {
            this.handleGameOver();
        }
    }



    private handleGameOver(): void {
        if (this.isGameOver) return;

        this.isGameOver = true;
        this.physics.pause();
        this.waveManager.destroy(); // Stop spawning
        this.player.setTint(0xff0000);

        // Show Game Over UI
        this.uiManager.showPauseOverlay();

        const width = this.scale.width;
        const height = this.scale.height;

        // Game over text with stats
        const gameOverText = `PERMAINAN SELESAI\n\nSkor Akhir: ${this.score}\nGelombang: ${this.waveManager.wave}\nKombo Maks: ${this.maxCombo}x\n\nKlik untuk Ulang`;

        this.add.text(width / 2, height / 2, gameOverText, {
            fontFamily: UI.FONT_FAMILY,
            fontSize: "32px",
            color: "#ff0000",
            align: 'center'
        }).setOrigin(0.5).setDepth(2000); // High depth

        this.input.once('pointerdown', () => this.scene.restart());
    }
}
