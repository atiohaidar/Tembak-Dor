import Phaser from "phaser";
import Player from "../prefabs/Player";
import Enemy from "../prefabs/Enemy";

export default class MainScene extends Phaser.Scene {
    // Referensi objek-objek penting dalam scene
    private player!: Player;
    private bullets!: Phaser.Physics.Arcade.Group;
    private enemies!: Phaser.Physics.Arcade.Group;

    private score: number = 0;
    private scoreText!: Phaser.GameObjects.Text;
    private isGameOver: boolean = false;

    constructor() {
        // Nama ID untuk scene ini agar bisa dipanggil (seperti saat restart)
        super("MainScene");
    }

    // create() dipanggil SATU KALI saat game dimulai
    create() {
        this.isGameOver = false; // Reset status game
        this.score = 0;          // Reset skor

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

    // Fungsi yang dipanggil saat pemain menabrak musuh
    private handlePlayerEnemyCollision(player: any, enemy: any) {
        this.isGameOver = true;   // Set status Game Over
        this.physics.pause();     // Hentikan semua gerakan fisika

        player.setTint(0xff0000); // Beri warna merah pada pemain (tanda kena hit)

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
