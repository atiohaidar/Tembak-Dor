import Phaser from "phaser";
import Player from "../prefabs/Player";
import Enemy from "../prefabs/Enemy";

export default class MainScene extends Phaser.Scene {
    // Referensi objek-objek penting dalam scene
    private player!: Player;
    private bullets!: Phaser.Physics.Arcade.Group;
    private enemies!: Phaser.Physics.Arcade.Group;

    private score: number = 0;
    private lives: number = 3; // Nyawa awal pemain

    private scoreText!: Phaser.GameObjects.Text;
    private livesText!: Phaser.GameObjects.Text;
    private isGameOver: boolean = false;

    constructor() {
        // Nama ID untuk scene ini agar bisa dipanggil (seperti saat restart)
        super("MainScene");
    }

    // create() dipanggil SATU KALI saat game dimulai
    create() {
        this.isGameOver = false; // Reset status game
        this.score = 0;          // Reset skor
        this.lives = 3;          // Reset nyawa ke 3 setiap game dimulai

        // Buat Group Fisika: Tempat berkumpulnya peluru & musuh agar mudah dikelola massal
        // runChildUpdate: true memanggil fungsi update() milik tiap prefab secara otomatis
        this.bullets = this.physics.add.group({ runChildUpdate: true });
        this.enemies = this.physics.add.group({ runChildUpdate: true });

        // Buat pemain dan berikan group peluru ke dalamnya
        this.player = new Player(this, 400, 550, this.bullets);

        // Tampilkan teks skor di pojok kiri atas
        this.scoreText = this.add.text(16, 16, "Score: 0", {
            fontSize: "32px",
            color: "#fff",
        });

        // Tampilkan teks Nyawa di pojok kanan atas
        this.livesText = this.add.text(600, 16, `Lives: ${this.lives}`, {
            fontSize: "32px",
            color: "#ff0000", // Warna merah biar kelihatan penting
        });

        // Pengatur waktu (Timer) untuk memunculkan musuh setiap 1 detik (1000ms)
        this.time.addEvent({
            delay: 1000,
            loop: true,
            callback: this.spawnEnemy,
            callbackScope: this,
        });

        // Logika Tabrakan (Collision):
        // 1. Jika peluru kena musuh, jalankan handleBulletEnemyCollision
        this.physics.add.overlap(this.bullets, this.enemies, this.handleBulletEnemyCollision, undefined, this);
        // 2. Jika pemain kena musuh, jalankan handlePlayerEnemyCollision
        this.physics.add.overlap(this.player, this.enemies, this.handlePlayerEnemyCollision, undefined, this);
    }

    // update() dipanggil PULUHAN KALI per detik (setiap frame)
    update() {
        if (this.isGameOver) return; // Berhenti jika game sudah kalah

        // Jalankan logika input & pergerakan pemain
        this.player.update();

        // LOGIKA BARU: Cek setiap musuh
        // Kita loop semua anggota di group enemies
        this.enemies.children.each((child: any) => {
            const enemy = child as Enemy;

            // Jika musuh lewat batas bawah layar (600px + toleransi)
            if (enemy.y > 650) {
                this.reduceLives(); // Kurangi nyawa
                enemy.destroy();    // Hapus musuh
            }
            return true; // Return true agar loop tidak berhenti (sebagai syarat tipe data Phaser)
        });
    }

    private reduceLives() {
        this.lives--; // Kurangi 1
        this.livesText.setText(`Lives: ${this.lives}`); // Update teks

        // Efek visual layar berkedip merah sedikit
        this.cameras.main.flash(200, 255, 0, 0);

        // Cek jika nyawa habis
        if (this.lives <= 0) {
            this.handleGameOver();
        }
    }

    private spawnEnemy() {
        if (this.isGameOver) return;

        // Pilih posisi horizontal (x) secara acak dari 50 sampai 750
        const x = Phaser.Math.Between(50, 750);
        // Buat musuh baru di atas layar (y = -50)
        const enemy = new Enemy(this, x, -50);
        // Masukkan musuh ke dalam group musuh
        this.enemies.add(enemy);

        // Paksa musuh turun setelah masuk group
        const enemyBody = enemy.body as Phaser.Physics.Arcade.Body;
        if (enemyBody) {
            enemyBody.setVelocityY(150); // Pastikan musuh turun
        }
    }

    // Fungsi yang dipanggil saat peluru mengenai musuh
    private handleBulletEnemyCollision(bulletObj: any, enemyObj: any) {
        bulletObj.destroy(); // Hapus peluru
        enemyObj.destroy();  // Hapus musuh

        this.score += 10;                     // Tambah skor 10
        this.scoreText.setText(`Score: ${this.score}`); // Update teks skor
    }

    // Fungsi yang dipanggil saat pemain menabrak musuh (INSTANT GAME OVER)
    private handlePlayerEnemyCollision(_player: any, _enemy: any) {
        this.handleGameOver();
    }

    // Fungsi sentral untuk mengurus Game Over
    private handleGameOver() {
        // Cek supaya tidak dijalankan berkali-kali
        if (this.isGameOver) return;

        this.isGameOver = true;   // Set status Game Over
        this.physics.pause();     // Hentikan semua gerakan fisika

        this.player.setTint(0xff0000); // Beri warna merah pada pemain

        // Tampilkan teks Game Over di tengah layar
        this.add.text(400, 300, "GAME OVER\nKlik untuk Ulang", {
            fontSize: "64px",
            color: "#ff0000",
            align: "center"
        }).setOrigin(0.5);

        // Jika pemain klik mouse/layar, game diulang
        this.input.on("pointerdown", () => {
            this.scene.restart();
        });
    }
}
