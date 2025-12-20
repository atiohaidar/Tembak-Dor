import Phaser from "phaser";
import { BOSS, POWERUPS } from "../GameConfig";

export default class Boss extends Phaser.GameObjects.Container {
    public hp: number;
    public maxHp: number;
    public scoreValue: number;
    private emoji: Phaser.GameObjects.Text;
    private healthBar: Phaser.GameObjects.Graphics;
    private healthBarBg: Phaser.GameObjects.Graphics;
    private enemyBulletsGroup: Phaser.Physics.Arcade.Group;
    private player: Phaser.GameObjects.GameObject;
    private attackTimer!: Phaser.Time.TimerEvent;
    private scene: Phaser.Scene;

    constructor(
        scene: Phaser.Scene,
        x: number,
        y: number,
        enemyBullets: Phaser.Physics.Arcade.Group,
        player: Phaser.GameObjects.GameObject
    ) {
        super(scene, x, y);
        this.scene = scene;
        this.maxHp = BOSS.hp;
        this.hp = BOSS.hp;
        this.scoreValue = BOSS.score;
        this.enemyBulletsGroup = enemyBullets;
        this.player = player;

        // Boss emoji
        this.emoji = scene.add.text(0, 0, BOSS.emoji, {
            fontSize: BOSS.fontSize
        }).setOrigin(0.5);
        this.add(this.emoji);

        // Health bar background
        this.healthBarBg = scene.add.graphics();
        this.healthBarBg.fillStyle(BOSS.HEALTH_BAR.bgColor, 1);
        this.healthBarBg.fillRect(
            -BOSS.HEALTH_BAR.width / 2,
            BOSS.HEALTH_BAR.yOffset,
            BOSS.HEALTH_BAR.width,
            BOSS.HEALTH_BAR.height
        );
        this.add(this.healthBarBg);

        // Health bar foreground
        this.healthBar = scene.add.graphics();
        this.updateHealthBar();
        this.add(this.healthBar);

        scene.add.existing(this as any);
        scene.physics.add.existing(this as any);

        const body = this.body as Phaser.Physics.Arcade.Body;
        body.setSize(70, 70);
        body.setOffset(-35, -35);

        // Movement pattern
        this.startMovement();

        // Attack pattern
        this.startAttacks();

        // Entry animation
        scene.tweens.add({
            targets: this,
            y: 100,
            duration: 2000,
            ease: "Power2"
        });
    }

    private updateHealthBar(): void {
        this.healthBar.clear();
        const healthPercent = this.hp / this.maxHp;
        this.healthBar.fillStyle(BOSS.HEALTH_BAR.fgColor, 1);
        this.healthBar.fillRect(
            -BOSS.HEALTH_BAR.width / 2,
            BOSS.HEALTH_BAR.yOffset,
            BOSS.HEALTH_BAR.width * healthPercent,
            BOSS.HEALTH_BAR.height
        );
    }

    private startMovement(): void {
        // Side-to-side movement
        this.scene.tweens.add({
            targets: this,
            x: { from: 100, to: this.scene.scale.width - 100 },
            duration: 3000,
            yoyo: true,
            repeat: -1,
            ease: "Sine.easeInOut"
        });
    }

    private startAttacks(): void {
        this.attackTimer = this.scene.time.addEvent({
            delay: BOSS.ATTACKS.BURST.interval,
            loop: true,
            callback: this.burstAttack,
            callbackScope: this
        });
    }

    private burstAttack(): void {
        if (!this.active) return;

        const bulletCount = BOSS.ATTACKS.BURST.bulletCount;
        const angleStep = (Math.PI * 2) / bulletCount;

        for (let i = 0; i < bulletCount; i++) {
            const angle = angleStep * i;
            this.createBossBullet(angle);
        }

        // Visual feedback
        this.scene.tweens.add({
            targets: this.emoji,
            scale: { from: 1.3, to: 1 },
            duration: 200
        });
    }

    private createBossBullet(angle: number): void {
        const bullet = this.scene.add.text(this.x, this.y, "🔴", {
            fontSize: "16px"
        }).setOrigin(0.5);

        this.scene.physics.add.existing(bullet);
        this.enemyBulletsGroup.add(bullet);

        const body = bullet.body as Phaser.Physics.Arcade.Body;
        const speed = 200;
        body.setVelocity(
            Math.cos(angle) * speed,
            Math.sin(angle) * speed
        );
        body.setCircle(6);
    }

    takeDamage(amount: number = 1): boolean {
        this.hp -= amount;
        this.updateHealthBar();

        // Damage flash
        this.emoji.setTint(0xff0000);
        this.scene.time.delayedCall(100, () => this.emoji.clearTint());

        // Screen shake
        this.scene.cameras.main.shake(50, 0.003);

        if (this.hp <= 0) {
            return true; // Dead
        }
        return false;
    }

    destroy(fromScene?: boolean): void {
        if (this.attackTimer) {
            this.attackTimer.destroy();
        }
        super.destroy(fromScene);
    }
}
