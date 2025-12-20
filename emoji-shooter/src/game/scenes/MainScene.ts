import Phaser from "phaser";
import Player from "../prefabs/Player";
import Enemy from "../prefabs/Enemy";

export default class MainScene extends Phaser.Scene {
    private player!: Player;
    private bullets!: Phaser.Physics.Arcade.Group;
    private enemies!: Phaser.Physics.Arcade.Group;

    private score: number = 0;
    private lives: number = 3;

    private scoreText!: Phaser.GameObjects.Text;
    private livesText!: Phaser.GameObjects.Text;
    private isGameOver: boolean = false;

    // Visual managers
    private explosionEmitter!: Phaser.GameObjects.Particles.ParticleEmitter;

    // Sound system (prepared for future audio files)
    private sounds: {
        shoot?: Phaser.Sound.BaseSound;
        explosion?: Phaser.Sound.BaseSound;
        bgm?: Phaser.Sound.BaseSound;
    } = {};

    constructor() {
        super("MainScene");
    }

    preload() {
        // TODO: Uncomment when audio files are added to public/sounds/
        // this.load.audio('shoot', 'sounds/shoot.mp3');
        // this.load.audio('explosion', 'sounds/explosion.mp3');
        // this.load.audio('bgm', 'sounds/bgm.mp3');
    }

    create() {
        this.isGameOver = false;
        this.score = 0;
        this.lives = 3;

        // --- POST PROCESSING (THE JUICE) ---
        // --- POST PROCESSING (THE JUICE) ---
        // Glow effect (Bloom) - makes bright things glow
        // REMOVED TEMPORARILY due to visual issues
        // if (this.renderer instanceof Phaser.Renderer.WebGL.WebGLRenderer) {
        //     this.cameras.main.postFX.addBloom(0xffffff, 1, 1, 0.5, 0.8);
        // }

        // --- BACKGROUND ---
        // Create textures programmatically
        const graphics = this.make.graphics({ x: 0, y: 0 });
        graphics.fillStyle(0xffffff, 1);
        graphics.fillCircle(1, 1, 1);
        graphics.generateTexture('star', 2, 2);

        // --- GROUPS ---
        this.bullets = this.physics.add.group({ runChildUpdate: true });
        this.enemies = this.physics.add.group({ runChildUpdate: true });

        // --- PARTICLES (ENHANCED) ---
        // Create multiple colored particles for variety
        const pGraphics = this.make.graphics({ x: 0, y: 0 });

        // Orange particle
        pGraphics.fillStyle(0xffaa00, 1);
        pGraphics.fillRect(0, 0, 6, 6);
        pGraphics.generateTexture('particle_orange', 6, 6);

        // Red particle
        pGraphics.clear();
        pGraphics.fillStyle(0xff4444, 1);
        pGraphics.fillRect(0, 0, 6, 6);
        pGraphics.generateTexture('particle_red', 6, 6);

        // Yellow particle
        pGraphics.clear();
        pGraphics.fillStyle(0xffff00, 1);
        pGraphics.fillRect(0, 0, 6, 6);
        pGraphics.generateTexture('particle_yellow', 6, 6);

        // Generic particle (used by Player trail)
        pGraphics.clear();
        pGraphics.fillStyle(0x00ffff, 1);
        pGraphics.fillRect(0, 0, 4, 4);
        pGraphics.generateTexture('particle', 4, 4);

        // Enhanced explosion emitter with multiple colors
        this.explosionEmitter = this.add.particles(0, 0, 'particle_orange', {
            lifespan: 800,
            speed: { min: 100, max: 300 },
            angle: { min: 0, max: 360 },
            scale: { start: 1.5, end: 0 },
            alpha: { start: 1, end: 0 },
            blendMode: 'ADD',
            emitting: false,
            gravityY: 100 // Add gravity for more realistic explosion
        });

        // --- PLAYER ---
        // Position at bottom center dynamically
        const startX = this.scale.width / 2;
        const startY = this.scale.height - 50;
        this.player = new Player(this, startX, startY, this.bullets);

        // --- UI ---
        const fontStyle = {
            fontFamily: '"Press Start 2P"',
            fontSize: "20px",
            color: "#fff",
        };

        this.scoreText = this.add.text(20, 20, "SCORE: 0", fontStyle);
        // Anchor lives text to the right
        this.livesText = this.add.text(this.scale.width - 200, 20, `LIVES: ${this.lives}`, { ...fontStyle, color: "#ff4444" });

        // --- STARFIELD (Call AFTER size is known) ---
        this.createStarfield();

        // --- TIMERS ---
        this.time.addEvent({
            delay: 1000,
            loop: true,
            callback: this.spawnEnemy,
            callbackScope: this,
        });

        // --- COLLISIONS ---
        this.physics.add.overlap(this.bullets, this.enemies, this.handleBulletEnemyCollision, undefined, this);
        this.physics.add.overlap(this.player, this.enemies, this.handlePlayerEnemyCollision, undefined, this);

        // --- RESIZE HANDLER ---
        this.scale.on('resize', this.handleResize, this);
    }

