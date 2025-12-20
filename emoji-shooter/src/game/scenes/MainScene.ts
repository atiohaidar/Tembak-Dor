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

    constructor() {
        super("MainScene");
    }

    create() {
        this.isGameOver = false;
        this.score = 0;
        this.lives = 3;

        // --- BACKGROUND ---
        // Create textures programmatically
        const graphics = this.make.graphics({ x: 0, y: 0 });
        graphics.fillStyle(0xffffff, 1);
        graphics.fillCircle(1, 1, 1);
        graphics.generateTexture('star', 2, 2);

        this.createStarfield();

        // --- GROUPS ---
        this.bullets = this.physics.add.group({ runChildUpdate: true });
        this.enemies = this.physics.add.group({ runChildUpdate: true });

        // --- PARTICLES ---
        const pGraphics = this.make.graphics({ x: 0, y: 0 });
        pGraphics.fillStyle(0xffaa00, 1);
        pGraphics.fillRect(0, 0, 4, 4);
        pGraphics.generateTexture('particle', 4, 4);

        // Create emitter but keep it paused/dormant
        // In Phaser 3.60+, add.particles returns a ParticleEmitter
        this.explosionEmitter = this.add.particles(0, 0, 'particle', {
            lifespan: 500,
            speed: { min: 50, max: 200 },
            angle: { min: 0, max: 360 },
            scale: { start: 1, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        // --- PLAYER ---
        this.player = new Player(this, 400, 550, this.bullets);

        // --- UI ---
        const fontStyle = {
            fontFamily: '"Press Start 2P"',
            fontSize: "20px",
            color: "#fff",
        };

        this.scoreText = this.add.text(20, 20, "SCORE: 0", fontStyle);
        this.livesText = this.add.text(600, 20, `LIVES: ${this.lives}`, { ...fontStyle, color: "#ff4444" });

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
    }

    private createStarfield() {
        // Background layer (slow, small)
        this.add.particles(0, 0, 'star', {
            x: { min: 0, max: 800 },
            y: -50,
            lifespan: 10000,
            speedY: { min: 20, max: 50 },
            scale: { min: 0.5, max: 1 },
            alpha: { min: 0.2, max: 0.5 },
            frequency: 100,
            blendMode: 'ADD'
        });

        // Foreground layer (faster, brighter)
        this.add.particles(0, 0, 'star', {
            x: { min: 0, max: 800 },
            y: -50,
            lifespan: 5000,
            speedY: { min: 100, max: 150 },
            scale: { min: 1, max: 1.5 },
            alpha: { min: 0.5, max: 1 },
            frequency: 300,
            blendMode: 'ADD'
        });
    }

    update() {
        if (this.isGameOver) return;

        this.player.update();

        this.enemies.children.each((child: any) => {
            const enemy = child as Enemy;
            if (enemy.y > 650) {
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
        const x = Phaser.Math.Between(50, 750);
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

    private createExplosion(x: number, y: number) {
        this.explosionEmitter.explode(20, x, y);
        this.cameras.main.shake(100, 0.005);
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

        this.add.text(400, 300, "GAME OVER\nClick to Restart", {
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
