import Phaser from "phaser";
import { ENEMY_VARIANTS } from "../GameConfig";

/**
 * ZigzagEnemy - Musuh yang bergerak zigzag horizontal saat turun
 */
export default class ZigzagEnemy extends Phaser.GameObjects.Text {
    private wobbleTween: Phaser.Tweens.Tween | null = null;
    private config = ENEMY_VARIANTS.ZIGZAG;
    public hp: number;
    public scoreValue: number;

    constructor(scene: Phaser.Scene, x: number, y: number, waveMultiplier: number = 1) {
        super(scene, x, y, ENEMY_VARIANTS.ZIGZAG.emoji, { fontSize: "36px" });

        this.hp = this.config.hp;
        this.scoreValue = this.config.score;

        this.setOrigin(0.5);
        scene.add.existing(this);
        scene.physics.add.existing(this);

        const body = this.body as Phaser.Physics.Arcade.Body;
        body.setSize(30, 30);
        body.setOffset(2, 2);
        body.setVelocityY(this.config.speed + (waveMultiplier * 10));

        // Zigzag horizontal movement
        scene.tweens.add({
            targets: this,
            x: { from: x - this.config.zigzagAmplitude, to: x + this.config.zigzagAmplitude },
            duration: 1000 / this.config.zigzagFrequency,
            yoyo: true,
            repeat: -1,
            ease: "Sine.easeInOut"
        });

        // Rotation for visual effect
        this.wobbleTween = scene.tweens.add({
            targets: this,
            angle: { from: -15, to: 15 },
            duration: 300,
            yoyo: true,
            repeat: -1,
            ease: "Sine.easeInOut"
        });
    }

    takeDamage(amount: number = 1): boolean {
        this.hp -= amount;
        if (this.hp <= 0) {
            return true; // dead
        }
        // Flash on hit
        this.setTint(0xff0000);
        this.scene.time.delayedCall(100, () => this.clearTint());
        return false;
    }

    destroy(fromScene?: boolean): void {
        if (this.wobbleTween) this.wobbleTween.destroy();
        super.destroy(fromScene);
    }
}
