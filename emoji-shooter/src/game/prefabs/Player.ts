import Phaser from "phaser";
import Bullet from "./Bullet";
import { inputEventBus, INPUT_EVENTS } from "../inputEventBus";
import { PLAYER, EFFECTS } from "../GameConfig";

export default class Player extends Phaser.GameObjects.Text {
    private bulletsGroup: Phaser.Physics.Arcade.Group;
    private trailEmitter: Phaser.GameObjects.Particles.ParticleEmitter;

    // Keyboard keys
    private keyW!: Phaser.Input.Keyboard.Key;
    private keyA!: Phaser.Input.Keyboard.Key;
    private keyS!: Phaser.Input.Keyboard.Key;
    private keyD!: Phaser.Input.Keyboard.Key;
    private spaceKey!: Phaser.Input.Keyboard.Key;
    private shiftKey!: Phaser.Input.Keyboard.Key;

    // Input state dari virtual analog (mobile)
    private virtualMoveX: number = 0;
    private virtualMoveY: number = 0;
    private virtualAimAngle: number = -Math.PI / 2;
    private useVirtualAim: boolean = false;

    // Aiming state
    private aimAngle: number = -Math.PI / 2;
    private useCursorAim: boolean = false;

    // Bound handlers for proper cleanup
    private boundHandleVirtualMove: (dx: number, dy: number) => void;
    private boundHandleVirtualAim: (angle: number) => void;
    private boundHandleVirtualShoot: () => void;
    private boundHandleToggleAimMode: (useCursor: boolean) => void;

    // Power-up modifiers (set by MainScene)
    public hasDoubleShot: boolean = false;
    public hasMultiShot: boolean = false;
    public speedMultiplier: number = 1;

