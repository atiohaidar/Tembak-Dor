import Phaser from "phaser";
import { ENEMY } from "../GameConfig";

export default class Enemy extends Phaser.GameObjects.Text {
    private wobbleTween: Phaser.Tweens.Tween;
    public hp: number = 1;
    public scoreValue: number = 10;

    constructor(scene: Phaser.Scene, x: number, y: number) {
        super(scene, x, y, ENEMY.EMOJI, { fontSize: ENEMY.FONT_SIZE });

        this.setOrigin(0.5);

        scene.add.existing(this);
        scene.physics.add.existing(this);

        const body = this.body as Phaser.Physics.Arcade.Body;
        body.setSize(ENEMY.HITBOX_SIZE, ENEMY.HITBOX_SIZE);
        body.setOffset(ENEMY.HITBOX_OFFSET, ENEMY.HITBOX_OFFSET);
        body.setVelocityY(ENEMY.SPAWN_SPEED_Y);

        // Wobble animation
        this.wobbleTween = scene.tweens.add({
            targets: this,
            angle: { from: -ENEMY.WOBBLE.ANGLE, to: ENEMY.WOBBLE.ANGLE },
            scaleX: { from: ENEMY.WOBBLE.SCALE_MIN, to: ENEMY.WOBBLE.SCALE_MAX },
            scaleY: { from: ENEMY.WOBBLE.SCALE_MAX, to: ENEMY.WOBBLE.SCALE_MIN },
            duration: ENEMY.WOBBLE.DURATION,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut'
        });
    }

    takeDamage(amount: number = 1): boolean {
        this.hp -= amount;
        if (this.hp <= 0) {
            return true; // dead
        }
        this.setTint(0xff0000);
        this.scene.time.delayedCall(100, () => this.clearTint());
        return false;
    }

    update(): void {
        // Position check done by MainScene
    }

    destroy(fromScene?: boolean): void {
        if (this.wobbleTween) {
            this.wobbleTween.destroy();
        }
        super.destroy(fromScene);
    }
}
