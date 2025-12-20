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
    }

    update() {
        // Jika musuh sudah lewat batas bawah layar (650px)
        if (this.y > 650) {
            // Hapus musuh agar tidak membebani game
            this.destroy();
        }
    }
}
