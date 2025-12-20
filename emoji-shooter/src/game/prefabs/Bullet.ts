import Phaser from "phaser";

export default class Bullet extends Phaser.GameObjects.Text {
    private speed: number = 600;
    private launchAngle: number;

    constructor(scene: Phaser.Scene, x: number, y: number, angle: number = -Math.PI / 2) {
        // Buat emoji 🔵 sebagai tampilan peluru
        super(scene, x, y, "🔵", { fontSize: "24px" });

        this.launchAngle = angle;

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

        // Rotasi visual peluru mengikuti arah tembak
        this.rotation = angle + Math.PI / 2;
    }

    // Set velocity setelah bullet ditambahkan ke group
    public launch() {
        const body = this.body as Phaser.Physics.Arcade.Body;
        if (body) {
            const vx = Math.cos(this.launchAngle) * this.speed;
            const vy = Math.sin(this.launchAngle) * this.speed;
            body.setVelocity(vx, vy);
        }
    }

    update() {
        // Spin the bullet
        this.angle += 5;

        // Optimasi: Hapus peluru jika keluar layar (semua arah)
        const bounds = this.scene.scale;
        if (this.y < -50 || this.y > bounds.height + 50 ||
            this.x < -50 || this.x > bounds.width + 50) {
            this.destroy();
        }
    }
}

