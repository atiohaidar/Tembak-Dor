import Phaser from "phaser";
import { EFFECTS, UI } from "../GameConfig";

export default class EffectManager {
    private scene: Phaser.Scene;
    private explosionEmitter!: Phaser.GameObjects.Particles.ParticleEmitter;

    constructor(scene: Phaser.Scene) {
        this.scene = scene;
        this.createExplosionEmitter();
    }

    private createExplosionEmitter(): void {
        this.explosionEmitter = this.scene.add.particles(0, 0, 'particle_orange', {
            lifespan: 800,
            speed: { min: 100, max: 300 },
            angle: { min: 0, max: 360 },
            scale: { start: 1.5, end: 0 },
            alpha: { start: 1, end: 0 },
            blendMode: 'ADD',
            emitting: false,
            gravityY: 100
        });
    }

    public createExplosion(x: number, y: number): void {
        this.explosionEmitter.explode(EFFECTS.EXPLOSION.PARTICLE_COUNT, x, y);
        this.scene.cameras.main.shake(
            EFFECTS.SHAKE.MEDIUM.duration,
            EFFECTS.SHAKE.MEDIUM.intensity
        );
    }

    public createFloatingText(x: number, y: number, message: string, color: string = UI.COLORS.TEXT): void {
        const text = this.scene.add.text(x, y, message, {
            fontFamily: UI.FONT_FAMILY,
            fontStyle: UI.FONT_STYLE,
            fontSize: UI.FLOATING_TEXT.FONT_SIZE,
            color: color,
            stroke: UI.STROKE,
            strokeThickness: 2
        }).setOrigin(0.5);

        this.scene.tweens.add({
            targets: text,
            y: y - UI.FLOATING_TEXT.RISE_DISTANCE,
            alpha: { from: 1, to: 0 },
            duration: UI.FLOATING_TEXT.DURATION,
            ease: 'Quad.out',
            onComplete: () => text.destroy()
        });
    }

    public showShieldEffect(x: number, y: number): Phaser.GameObjects.Arc {
        const shieldGraphic = this.scene.add.circle(x, y, 40, 0x00ffff, 0.3);
        shieldGraphic.setStrokeStyle(2, 0x00ffff, 1);
        return shieldGraphic;
    }

    public createEscapeEffect(x: number): void {
        const height = this.scene.scale.height;

        // Red particle explosion at bottom where enemy escaped
        const escapeEmitter = this.scene.add.particles(x, height - 30, 'particle_orange', {
            lifespan: 600,
            speed: { min: 80, max: 200 },
            angle: { min: 220, max: 320 }, // Upward spread
            scale: { start: 1.2, end: 0 },
            alpha: { start: 1, end: 0 },
            tint: 0xff0000, // Red tint for danger
            blendMode: 'ADD',
            quantity: 15
        });

        // Stop emitting after one burst and destroy
        this.scene.time.delayedCall(100, () => {
            escapeEmitter.stop();
            this.scene.time.delayedCall(700, () => escapeEmitter.destroy());
        });
    }
}
