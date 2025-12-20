import Phaser from "phaser";
import MainScene from "../scenes/MainScene";
import Player from "../prefabs/Player";
import PowerUp from "../prefabs/PowerUp";
import type { PowerUpType } from "../prefabs/PowerUp";
import { GAME, POWERUPS } from "../GameConfig";

export default class PowerUpManager {
    private scene: MainScene;
    private player: Player;
    private powerUpsGroup: Phaser.Physics.Arcade.Group;
    private enemiesGroup: Phaser.Physics.Arcade.Group;
    private enemyBulletsGroup: Phaser.Physics.Arcade.Group;

    // State
    private activePowerUps: Map<PowerUpType, Phaser.Time.TimerEvent> = new Map();
    public hasShield: boolean = false;
    public isTimeFreeze: boolean = false;

    // Shield Visual
    private shieldGraphic: Phaser.GameObjects.Graphics | Phaser.GameObjects.Shape | null = null;

    constructor(
        scene: MainScene,
        powerUpsGroup: Phaser.Physics.Arcade.Group,
        enemiesGroup: Phaser.Physics.Arcade.Group,
        enemyBulletsGroup: Phaser.Physics.Arcade.Group,
        player: Player
    ) {
        this.scene = scene;
        this.powerUpsGroup = powerUpsGroup;
        this.enemiesGroup = enemiesGroup;
        this.enemyBulletsGroup = enemyBulletsGroup;
        this.player = player;
    }

    public update(time: number, delta: number): void {
        // Clean up power-ups off screen
        const height = this.scene.scale.height;
        this.powerUpsGroup.children.each((powerUp: any) => {
            if (powerUp.active && powerUp.y > height + 50) {
                powerUp.destroy();
            }
            return true;
        });

        // Update shield position
        if (this.hasShield) {
            if (this.shieldGraphic && this.shieldGraphic.active) {
                this.shieldGraphic.setPosition(this.player.x, this.player.y);
            }
        }
    }

    public reset(): void {
        this.activePowerUps.clear();
        this.hasShield = false;
        this.isTimeFreeze = false;

        if (this.shieldGraphic) {
            this.shieldGraphic.destroy();
            this.shieldGraphic = null;
        }

        // Reset Player stats (managed by Player class via public props, but we should reset them here too to be safe/sync)
        this.player.hasDoubleShot = false;
        this.player.hasMultiShot = false;
        this.player.speedMultiplier = 1;
    }

    public spawnPowerUp(x: number, y: number): void {
        if (Math.random() > POWERUPS.DROP_CHANCE) return;

        const type = PowerUp.getRandomType();
        const powerUp = new PowerUp(this.scene, x, y, type);
        this.powerUpsGroup.add(powerUp);
    }

    public collect(powerUp: PowerUp): void {
        const type = powerUp.powerUpType;

        // Cancel existing timer if any
        const existingTimer = this.activePowerUps.get(type);
        if (existingTimer) existingTimer.destroy();

        this.activatePowerUp(type, powerUp.getDuration());
        this.scene.effectManager.createFloatingText(powerUp.x, powerUp.y, type.replace("_", " "), "#00ff00");
        powerUp.destroy();
    }

    private activatePowerUp(type: PowerUpType, duration: number): void {
        switch (type) {
            case "DOUBLE_SHOT":
                this.player.hasDoubleShot = true;
                break;
            case "SHIELD":
                this.activateShield();
                break;
            case "SPEED_BOOST":
                this.player.speedMultiplier = POWERUPS.TYPES.SPEED_BOOST.multiplier;
                break;
            case "BOMB":
                this.triggerBomb();
                return; // No duration
            case "TIME_FREEZE":
                this.triggerTimeFreeze();
                break;
            case "MULTI_SHOT":
                this.player.hasMultiShot = true;
                break;
            case "EXTRA_LIFE":
                this.triggerExtraLife();
                return; // No duration
        }

        if (duration > 0) {
            const timer = this.scene.time.delayedCall(duration, () => {
                this.deactivatePowerUp(type);
            });
            this.activePowerUps.set(type, timer);
        }
    }

