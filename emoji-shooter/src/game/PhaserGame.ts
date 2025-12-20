import Phaser from "phaser";
import MainScene from "./scenes/MainScene";

// Ini adalah objek konfigurasi (settingan) untuk game Phaser kita
const config: Phaser.Types.Core.GameConfig = {
    // Tipe renderer: AUTO berarti Phaser bakal milih WebGL (cepat) atau Canvas (biasa) secara otomatis
    type: Phaser.AUTO,
    // Lebar layar game (800 pixel)
    width: 800,
    // Tinggi layar game (600 pixel)
    height: 600,
    // Warna latar belakang game (hitam)
    backgroundColor: "#242424",
    // Pengaturan fisika dalam game
    physics: {
        // Kita pakai sistem 'arcade', ini yang paling ringan dan gampang buat game 2D
        default: "arcade",
        arcade: {
            // debug: false artinya kita nggak nampilin kotak batas (hitbox) objek
            debug: false,
        },
    },
    // Daftar 'Scene' atau layar yang ada di game. MainScene adalah layar utama kita.
    scene: [MainScene],
};

// Export settingan ini biar bisa dipakai di GameContainer.tsx
export default config;
