import Phaser from "phaser";
import { COIN } from "../GameConfig";

export default class Coin extends Phaser.GameObjects.Text {
    public value: number;

    constructor(scene: Phaser.Scene, x: number, y: number) {
        super(scene, x, y, COIN.EMOJI, {
            fontSize: COIN.FONT_SIZE
        });

        this.setOrigin(0.5);

        // Random value between MIN and MAX
        this.value = Phaser.Math.Between(COIN.VALUE_MIN, COIN.VALUE_MAX);

        // Add to scene and physics
        scene.add.existing(this);
        scene.physics.add.existing(this);

        const body = this.body as Phaser.Physics.Arcade.Body;
        body.setVelocityY(COIN.FALL_SPEED);
        body.setCircle(10);

        // Spin animation
        scene.tweens.add({
            targets: this,
            scaleX: { from: 1, to: 0.3 },
            duration: 300,
            yoyo: true,
            repeat: -1,
            ease: "Sine.easeInOut"
        });

        // Sparkle effect
        scene.tweens.add({
            targets: this,
            alpha: { from: 1, to: 0.7 },
            duration: 200,
            yoyo: true,
            repeat: -1
        });
    }

    collect(): number {
        // Pop animation before destroy
        this.scene.tweens.add({
            targets: this,
            scale: 1.5,
            alpha: 0,
            duration: 150,
            onComplete: () => this.destroy()
        });
        return this.value;
    }
}