    constructor(scene: Phaser.Scene, x: number, y: number, bulletsGroup: Phaser.Physics.Arcade.Group) {
        super(scene, x, y, PLAYER.EMOJI, { fontSize: PLAYER.FONT_SIZE });

        this.setOrigin(0.5);
        this.bulletsGroup = bulletsGroup;

        // Setup WASD keys
        if (scene.input.keyboard) {
            this.keyW = scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W);
            this.keyA = scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A);
            this.keyS = scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.S);
            this.keyD = scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D);
            this.spaceKey = scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
            this.shiftKey = scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SHIFT);
        }

        scene.add.existing(this);
        scene.physics.add.existing(this);

        const body = this.body as Phaser.Physics.Arcade.Body;
        body.setCollideWorldBounds(true);
        body.setSize(PLAYER.HITBOX_SIZE, PLAYER.HITBOX_SIZE);
        body.setOffset(PLAYER.HITBOX_OFFSET, PLAYER.HITBOX_OFFSET);

        // Trail effect
        this.trailEmitter = scene.add.particles(0, 0, 'particle', {
            speed: PLAYER.TRAIL.SPEED,
            scale: { start: 1, end: 0 },
            alpha: { start: 0.5, end: 0 },
            lifespan: PLAYER.TRAIL.LIFESPAN,
            blendMode: 'ADD',
            frequency: PLAYER.TRAIL.FREQUENCY,
            follow: this,
            followOffset: { x: 0, y: 20 }
        });

        // Bind handlers for proper cleanup
        this.boundHandleVirtualMove = this.handleVirtualMove.bind(this);
        this.boundHandleVirtualAim = this.handleVirtualAim.bind(this);
        this.boundHandleVirtualShoot = this.handleVirtualShoot.bind(this);
        this.boundHandleToggleAimMode = this.handleToggleAimMode.bind(this);

        // Subscribe ke virtual analog events
        inputEventBus.on(INPUT_EVENTS.MOVE, this.boundHandleVirtualMove);
        inputEventBus.on(INPUT_EVENTS.AIM, this.boundHandleVirtualAim);
        inputEventBus.on(INPUT_EVENTS.SHOOT, this.boundHandleVirtualShoot);
        inputEventBus.on(INPUT_EVENTS.TOGGLE_AIM_MODE, this.boundHandleToggleAimMode);

        // Mouse click to shoot
        scene.input.on('pointerdown', this.handleMouseClick, this);
    }

    private handleToggleAimMode(useCursor: boolean): void {
        this.useCursorAim = useCursor;
    }

    private handleVirtualMove(dx: number, dy: number): void {
        this.virtualMoveX = dx;
        this.virtualMoveY = dy;
    }

    private handleVirtualAim(angle: number): void {
        this.virtualAimAngle = angle;
        this.useVirtualAim = true;
    }

    private handleVirtualShoot(): void {
        this.shoot(this.useVirtualAim ? this.virtualAimAngle : this.aimAngle);
    }

    private handleMouseClick(pointer: Phaser.Input.Pointer): void {
        // Don't shoot if game is paused (shop/pause menu open)
        const mainScene = this.scene as any;
        if (mainScene.isPaused || mainScene.isGameOver) return;

        const angle = Phaser.Math.Angle.Between(this.x, this.y, pointer.worldX, pointer.worldY);
        this.shoot(angle);
    }

    update(): void {
        const body = this.body as Phaser.Physics.Arcade.Body;
        if (!body) return;

        // --- MOVEMENT ---
        let vx = 0;
        let vy = 0;

        // Keyboard WASD
        if (this.keyW?.isDown) vy = -1;
        if (this.keyS?.isDown) vy = 1;
        if (this.keyA?.isDown) vx = -1;
        if (this.keyD?.isDown) vx = 1;

        // Add virtual analog input
        vx += this.virtualMoveX;
        vy += this.virtualMoveY;

        // Normalize diagonal movement
        const len = Math.sqrt(vx * vx + vy * vy);
        if (len > 0) {
            // Sprint: hold Shift for 1.5x speed, also apply power-up multiplier
            const sprintMultiplier = this.shiftKey?.isDown ? 1.5 : 1;
            const speed = PLAYER.MOVE_SPEED * sprintMultiplier * this.speedMultiplier;
            vx = (vx / len) * speed;
            vy = (vy / len) * speed;
        }

        body.setVelocity(vx, vy);

        // --- AIMING ---
        const pointer = this.scene.input.activePointer;
        if (this.useCursorAim && !this.useVirtualAim && pointer) {
            this.aimAngle = Phaser.Math.Angle.Between(this.x, this.y, pointer.worldX, pointer.worldY);
        } else if (!this.useCursorAim) {
            this.aimAngle = -Math.PI / 2; // Classic: always up
        }

        // Rotation
        const targetAngle = this.useVirtualAim ? this.virtualAimAngle : this.aimAngle;
        const targetDegrees = this.useCursorAim
            ? Phaser.Math.RadToDeg(targetAngle) + 90
            : 0;
        this.angle = Phaser.Math.Linear(this.angle, targetDegrees, 0.2);

        // --- SHOOTING ---
        if (Phaser.Input.Keyboard.JustDown(this.spaceKey)) {
            this.shoot(this.useVirtualAim ? this.virtualAimAngle : this.aimAngle);
        }
    }

    private shoot(angle: number): void {
        const offsetDistance = 30;
        const spawnX = this.x + Math.cos(angle) * offsetDistance;
        const spawnY = this.y + Math.sin(angle) * offsetDistance;

        // Determine bullet count and spread based on power-ups
        let bulletCount = 1;
        let spreadAngle = 0;

        if (this.hasMultiShot) {
            bulletCount = 3;
            spreadAngle = 0.3; // ~17 degrees
        } else if (this.hasDoubleShot) {
            bulletCount = 2;
            spreadAngle = 0.15;
        }

        // Spawn bullets
        for (let i = 0; i < bulletCount; i++) {
            let bulletAngle = angle;
            if (bulletCount > 1) {
                // Spread bullets evenly
                const offset = (i - (bulletCount - 1) / 2) * spreadAngle;
                bulletAngle = angle + offset;
            }
            const bx = this.x + Math.cos(bulletAngle) * offsetDistance;
            const by = this.y + Math.sin(bulletAngle) * offsetDistance;

            // OBJECT POOLING: Get reusing or create new
            const bullet = this.bulletsGroup.get(bx, by) as Bullet;
            if (bullet) {
                bullet.fire(bx, by, bulletAngle);
            }
        }

        // Muzzle flash
        const flash = this.scene.add.circle(
            spawnX, spawnY,
            EFFECTS.MUZZLE_FLASH.RADIUS,
            EFFECTS.MUZZLE_FLASH.COLOR,
            EFFECTS.MUZZLE_FLASH.ALPHA
        );
        flash.setBlendMode(Phaser.BlendModes.ADD);
        this.scene.tweens.add({
            targets: flash,
            scale: { from: 1, to: 1.5 },
            alpha: { from: EFFECTS.MUZZLE_FLASH.ALPHA, to: 0 },
            duration: EFFECTS.MUZZLE_FLASH.DURATION,
            onComplete: () => flash.destroy()
        });

        // Screen shake
        this.scene.cameras.main.shake(
            EFFECTS.SHAKE.LIGHT.duration,
            EFFECTS.SHAKE.LIGHT.intensity
        );

        // Play shoot sound
        const mainScene = this.scene as any;
        mainScene.audioManager?.playShoot();

        // Recoil effect
        this.scene.tweens.add({
            targets: this,
            scaleY: 0.8,
            scaleX: 1.2,
            duration: 50,
            yoyo: true,
            ease: 'Quad.out'
        });
    }

    destroy(fromScene?: boolean): void {
        // Cleanup event listeners (using bound references)
        inputEventBus.off(INPUT_EVENTS.MOVE, this.boundHandleVirtualMove);
        inputEventBus.off(INPUT_EVENTS.AIM, this.boundHandleVirtualAim);
        inputEventBus.off(INPUT_EVENTS.SHOOT, this.boundHandleVirtualShoot);
        inputEventBus.off(INPUT_EVENTS.TOGGLE_AIM_MODE, this.boundHandleToggleAimMode);
        this.scene.input.off('pointerdown', this.handleMouseClick, this);

        // Cleanup trail emitter
        if (this.trailEmitter) {
            this.trailEmitter.destroy();
        }

        super.destroy(fromScene);
    }
}
