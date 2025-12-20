import Phaser from "phaser";

export default class MainScene extends Phaser.Scene {
    // Definisi variabel yang bakal kita pakai di game ini
    private player!: Phaser.GameObjects.Text; // Karakter kita (emoji kacamata)
    private cursors!: Phaser.Types.Input.Keyboard.CursorKeys; // Tombol panah
    private bullets!: Phaser.Physics.Arcade.Group; // Wadah buat peluru-peluru
    private spaceKey!: Phaser.Input.Keyboard.Key; // Tombol spasi

    constructor() {
        super("MainScene"); // Ngasih nama scene ini "MainScene"
    }

    // create() jalan sekali pas game baru mulai
    create() {
        // === INPUT ===
        // Daftarkan tombol panah (atas, bawah, kiri, kanan)
        this.cursors = this.input.keyboard!.createCursorKeys();
        // Daftarkan tombol SPASI secara khusus buat nembak
        this.spaceKey = this.input.keyboard!.addKey(
            Phaser.Input.Keyboard.KeyCodes.SPACE
        );

        // === PLAYER ===
        // Tambahin emoji 😎 di posisi (x: 400, y: 550)
        this.player = this.add
            .text(400, 550, "😎", { fontSize: "40px" })
            .setOrigin(0.5);

        // Kasih 'nyawa' fisika ke si player biar bisa gerak dan nabrak
        this.physics.add.existing(this.player);

        const body = this.player.body as Phaser.Physics.Arcade.Body;
        // Biar player nggak bisa keluar dari batas layar game
        body.setCollideWorldBounds(true);

        // === BULLETS ===
        // Bikin grup peluru biar gampang ngurus banyak peluru sekaligus
        this.bullets = this.physics.add.group({
            classType: Phaser.GameObjects.Text,
            runChildUpdate: true,
        });
    }

    // update() jalan terus-menerus (biasanya 60 kali per detik)
    update() {
        const body = this.player.body as Phaser.Physics.Arcade.Body;

        // Reset kecepatan player jadi 0 dulu biar nggak meluncur terus
        body.setVelocityX(0);

        // === KONTROL GERAK KIRI / KANAN ===
        if (this.cursors.left?.isDown) {
            body.setVelocityX(-300); // Gerak ke kiri
        } else if (this.cursors.right?.isDown) {
            body.setVelocityX(300); // Gerak ke kanan
        }

        // === KONTROL TEMBAK ===
        // Kalau spasi dipencet (sekali tekan), panggil fungsi nembak
        if (Phaser.Input.Keyboard.JustDown(this.spaceKey)) {
            this.shoot();
        }
    }

    // Fungsi khusus buat bikin peluru keluar
    shoot() {
        // Bikin emoji peluru tepat di atas kepala player
        const bullet = this.add
            .text(this.player.x, this.player.y - 30, "🔵", {
                fontSize: "24px",
            })
            .setOrigin(0.5);

        // Kasih fisika ke peluru biar bisa meluncur
        this.physics.add.existing(bullet);

        const body = bullet.body as Phaser.Physics.Arcade.Body;
        // Kasih kecepatan ke ATAS (-500)
        body.setVelocityY(-500);

        // Masukin peluru yang baru dibuat ke dalam grup peluru
        this.bullets.add(bullet);
    }
}
