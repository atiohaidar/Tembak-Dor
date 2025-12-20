import Phaser from "phaser";
import { BULLET } from "../GameConfig";

export default class Bullet extends Phaser.GameObjects.Text {
    private launchAngle!: number;
    private trail: Phaser.GameObjects.Graphics;
    private trailPoints: { x: number; y: number }[] = [];

    constructor(scene: Phaser.Scene, x: number, y: number) {
        super(scene, x, y, BULLET.EMOJI, { fontSize: BULLET.FONT_SIZE });

        this.launchAngle = 0; // Default
        this.setOrigin(0.5);

        scene.add.existing(this);
        scene.physics.add.existing(this);

        const body = this.body as Phaser.Physics.Arcade.Body;
        body.setCircle(BULLET.HITBOX_RADIUS);
        body.setOffset(BULLET.HITBOX_OFFSET, BULLET.HITBOX_OFFSET);

        // Create trail graphics
        this.trail = scene.add.graphics();
        this.trail.setBlendMode(Phaser.BlendModes.ADD);
    }

    public fire(x: number, y: number, angle: number): void {
        this.setPosition(x, y);
        this.setActive(true);
        this.setVisible(true);

        // Reset properties
        this.launchAngle = angle;
        this.rotation = angle + Math.PI / 2;
        this.trailPoints = [];
        this.trail.clear();

        const body = this.body as Phaser.Physics.Arcade.Body;
        if (body) {
            body.reset(x, y);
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

        // Upkeep trail logic (only if we want specific trail behavior)
        // Draw trail with gradient
        this.drawTrail();

        // Destroy if out of bounds
        this.checkBounds(this.scene.scale.width, this.scene.scale.height);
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

    private checkBounds(width: number, height: number): void {
        if (this.x < -50 || this.x > width + 50 || this.y < -50 || this.y > height + 50) {
            this.kill();
        }
    }

    public kill(): void {
        this.setActive(false);
        this.setVisible(false);
        this.trail.clear();
        this.trailPoints = [];
        // Stop physics
        if (this.body) {
            (this.body as Phaser.Physics.Arcade.Body).stop();
        }
    }

    // Override destroy to clean up graphics when scene is destroyed
    destroy(fromScene?: boolean): void {
        if (this.trail) {
            this.trail.destroy();
        }
        super.destroy(fromScene);
    }
}