    private handleResize(gameSize: Phaser.Structs.Size) {
        // Update UI positions
        if (this.livesText) {
            this.livesText.setX(gameSize.width - 200);
        }

        // Update Player bounds and position if needed
        if (this.player) {
            this.player.y = gameSize.height - 50;
            // Update physics world bounds
            this.physics.world.setBounds(0, 0, gameSize.width, gameSize.height);
        }
    }

    private createStarfield() {
        const width = this.scale.width;
        // Background layer (slow, small)
        this.add.particles(0, 0, 'star', {
            x: { min: 0, max: width },
            y: -50,
            lifespan: 10000,
            speedY: { min: 20, max: 50 },
            scale: { min: 0.5, max: 1 },
            alpha: { min: 0.4, max: 0.8 },
            frequency: 100,
            blendMode: 'ADD'
        });

        // Foreground layer (faster, brighter)
        this.add.particles(0, 0, 'star', {
            x: { min: 0, max: width },
            y: -50,
            lifespan: 5000,
            speedY: { min: 100, max: 150 },
            scale: { min: 1, max: 1.5 },
            alpha: { min: 0.8, max: 1 },
            frequency: 300,
            blendMode: 'ADD'
        });
    }

    update() {
        if (this.isGameOver) return;

        this.player.update();

        const height = this.scale.height;

        this.enemies.children.each((child: any) => {
            const enemy = child as Enemy;
            // Use dynamic height + 50 buffer
            if (enemy.y > height + 50) {
                this.reduceLives();
                enemy.destroy();
            }
            return true;
        });
    }

    private reduceLives() {
        this.lives--;
        this.livesText.setText(`LIVES: ${this.lives}`);

        // Screen shake on damage
        this.cameras.main.shake(300, 0.01);
        // Flash red
        this.cameras.main.flash(200, 255, 0, 0);

        if (this.lives <= 0) {
            this.handleGameOver();
        }
    }

    private spawnEnemy() {
        if (this.isGameOver) return;

        const width = this.scale.width;
        const x = Phaser.Math.Between(50, width - 50);
        const enemy = new Enemy(this, x, -50);
        this.enemies.add(enemy);

        // Enemy spawn effect (pop in)
        this.tweens.add({
            targets: enemy,
            scale: { from: 0, to: 1 },
            duration: 400,
            ease: 'Back.out'
        });

        const enemyBody = enemy.body as Phaser.Physics.Arcade.Body;
        if (enemyBody) {
            enemyBody.setVelocityY(150);
        }
    }

    private handleBulletEnemyCollision(bulletObj: any, enemyObj: any) {
        // Explosion Effect
        this.createExplosion(enemyObj.x, enemyObj.y);

        // Float Score
        this.createFloatingText(enemyObj.x, enemyObj.y, "+10");

        bulletObj.destroy();
        enemyObj.destroy();

        this.score += 10;
        this.scoreText.setText(`SCORE: ${this.score}`);

        // Score pop effect
        this.tweens.add({
            targets: this.scoreText,
            scale: { from: 1.5, to: 1 },
            duration: 200,
            ease: 'Back.out'
        });
    }

    private createFloatingText(x: number, y: number, message: string) {
        const text = this.add.text(x, y, message, {
            fontFamily: '"Press Start 2P"',
            fontSize: "20px",
            color: "#ffff00",
            stroke: "#000",
            strokeThickness: 2
        }).setOrigin(0.5);

        this.tweens.add({
            targets: text,
            y: y - 50,
            alpha: { from: 1, to: 0 },
            duration: 800,
            ease: 'Quad.out',
            onComplete: () => {
                text.destroy();
            }
        });
    }

    private createExplosion(x: number, y: number) {
        // Bigger explosion with more particles (20 → 50)
        this.explosionEmitter.explode(50, x, y);

        // Enhanced screen shake (0.005 → 0.01)
        this.cameras.main.shake(150, 0.01);

        // Add flash effect for more impact
        this.cameras.main.flash(100, 255, 100, 50, false, (_camera: any, progress: number) => {
            // Flash callback (optional)
        });
    }

    private handlePlayerEnemyCollision(_player: any, _enemy: any) {
        this.createExplosion(_player.x, _player.y);
        this.handleGameOver();
    }

    private handleGameOver() {
        if (this.isGameOver) return;

        this.isGameOver = true;
        this.physics.pause();
        this.player.setTint(0xff0000);

        this.add.text(this.scale.width / 2, this.scale.height / 2, "GAME OVER\nClick to Restart", {
            fontFamily: '"Press Start 2P"',
            fontSize: "40px",
            color: "#ff0000",
            align: "center"
        }).setOrigin(0.5);

        this.input.on("pointerdown", () => {
            this.scene.restart();
        });
    }
}
