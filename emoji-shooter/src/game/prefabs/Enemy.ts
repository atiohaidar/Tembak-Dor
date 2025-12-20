import Phaser from "phaser";

export default class Enemy extends Phaser.GameObjects.Text {
    constructor(scene: Phaser.Scene, x: number, y: number) {
        // Buat musuh berupa emoji 👾
        super(scene, x, y, "👾", { fontSize: "36px" });

        this.setOrigin(0.5);

        scene.add.existing(this);
        scene.physics.add.existing(this);

        const body = this.body as Phaser.Physics.Arcade.Body;
        // Atur hitbox musuh
        body.setSize(30, 30);
        body.setOffset(2, 2);
        // Musuh bergerak turun ke bawah (kecepatan 150)
        body.setVelocityY(150);

        // --- IDLE ANIMATION ---
        // Wobble effect
        scene.tweens.add({
            targets: this,
            angle: { from: -5, to: 5 },
            scaleX: { from: 0.9, to: 1.1 },
            scaleY: { from: 1.1, to: 0.9 },
            duration: 500,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut'
        });
    }

    // update() kita kosongkan karena pengecekan posisi akan dilakukan oleh MainScene
    // agar kita bisa mengurangi nyawa pemain jika musuh lolos.
    update() {

    }
}
