import Phaser from "phaser";
import Bullet from "./Bullet";
import { inputEventBus, INPUT_EVENTS } from "../inputEventBus";

export default class Player extends Phaser.GameObjects.Text {
    private bulletsGroup: Phaser.Physics.Arcade.Group;
    private trailEmitter!: Phaser.GameObjects.Particles.ParticleEmitter;

    // Keyboard keys
    private keyW!: Phaser.Input.Keyboard.Key;
    private keyA!: Phaser.Input.Keyboard.Key;
    private keyS!: Phaser.Input.Keyboard.Key;
    private keyD!: Phaser.Input.Keyboard.Key;
    private spaceKey!: Phaser.Input.Keyboard.Key;

    // Input state dari virtual analog (mobile)
    private virtualMoveX: number = 0;
    private virtualMoveY: number = 0;
    private virtualAimAngle: number = -Math.PI / 2; // Default: ke atas
    private useVirtualAim: boolean = false;

    // Aiming state
    private aimAngle: number = -Math.PI / 2; // Default: ke atas
    private useCursorAim: boolean = false; // true = cursor mode, false = classic (always up)

    // Movement speed
    private moveSpeed: number = 300;

    constructor(scene: Phaser.Scene, x: number, y: number, bulletsGroup: Phaser.Physics.Arcade.Group) {
        super(scene, x, y, "👆", { fontSize: "40px" });

        this.setOrigin(0.5);
        this.bulletsGroup = bulletsGroup;

        // Setup WASD keys
        if (scene.input.keyboard) {
            this.keyW = scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W);
            this.keyA = scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A);
            this.keyS = scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.S);
            this.keyD = scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D);
            this.spaceKey = scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
        }

        scene.add.existing(this);
        scene.physics.add.existing(this);

        const body = this.body as Phaser.Physics.Arcade.Body;
        body.setCollideWorldBounds(true);
        body.setSize(30, 30);
        body.setOffset(5, 5);

        // Trail effect
        this.trailEmitter = scene.add.particles(0, 0, 'particle', {
            speed: 100,
            scale: { start: 1, end: 0 },
            alpha: { start: 0.5, end: 0 },
            lifespan: 300,
            blendMode: 'ADD',
            frequency: 50,
            follow: this,
            followOffset: { x: 0, y: 20 }
        });

        // Subscribe ke virtual analog events dari mobile controls
        inputEventBus.on(INPUT_EVENTS.MOVE, this.handleVirtualMove.bind(this));
        inputEventBus.on(INPUT_EVENTS.AIM, this.handleVirtualAim.bind(this));
        inputEventBus.on(INPUT_EVENTS.SHOOT, this.handleVirtualShoot.bind(this));
        inputEventBus.on(INPUT_EVENTS.TOGGLE_AIM_MODE, this.handleToggleAimMode.bind(this));

        // Mouse click to shoot
        scene.input.on('pointerdown', this.handleMouseClick, this);
    }

    private handleToggleAimMode(useCursor: boolean) {
        this.useCursorAim = useCursor;
    }

    private handleVirtualMove(dx: number, dy: number) {
        this.virtualMoveX = dx;
        this.virtualMoveY = dy;
    }

    private handleVirtualAim(angle: number) {
        this.virtualAimAngle = angle;
        this.useVirtualAim = true;
    }

    private handleVirtualShoot() {
        this.shoot(this.useVirtualAim ? this.virtualAimAngle : this.aimAngle);
    }

    private handleMouseClick(pointer: Phaser.Input.Pointer) {
        // Hitung angle dari player ke posisi klik
        const angle = Phaser.Math.Angle.Between(this.x, this.y, pointer.worldX, pointer.worldY);
        this.shoot(angle);
    }

    update() {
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

        // Tambahkan input dari virtual analog (mobile)
        vx += this.virtualMoveX;
        vy += this.virtualMoveY;

        // Normalize diagonal movement
        const len = Math.sqrt(vx * vx + vy * vy);
        if (len > 0) {
            vx = (vx / len) * this.moveSpeed;
            vy = (vy / len) * this.moveSpeed;
        }

        body.setVelocity(vx, vy);

        // --- AIMING (Mouse) ---
        const pointer = this.scene.input.activePointer;
        if (this.useCursorAim && !this.useVirtualAim && pointer) {
            this.aimAngle = Phaser.Math.Angle.Between(this.x, this.y, pointer.worldX, pointer.worldY);
        } else if (!this.useCursorAim) {
            // Classic mode: selalu ke atas
            this.aimAngle = -Math.PI / 2;
        }

        // Rotasi player mengikuti arah aim (hanya jika cursor mode)
        const targetAngle = this.useVirtualAim ? this.virtualAimAngle : this.aimAngle;
        const targetDegrees = this.useCursorAim
            ? Phaser.Math.RadToDeg(targetAngle) + 90
            : 0; // Classic mode: player selalu menghadap ke atas
        this.angle = Phaser.Math.Linear(this.angle, targetDegrees, 0.2);

        // --- SHOOTING (Space) ---
        if (Phaser.Input.Keyboard.JustDown(this.spaceKey)) {
            this.shoot(this.useVirtualAim ? this.virtualAimAngle : this.aimAngle);
        }

        // Reset virtual aim flag setiap frame (akan di-set lagi jika analog dipakai)
        // this.useVirtualAim = false; // Commented: keep last aim direction
    }

    private shoot(angle: number) {
        // Hitung offset spawn peluru (sedikit di depan player)
        const offsetDistance = 30;
        const spawnX = this.x + Math.cos(angle) * offsetDistance;
        const spawnY = this.y + Math.sin(angle) * offsetDistance;

        const bullet = new Bullet(this.scene, spawnX, spawnY, angle);
        this.bulletsGroup.add(bullet);
        bullet.launch(); // Set velocity setelah ditambahkan ke group

        // Muzzle flash effect (simple circle flash)
        const flash = this.scene.add.circle(spawnX, spawnY, 12, 0xffff00, 0.9);
        flash.setBlendMode(Phaser.BlendModes.ADD);
        this.scene.tweens.add({
            targets: flash,
            scale: { from: 1, to: 1.5 },
            alpha: { from: 0.9, to: 0 },
            duration: 80,
            onComplete: () => flash.destroy()
        });

        // Subtle screen shake when shooting
        this.scene.cameras.main.shake(40, 0.002);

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

    destroy(fromScene?: boolean) {
        // Cleanup event listeners
        inputEventBus.off(INPUT_EVENTS.MOVE, this.handleVirtualMove.bind(this));
        inputEventBus.off(INPUT_EVENTS.AIM, this.handleVirtualAim.bind(this));
        inputEventBus.off(INPUT_EVENTS.SHOOT, this.handleVirtualShoot.bind(this));
        this.scene.input.off('pointerdown', this.handleMouseClick, this);
        super.destroy(fromScene);
    }
}

