import Phaser from "phaser";
import { POWERUPS } from "../GameConfig";

export type PowerUpType = "DOUBLE_SHOT" | "SHIELD" | "SPEED_BOOST" | "BOMB" | "TIME_FREEZE" | "MULTI_SHOT" | "EXTRA_LIFE";

export default class PowerUp extends Phaser.GameObjects.Container {
    public powerUpType: PowerUpType;
    private emoji: Phaser.GameObjects.Text;
    private glow: Phaser.GameObjects.Arc;

    constructor(scene: Phaser.Scene, x: number, y: number, type: PowerUpType) {
        super(scene, x, y);
        this.powerUpType = type;

        const config = POWERUPS.TYPES[type];

        // Glow effect
        this.glow = scene.add.circle(0, 0, 25, config.color, 0.4);
        this.add(this.glow);

        // Emoji
        this.emoji = scene.add.text(0, 0, config.emoji, {
            fontSize: "28px"
        }).setOrigin(0.5);
        this.add(this.emoji);

        scene.add.existing(this);
        scene.physics.add.existing(this);

        const body = this.body as Phaser.Physics.Arcade.Body;
        body.setCircle(20);
        body.setOffset(-20, -20);
        body.setVelocityY(POWERUPS.FALL_SPEED);

        // Floating animation
        scene.tweens.add({
            targets: this,
            y: y + 10,
            duration: 500,
            yoyo: true,
            repeat: -1,
            ease: "Sine.easeInOut"
        });

        // Glow pulse
        scene.tweens.add({
            targets: this.glow,
            alpha: { from: 0.4, to: 0.8 },
            scale: { from: 1, to: 1.3 },
            duration: 400,
            yoyo: true,
            repeat: -1
        });
    }

    static getRandomType(): PowerUpType {
        // Weighted random - EXTRA_LIFE is rarer
        const roll = Math.random();
        if (roll < 0.05) return "EXTRA_LIFE";       // 5%
        if (roll < 0.15) return "TIME_FREEZE";      // 10%
        if (roll < 0.30) return "MULTI_SHOT";       // 15%
        if (roll < 0.45) return "BOMB";             // 15%
        if (roll < 0.60) return "SHIELD";           // 15%
        if (roll < 0.80) return "SPEED_BOOST";      // 20%
        return "DOUBLE_SHOT";                       // 20%
    }

    getDuration(): number {
        return POWERUPS.TYPES[this.powerUpType].duration;
    }
}
