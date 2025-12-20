import Phaser from "phaser";

export default class MainScene extends Phaser.Scene {
    // =========================
    // DEKLARASI VARIABEL
    // =========================

    // Player berupa text emoji
    private player!: Phaser.GameObjects.Text;

    // Input keyboard (arrow)
    private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;

    // Tombol space untuk menembak
    private spaceKey!: Phaser.Input.Keyboard.Key;

    // Group peluru
    private bullets!: Phaser.Physics.Arcade.Group;

    // Group musuh
    private enemies!: Phaser.Physics.Arcade.Group;

    // Skor
    private score: number = 0;
    private scoreText!: Phaser.GameObjects.Text;

    // Status Game
    private isGameOver: boolean = false;

    constructor() {
        super("MainScene");
    }

    create() {
        // =========================
        // INPUT KEYBOARD
        // =========================

        // Arrow kiri, kanan, atas, bawah
        this.cursors = this.input.keyboard!.createCursorKeys();

        // Tombol SPACE
        this.spaceKey = this.input.keyboard!.addKey(
            Phaser.Input.Keyboard.KeyCodes.SPACE
        );

        // =========================
        // PLAYER
        // =========================

        // Membuat emoji player
        this.player = this.add
            .text(400, 550, "😎", { fontSize: "40px" })
            .setOrigin(0.5);

        // Menambahkan physics ke text
        this.physics.add.existing(this.player);

        // Ambil body physics player
        const playerBody = this.player.body as Phaser.Physics.Arcade.Body;

        // Player tidak boleh keluar layar
        playerBody.setCollideWorldBounds(true);

        // =========================
        // GROUP PELURU
        // =========================

        // Group physics untuk peluru
        this.bullets = this.physics.add.group();

        // =========================
        // GROUP MUSUH
        // =========================

        // Group physics untuk musuh
        this.enemies = this.physics.add.group();

        // =========================
        // SPAWN MUSUH BERKALA
        // =========================

        // Timer event: spawn musuh tiap 1.5 detik
        this.time.addEvent({
            delay: 1000, // Dipercepat dikit biar seru
            loop: true,
            callback: this.spawnEnemy,
            callbackScope: this,
        });

        // =========================
        // UI (SKOR)
        // =========================
        this.scoreText = this.add.text(16, 16, "Score: 0", {
            fontSize: "32px",
            color: "#fff",
        });

        // =========================
        // COLLISION
        // =========================

        // 1. Peluru vs Musuh
        this.physics.add.overlap(
            this.bullets,
            this.enemies,
            this.handleBulletEnemyCollision,
            undefined,
            this
        );

        // 2. Player vs Musuh (Bikin Game Over)
        this.physics.add.overlap(
            this.player,
            this.enemies,
            this.handlePlayerEnemyCollision,
            undefined,
            this
        );
    }

    update() {
        if (this.isGameOver) return;

        // Ambil body player
        const body = this.player.body as Phaser.Physics.Arcade.Body;

        // Reset kecepatan setiap frame
        body.setVelocityX(0);

        // =========================
        // GERAK PLAYER
        // =========================

        // Jika tombol kiri ditekan
        if (this.cursors.left?.isDown) {
            body.setVelocityX(-300);
        }
        // Jika tombol kanan ditekan
        else if (this.cursors.right?.isDown) {
            body.setVelocityX(300);
        }

        // =========================
        // MENEMBAK
        // =========================

        // JustDown → hanya sekali per tekan
        if (Phaser.Input.Keyboard.JustDown(this.spaceKey)) {
            this.shoot();
        }

        // =========================
        // CLEANUP (PENTING!)
        // =========================

        // Hapus peluru yang keluar layar atas
        this.bullets.getChildren().forEach((bullet: any) => {
            if (bullet.y < -50) {
                bullet.destroy();
            }
        });

        // Hapus musuh yang keluar layar bawah
        this.enemies.getChildren().forEach((enemy: any) => {
            if (enemy.y > 650) {
                enemy.destroy();
            }
        });
    }

    // =========================
    // FUNGSI MENEMBAK
    // =========================
    shoot() {
        // Membuat peluru emoji
        const bullet = this.add
            .text(this.player.x, this.player.y - 30, "🔵", {
                fontSize: "24px",
            })
            .setOrigin(0.5);

        // 1. Masukkan peluru ke group DULU
        this.bullets.add(bullet);

        // 2. Ambil body peluru (sudah otomatis ada physics karena masuk group)
        const body = bullet.body as Phaser.Physics.Arcade.Body;

        // 3. Kecilkan hitbox agar pas dengan emoji bulat (radius 10)
        // Ini mencegah "kotak raksasa" yang menghalangi
        body.setCircle(11);
        body.setOffset(-1, -1); // Menyuai posisi lingkaran agar pas di tengah

        // 4. Gerakkan peluru ke atas
        body.setVelocityY(-500);
    }

    // =========================
    // FUNGSI SPAWN MUSUH
    // =========================
    spawnEnemy() {
        // Posisi X random di layar
        const x = Phaser.Math.Between(50, 750);

        // Membuat musuh emoji
        const enemy = this.add
            .text(x, -50, "👾", { fontSize: "36px" })
            .setOrigin(0.5);

        // 1. Masukkan ke group DULU
        this.enemies.add(enemy);

        // 2. Ambil body musuh (sudah ada physics karena masuk group)
        const body = enemy.body as Phaser.Physics.Arcade.Body;

        // 3. Atur hitbox agar lebih presisi (kotak 30x30)
        body.setSize(30, 30);
        body.setOffset(2, 2);

        // 4. Musuh bergerak ke bawah
        body.setVelocityY(150);
    }

    // =========================
    // COLLISION HANDLER
    // =========================
    handleBulletEnemyCollision(
        bulletObj: any,
        enemyObj: any
    ) {
        // Hapus peluru
        bulletObj.destroy();

        // Hapus musuh
        enemyObj.destroy();

        // Tambah skor
        this.score += 10;
        this.scoreText.setText(`Score: ${this.score}`);
    }

    handlePlayerEnemyCollision(
        player: any,
        enemy: any
    ) {
        // Hentikan game
        this.isGameOver = true;
        this.physics.pause();

        // Ubah warna player jadi merah
        player.setTint(0xff0000);

        // Tampilkan teks Game Over
        this.add.text(400, 300, "GAME OVER\nKlik untuk Ulang", {
            fontSize: "64px",
            color: "#ff0000",
            align: "center"
        }).setOrigin(0.5);

        // Restart saat di-klik
        this.input.on("pointerdown", () => {
            this.score = 0;
            this.isGameOver = false;
            this.scene.restart();
        });
    }
}
