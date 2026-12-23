import Phaser from "phaser";
import { GAME, UI } from "../GameConfig";
import Enemy from "../prefabs/Enemy";
import ZigzagEnemy from "../prefabs/ZigzagEnemy";
import TankEnemy from "../prefabs/TankEnemy";
import ShooterEnemy from "../prefabs/ShooterEnemy";
import Boss from "../prefabs/Boss";
import Player from "../prefabs/Player";

export default class WaveManager {
    private scene: Phaser.Scene;
    private enemies: Phaser.Physics.Arcade.Group;
    private enemyBullets: Phaser.Physics.Arcade.Group;
    private player: Player;

    // State
    public wave: number = 1;
    public enemiesKilledThisWave: number = 0;
    private spawnTimer!: Phaser.Time.TimerEvent;
    private currentSpawnInterval: number = GAME.SPAWN_INTERVAL;

    // Callbacks
    private onWaveStart: (wave: number) => void;

    constructor(
        scene: Phaser.Scene,
        enemies: Phaser.Physics.Arcade.Group,
        enemyBullets: Phaser.Physics.Arcade.Group,
        player: Player,
        onWaveStart: (wave: number) => void
    ) {
        this.scene = scene;
        this.enemies = enemies;
        this.enemyBullets = enemyBullets;
        this.player = player;
        this.onWaveStart = onWaveStart;
    }

    public startWave(): void {
        this.enemiesKilledThisWave = 0;

        // Calculate spawn interval based on wave
        this.currentSpawnInterval = Math.max(
            GAME.WAVE.MIN_SPAWN_INTERVAL,
            GAME.SPAWN_INTERVAL - (this.wave - 1) * GAME.WAVE.SPAWN_RATE_DECREASE
        );

        if (this.spawnTimer) this.spawnTimer.destroy();
        this.spawnTimer = this.scene.time.addEvent({
            delay: this.currentSpawnInterval,
            loop: true,
            callback: this.spawnEnemy,
            callbackScope: this
        });

        // Callback for announcement
        this.onWaveStart(this.wave);
    }

    public checkWaveComplete(): void {
        if (this.enemiesKilledThisWave >= GAME.WAVE.ENEMIES_PER_WAVE) {
            this.wave++;

            // Spawn boss every 5 waves
            if (this.wave % GAME.WAVE.BOSS_EVERY_N_WAVES === 0) {
                this.spawnBoss();
            } else {
                this.startWave();
            }
        }
    }

    private spawnEnemy(): void {
        // We assume Pause/GameOver checks are done before calling update or by pausing timer
        const width = this.scene.scale.width;
        const x = Phaser.Math.Between(50, width - 50);

        // Random enemy type based on wave
        let enemy: Phaser.GameObjects.Text;
        const roll = Math.random();
        const waveMultiplier = this.wave;
        let velocityY = 150 + waveMultiplier * GAME.WAVE.ENEMY_SPEED_INCREASE;

        if (this.wave >= 3 && roll < 0.15) {
            enemy = new ShooterEnemy(this.scene, x, -50, this.enemyBullets, this.player, waveMultiplier);
        } else if (this.wave >= 2 && roll < 0.30) {
            enemy = new TankEnemy(this.scene, x, -50, waveMultiplier);
        } else if (roll < 0.45) {
            enemy = new ZigzagEnemy(this.scene, x, -50, waveMultiplier);
        } else {
            enemy = new Enemy(this.scene, x, -50);
        }

        this.enemies.add(enemy);

        const body = enemy.body as Phaser.Physics.Arcade.Body;
        if (body) {
            body.enable = true;
            body.setVelocityY(velocityY);
        }

        this.scene.tweens.add({
            targets: enemy,
            scale: { from: 0, to: 1 },
            duration: 400,
            ease: 'Back.out'
        });
    }

    private spawnBoss(): void {
        if (this.spawnTimer) this.spawnTimer.paused = true;

        const bossText = this.scene.add.text(this.scene.scale.width / 2, this.scene.scale.height / 2,
            "Bos datang", {
            fontFamily: UI.FONT_FAMILY,
            fontStyle: UI.FONT_STYLE,
            fontSize: "32px",
            color: UI.COLORS.WARNING,
            stroke: UI.STROKE,
            strokeThickness: 4
        }).setOrigin(0.5);

        this.scene.tweens.add({
            targets: bossText,
            scale: { from: 0, to: 1.5 },
            duration: 1000,
            yoyo: true,
            onComplete: () => {
                bossText.destroy();

                const boss = new Boss(
                    this.scene,
                    this.scene.scale.width / 2,
                    -100,
                    this.enemyBullets,
                    this.player
                );
                this.enemies.add(boss as any);
                // Boss handling should be passed back to MainScene if needed,
                // or MainScene can find Boss by type.
            }
        });
    }

    // Controls
    public pause(): void {
        if (this.spawnTimer) this.spawnTimer.paused = true;
    }

    public resume(): void {
        if (this.spawnTimer) this.spawnTimer.paused = false;
    }

    public destroy(): void {
        if (this.spawnTimer) this.spawnTimer.destroy();
    }
}
