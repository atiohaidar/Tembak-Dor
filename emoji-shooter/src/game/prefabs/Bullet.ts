import Phaser from "phaser";

export default class Bullet extends Phaser.GameObjects.Text {
    constructor(scene: Phaser.Scene, x: number, y: number) {
        // Buat emoji 🔵 sebagai tampilan peluru
        super(scene, x, y, "🔵", { fontSize: "24px" });

        // Origin tengah agar putarannya/posisinya seimbang
        this.setOrigin(0.5);

        // Munculkan ke layar
        scene.add.existing(this);
        // Aktifkan fisika
        scene.physics.add.existing(this);

        const body = this.body as Phaser.Physics.Arcade.Body;
        // Gunakan bentuk Lingkaran (Circle) untuk hitbox peluru agar lebih alami
        body.setCircle(8);
        // Sesuaikan posisi lingkarannya agar pas di tengah gambar
        body.setOffset(4, 4);
        // Kecepatan awal meluncur ke atas
        body.setVelocityY(-600);
    }

    update() {
        // Spin the bullet
        this.angle += 5;

        // Optimasi: Jika peluru sudah melewati batas atas layar (-50px)
        if (this.y < -50) {
            // Hapus peluru dari memori agar game tidak berat (leak)
            this.destroy();
        }
    }
}
