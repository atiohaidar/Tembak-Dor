import Phaser from "phaser";
import { BULLET } from "../GameConfig";

export default class Bullet extends Phaser.GameObjects.Text {
    private launchAngle: number;
    private trail: Phaser.GameObjects.Graphics;
    private trailPoints: { x: number; y: number }[] = [];

    constructor(scene: Phaser.Scene, x: number, y: number, angle: number = -Math.PI / 2) {
        super(scene, x, y, BULLET.EMOJI, { fontSize: BULLET.FONT_SIZE });

        this.launchAngle = angle;
        this.setOrigin(0.5);

        scene.add.existing(this);
        scene.physics.add.existing(this);

        const body = this.body as Phaser.Physics.Arcade.Body;
        body.setCircle(BULLET.HITBOX_RADIUS);
        body.setOffset(BULLET.HITBOX_OFFSET, BULLET.HITBOX_OFFSET);

        this.rotation = angle + Math.PI / 2;

        // Create trail graphics
        this.trail = scene.add.graphics();
        this.trail.setBlendMode(Phaser.BlendModes.ADD);
    }

    public launch(): void {
        const body = this.body as Phaser.Physics.Arcade.Body;
        if (body) {
            const vx = Math.cos(this.launchAngle) * BULLET.SPEED;
            const vy = Math.sin(this.launchAngle) * BULLET.SPEED;
            body.setVelocity(vx, vy);
        }
    }

    update(): void {
        this.angle += 5;

        // Update trail points
        this.trailPoints.unshift({ x: this.x, y: this.y });
        if (this.trailPoints.length > BULLET.TRAIL.MAX_LENGTH) {
            this.trailPoints.pop();
        }

        // Draw trail with gradient
        this.drawTrail();

        // Destroy if out of bounds
        this.checkBounds();
    }

    private drawTrail(): void {
        this.trail.clear();

        if (this.trailPoints.length <= 1) return;

        const { TRAIL } = BULLET;

        for (let i = 0; i < this.trailPoints.length - 1; i++) {
            const t = i / this.trailPoints.length;
            const alpha = (1 - t) * TRAIL.ALPHA;
            const thickness = TRAIL.MAX_THICKNESS * (1 - t);

            // Interpolate color from start to end
            const r = TRAIL.COLOR_START.r;
            const g = Math.floor(TRAIL.COLOR_START.g - (TRAIL.COLOR_START.g - TRAIL.COLOR_END.g) * t);
            const b = TRAIL.COLOR_START.b;

            this.trail.lineStyle(thickness, Phaser.Display.Color.GetColor(r, g, b), alpha);
            this.trail.lineBetween(
                this.trailPoints[i].x, this.trailPoints[i].y,
                this.trailPoints[i + 1].x, this.trailPoints[i + 1].y
            );
        }
    }

    private checkBounds(): void {
        const bounds = this.scene.scale;
        const buffer = 50;

        if (this.y < -buffer || this.y > bounds.height + buffer ||
            this.x < -buffer || this.x > bounds.width + buffer) {
            this.destroy();
        }
    }

    destroy(fromScene?: boolean): void {
        if (this.trail) {
            this.trail.destroy();
        }
        super.destroy(fromScene);
    }
}
