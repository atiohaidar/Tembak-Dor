import Phaser from "phaser";
import { ENEMY_VARIANTS } from "../GameConfig";

/**
 * ShooterEnemy - Musuh yang bisa menembak balik ke player
 */
export default class ShooterEnemy extends Phaser.GameObjects.Text {
    private wobbleTween: Phaser.Tweens.Tween | null = null;
    private config = ENEMY_VARIANTS.SHOOTER;
    private shootTimer: Phaser.Time.TimerEvent | null = null;
    private enemyBullets: Phaser.Physics.Arcade.Group;
    private playerRef: Phaser.GameObjects.GameObject;
    public hp: number;
    public scoreValue: number;

    constructor(
        scene: Phaser.Scene,
        x: number,
        y: number,
        enemyBullets: Phaser.Physics.Arcade.Group,
        player: Phaser.GameObjects.GameObject,
        waveMultiplier: number = 1
    ) {
        super(scene, x, y, ENEMY_VARIANTS.SHOOTER.emoji, { fontSize: "36px" });

        this.hp = this.config.hp;
        this.scoreValue = this.config.score;
        this.enemyBullets = enemyBullets;
        this.playerRef = player;

        this.setOrigin(0.5);
        scene.add.existing(this);
        scene.physics.add.existing(this);

        const body = this.body as Phaser.Physics.Arcade.Body;
        body.setSize(30, 30);
        body.setOffset(2, 2);
        body.setVelocityY(this.config.speed + (waveMultiplier * 5));

        // Wobble
        this.wobbleTween = scene.tweens.add({
            targets: this,
            angle: { from: -10, to: 10 },
            duration: 400,
            yoyo: true,
            repeat: -1,
            ease: "Sine.easeInOut"
        });

        // Shooting timer
        this.shootTimer = scene.time.addEvent({
            delay: this.config.shootInterval,
            callback: this.shoot,
            callbackScope: this,
            loop: true
        });
    }

    private shoot(): void {
        if (!this.active || !this.playerRef.active) return;

        // Create bullet aimed at player
        const bullet = this.scene.add.text(this.x, this.y + 20, "🔴", {
            fontSize: "16px"
        }).setOrigin(0.5);

        this.scene.physics.add.existing(bullet);
        this.enemyBullets.add(bullet);

        const body = bullet.body as Phaser.Physics.Arcade.Body;

        // Calculate angle to player
        const angle = Phaser.Math.Angle.Between(
            this.x, this.y,
            (this.playerRef as any).x, (this.playerRef as any).y
        );

        body.setVelocity(
            Math.cos(angle) * this.config.bulletSpeed,
            Math.sin(angle) * this.config.bulletSpeed
        );

        // Shooting visual effect
        this.scene.tweens.add({
            targets: this,
            scale: { from: 1.2, to: 1 },
            duration: 100
        });
    }

    takeDamage(amount: number = 1): boolean {
        this.hp -= amount;

        this.setTint(0xff0000);
        this.scene.time.delayedCall(100, () => this.clearTint());

        if (this.hp <= 0) {
            return true;
        }
        return false;
    }

    destroy(fromScene?: boolean): void {
        if (this.wobbleTween) this.wobbleTween.destroy();
        if (this.shootTimer) this.shootTimer.destroy();
        super.destroy(fromScene);
    }
}
