import Phaser from "phaser";
import Bullet from "./Bullet";

export default class Player extends Phaser.GameObjects.Text {
    // Tanda '!' memberitahu TypeScript bahwa variabel ini akan kita isi nanti di constructor
    private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
    private spaceKey!: Phaser.Input.Keyboard.Key;
    private bulletsGroup: Phaser.Physics.Arcade.Group;

    constructor(scene: Phaser.Scene, x: number, y: number, bulletsGroup: Phaser.Physics.Arcade.Group) {
        // Panggil super() untuk membuat objek teks berupa emoji 😎 dengan ukuran 40px
        super(scene, x, y, "😎", { fontSize: "40px" });

        // Atur origin ke 0.5 agar posisi (x,y) berada tepat di tengah emoji
        this.setOrigin(0.5);

        // Simpan referensi group peluru dari scene utama
        this.bulletsGroup = bulletsGroup;

        // Persiapkan input keyboard (Panah & Space)
        if (scene.input.keyboard) {
            this.cursors = scene.input.keyboard.createCursorKeys();
            this.spaceKey = scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
        }

        // Munculkan objek ini ke dalam game (layar)
        scene.add.existing(this);
        // Aktifkan sistem fisika (pergerakan/tabrakan) untuk pemain
        scene.physics.add.existing(this);

        const body = this.body as Phaser.Physics.Arcade.Body;
        // Pastikan pemain tidak bisa keluar dari batas layar game
        body.setCollideWorldBounds(true);
        // Atur ukuran kotak tabrakan (hitbox) agar pas dengan ukuran emoji
        body.setSize(30, 30);
        // Geser sedikit posisi kotak tabrakannya agar presisi di tengah
        body.setOffset(5, 5);
    }

    update() {
        const body = this.body as Phaser.Physics.Arcade.Body;
        if (!body) return;

        // Safety check: Jika input keyboard belum siap, jangan jalankan logika di bawah
        if (!this.cursors || !this.spaceKey) return;

        // Setel kecepatan horizontal ke 0 setiap frame (agar berhenti jika tombol dilepas)
        body.setVelocityX(0);

        // Logika Gerak: Cek tombol panah kiri/kanan
        if (this.cursors.left?.isDown) {
            body.setVelocityX(-300); // Gerak ke kiri
        } else if (this.cursors.right?.isDown) {
            body.setVelocityX(300); // Gerak ke kanan
        }

        // Logika Tembak: Jika tombol Space baru saja ditekan
        if (Phaser.Input.Keyboard.JustDown(this.spaceKey)) {
            this.shoot();
        }
    }

    private shoot() {
        // Buat objek peluru baru (50 pixel di atas posisi pemain)
        const bullet = new Bullet(this.scene, this.x, this.y - 50);
        // Masukkan peluru ke dalam group peluru agar bisa dideteksi tabrakannya nanti
        this.bulletsGroup.add(bullet);

        // Berikan kecepatan ke atas (-600) agar peluru meluncur
        const bulletBody = bullet.body as Phaser.Physics.Arcade.Body;
        if (bulletBody) {
            bulletBody.setVelocityY(-600);
        }
    }
}
