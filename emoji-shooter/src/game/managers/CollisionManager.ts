/**
 * CollisionManager - Handles all physics collision callbacks
 * Extracted from MainScene for better modularity
 */

import Phaser from "phaser";
import Boss from "../prefabs/Boss";
import PowerUp from "../prefabs/PowerUp";
import Coin from "../prefabs/Coin";
import { GAME, COIN } from "../GameConfig";
import HapticManager from "./HapticManager";
import GameDataManager from "./GameDataManager";
import type MainScene from "../scenes/MainScene";

export default class CollisionManager {
    private scene: MainScene;

    constructor(scene: MainScene) {
        this.scene = scene;
    }

    /**
     * Setup all physics collisions
     */
    setupCollisions(
        bullets: Phaser.Physics.Arcade.Group,
        enemies: Phaser.Physics.Arcade.Group,
        player: Phaser.GameObjects.GameObject,
        powerUps: Phaser.Physics.Arcade.Group,
        enemyBullets: Phaser.Physics.Arcade.Group,
        coins: Phaser.Physics.Arcade.Group
    ): void {
        this.scene.physics.add.overlap(
            bullets, enemies,
            this.handleBulletEnemyCollision.bind(this) as any,
            undefined, this
        );

        this.scene.physics.add.overlap(
            player, enemies,
            this.handlePlayerEnemyCollision.bind(this) as any,
            undefined, this
        );

        this.scene.physics.add.overlap(
            player, powerUps,
            this.handlePowerUpCollision.bind(this) as any,
            undefined, this
        );

        this.scene.physics.add.overlap(
            player, enemyBullets,
            this.handleEnemyBulletCollision.bind(this) as any,
            undefined, this
        );

        this.scene.physics.add.overlap(
            player, coins,
            this.handleCoinCollision.bind(this) as any,
            undefined, this
        );
    }

    // ==================== BULLET vs ENEMY ====================
    private handleBulletEnemyCollision(bulletObj: any, enemyObj: any): void {
        bulletObj.destroy();

        // Handle Boss separately
        if (enemyObj instanceof Boss) {
            this.handleBulletBossCollision(bulletObj, enemyObj);
            return;
        }

        // Check HP system
        if (typeof enemyObj.takeDamage === 'function') {
            const isDead = enemyObj.takeDamage(1);
            if (!isDead) return;
        }

        // Enemy killed
        this.scene.effectManager.createExplosion(enemyObj.x, enemyObj.y);

        const baseScore = enemyObj.scoreValue || GAME.KILL_SCORE;
        const multiplier = this.scene.statsManager.getComboMultiplier();
        const finalScore = baseScore * Math.max(1, multiplier);

        this.scene.effectManager.createFloatingText(enemyObj.x, enemyObj.y, `+${finalScore}`);

        this.scene.statsManager.addScore(finalScore);
        this.scene.statsManager.incrementEnemiesKilled();
        this.scene.statsManager.addCombo();

        this.scene.waveManager.enemiesKilledThisWave++;
        this.scene.waveManager.checkWaveComplete();

        HapticManager.onEnemyKill();
        this.scene.audioManager?.playHit();

        // Spawn power-up chance
        if (this.scene.powerUpManager) {
            this.scene.powerUpManager.spawnPowerUp(enemyObj.x, enemyObj.y);
        }

        // Spawn coin chance
        this.spawnCoin(enemyObj.x, enemyObj.y);

        enemyObj.destroy();
    }

    private handleBulletBossCollision(bulletObj: any, boss: Boss): void {
        bulletObj.destroy();

        const isDead = boss.takeDamage(1);

        // Flash effect
        this.scene.tweens.add({
            targets: boss,
            alpha: { from: 0.5, to: 1 },
            duration: 50,
            yoyo: true
        });

        HapticManager.onBossDamage();

        if (isDead) {
            this.scene.effectManager.createExplosion(boss.x, boss.y);
            this.scene.effectManager.createFloatingText(boss.x, boss.y, `BOSS KALAH!`, "#ffff00");

            this.scene.statsManager.addScore(boss.scoreValue);
            boss.destroy();

            // Resume waves after delay
            this.scene.time.delayedCall(3000, () => {
                this.scene.waveManager.startWave();
            });
        }
    }

    // ==================== PLAYER vs ENEMY ====================
    private handlePlayerEnemyCollision(_player: any, enemy: any): void {
        if (this.scene.powerUpManager?.hasShield) {
            this.scene.powerUpManager.deactivatePowerUp("SHIELD");
            this.scene.effectManager.createExplosion(enemy.x, enemy.y);
            this.scene.audioManager?.playExplosion();
            enemy.destroy();
            return;
        }

        this.scene.effectManager.createExplosion(_player.x, _player.y);
        this.scene.audioManager?.playExplosion();
        this.scene.triggerGameOver();
    }

    // ==================== PLAYER vs ENEMY BULLET ====================
    private handleEnemyBulletCollision(_player: any, bullet: any): void {
        bullet.destroy();

        if (this.scene.powerUpManager?.hasShield) {
            this.scene.powerUpManager.deactivatePowerUp("SHIELD");
            return;
        }

        HapticManager.onHit();

        const isGameOver = this.scene.statsManager.reduceLives();
        this.scene.statsManager.resetCombo();

        // Camera effects
        this.scene.cameras.main.shake(300, 0.01);
        this.scene.cameras.main.flash(200, 255, 0, 0);

        if (isGameOver) {
            this.scene.triggerGameOver();
        }
    }

    // ==================== PLAYER vs POWER-UP ====================
    private handlePowerUpCollision(_player: any, powerUp: PowerUp): void {
        HapticManager.onPowerUp();
        this.scene.audioManager?.playPowerUp();
        if (this.scene.powerUpManager) {
            this.scene.powerUpManager.collect(powerUp);
        }
    }

    // ==================== PLAYER vs COIN ====================
    private handleCoinCollision(_player: any, coin: Coin): void {
        const value = coin.collect();
        this.scene.statsManager.addCoins(value);
        this.scene.effectManager.createFloatingText(coin.x, coin.y, `+${value}🪙`, "#ffd700");
        this.scene.audioManager?.playCoin();
        HapticManager.onCoinCollect();
    }

    // ==================== COIN SPAWNING ====================
    private spawnCoin(x: number, y: number): void {
        const gameData = GameDataManager.getInstance();
        const dropChance = COIN.DROP_CHANCE * gameData.getCoinDropMultiplier();
        if (Math.random() < dropChance) {
            const coin = new Coin(this.scene, x, y);
            this.scene.getCoinsGroup().add(coin);
        }
    }
}