    public deactivatePowerUp(type: PowerUpType): void {
        switch (type) {
            case "DOUBLE_SHOT":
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
                this.player.speedMultiplier = 1;
                break;
            case "TIME_FREEZE":
                this.isTimeFreeze = false;
                // Restore enemy speeds
                this.enemiesGroup.children.each((enemy: any) => {
                    const body = enemy.body as Phaser.Physics.Arcade.Body;
                    if (body) {
                        body.velocity.y /= POWERUPS.TYPES.TIME_FREEZE.slowFactor;
                    }
                    return true;
                });
                break;
            case "MULTI_SHOT":
                this.player.hasMultiShot = false;
                break;
        }
        this.activePowerUps.delete(type);
    }

    private activateShield(): void {
        this.hasShield = true;
        if (this.shieldGraphic) this.shieldGraphic.destroy();
        this.shieldGraphic = this.scene.add.circle(this.player.x, this.player.y, 40, 0x00ffff, 0.3);
        // @ts-ignore - setStrokeStyle exists on Arc/Circle but might be typed as Shape
        (this.shieldGraphic as Phaser.GameObjects.Arc).setStrokeStyle(2, 0x00ffff, 1);
    }

    /**
     * Activate shield from purchased upgrade (no expiration timer)
     */
    public activateShieldFromUpgrade(): void {
        this.activateShield();
        // No timer - shield lasts until hit
    }

    private triggerBomb(): void {
        // Flash screen
        this.scene.cameras.main.flash(500, 255, 255, 255);
        this.scene.cameras.main.shake(300, 0.02);

        // Destroy all enemies
        let killedCount = 0;
        let scoreToAdd = 0;

        this.enemiesGroup.children.each((enemy: any) => {
            if (enemy.active) {
                this.scene.effectManager.createExplosion(enemy.x, enemy.y);
                const enemyScore = enemy.scoreValue || GAME.KILL_SCORE;
                scoreToAdd += enemyScore;
                enemy.destroy();
                killedCount++;
            }
            return true;
        });

        // Update Scene state via Managers
        this.scene.uiManager.updateScore(this.scene.uiManager['scoreText'] ? parseInt(this.scene.uiManager['scoreText'].text.replace(/\D/g, '')) + scoreToAdd : 0);
        // Note: MainScene manages score state variable "score". 
        // PowerUpManager ideally shouldn't modify 'score' directly if it's private in MainScene.
        // Option 1: MainScene exposes public addScore()
        // Option 2: Pass a callback.
        // For now: Access MainScene public methods or props? 
        // MainScene's 'score' is private. 
        // Let's make MainScene expose a method `addScore(amount)`.
        this.scene.addScore(scoreToAdd);

        // Update WaveManager
        this.scene.waveManager.enemiesKilledThisWave += killedCount;
        this.scene.waveManager.checkWaveComplete();
    }

    private triggerTimeFreeze(): void {
        this.isTimeFreeze = true;

        // Visual effect - tint screen blue
        this.scene.cameras.main.flash(200, 100, 100, 255, false);

        // Slow down all enemies
        this.enemiesGroup.children.each((enemy: any) => {
            const body = enemy.body as Phaser.Physics.Arcade.Body;
            if (body) {
                body.velocity.y *= POWERUPS.TYPES.TIME_FREEZE.slowFactor;
            }
            return true;
        });

        // Slow enemy bullets
        this.enemyBulletsGroup.children.each((bullet: any) => {
            const body = bullet.body as Phaser.Physics.Arcade.Body;
            if (body) {
                body.velocity.scale(POWERUPS.TYPES.TIME_FREEZE.slowFactor);
            }
            return true;
        });
    }

    private triggerExtraLife(): void {
        // We need to call MainScene to increment lives because MainScene holds the 'lives' state used for Game Over logic.
        this.scene.addLife();
    }
}
