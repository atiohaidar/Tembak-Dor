import Phaser from "phaser";
import { ENEMY_VARIANTS } from "../GameConfig";

/**
 * TankEnemy - Musuh dengan HP lebih tinggi, butuh beberapa tembakan
 */
export default class TankEnemy extends Phaser.GameObjects.Text {
    private wobbleTween: Phaser.Tweens.Tween | null = null;
    private config = ENEMY_VARIANTS.TANK;
    public hp: number;
    public scoreValue: number;
    private hpBar: Phaser.GameObjects.Graphics;

    constructor(scene: Phaser.Scene, x: number, y: number, waveMultiplier: number = 1) {
        super(scene, x, y, ENEMY_VARIANTS.TANK.emoji, {
            fontSize: ENEMY_VARIANTS.TANK.fontSize
        });

        this.hp = this.config.hp;
        this.scoreValue = this.config.score;

        this.setOrigin(0.5);
        scene.add.existing(this);
        scene.physics.add.existing(this);

        const body = this.body as Phaser.Physics.Arcade.Body;
        body.setSize(40, 40);
        body.setOffset(4, 4);
        body.setVelocityY(this.config.speed + (waveMultiplier * 5));

        // HP bar
        this.hpBar = scene.add.graphics();
        this.updateHPBar();

        // Slow wobble for tank feel
        this.wobbleTween = scene.tweens.add({
            targets: this,
            scaleX: { from: 0.95, to: 1.05 },
            scaleY: { from: 1.05, to: 0.95 },
            duration: 600,
            yoyo: true,
            repeat: -1,
            ease: "Sine.easeInOut"
        });
    }

    update(): void {
        this.updateHPBar();
    }

    private updateHPBar(): void {
        this.hpBar.clear();
        const barWidth = 40;
        const barHeight = 6;
        const x = this.x - barWidth / 2;
        const y = this.y - 35;

        // Background
        this.hpBar.fillStyle(0x333333, 1);
        this.hpBar.fillRect(x, y, barWidth, barHeight);

        // Health
        const hpPercent = this.hp / this.config.hp;
        const color = hpPercent > 0.5 ? 0x00ff00 : hpPercent > 0.25 ? 0xffff00 : 0xff0000;
        this.hpBar.fillStyle(color, 1);
        this.hpBar.fillRect(x, y, barWidth * hpPercent, barHeight);
    }

    takeDamage(amount: number = 1): boolean {
        this.hp -= amount;

        // Flash on hit
        this.setTint(0xff0000);
        this.scene.time.delayedCall(100, () => this.clearTint());

        // Shake effect
        this.scene.tweens.add({
            targets: this,
            x: this.x + Phaser.Math.Between(-5, 5),
            duration: 50,
            yoyo: true
        });

        if (this.hp <= 0) {
            return true; // dead
        }
        return false;
    }

    destroy(fromScene?: boolean): void {
        if (this.wobbleTween) this.wobbleTween.destroy();
        if (this.hpBar) this.hpBar.destroy();
        super.destroy(fromScene);
    }
}
