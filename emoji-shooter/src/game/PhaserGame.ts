import Phaser from "phaser";
import MainScene from "./scenes/MainScene";
import ShopScene from "./scenes/ShopScene";

// Ini adalah objek konfigurasi (settingan) untuk game Phaser kita
const config: Phaser.Types.Core.GameConfig = {
    // Tipe renderer: AUTO berarti Phaser bakal milih WebGL (cepat) atau Canvas (biasa) secara otomatis
    type: Phaser.AUTO,
    // Gunakan mode RESIZE agar game menyesuaikan ukuran layar browser
    scale: {
        mode: Phaser.Scale.RESIZE,
        autoCenter: Phaser.Scale.NO_CENTER,
        width: '100%',
        height: '100%',
    },
    // Transparan agar background CSS terlihat
    transparent: true,
    // Pengaturan fisika dalam game
    physics: {
        // Kita pakai sistem 'arcade', ini yang paling ringan dan gampang buat game 2D
        default: "arcade",
        arcade: {
            // debug: false agar kotak-kotak pembantu (hitbox) tidak terlihat
            debug: false,
        },
    },
    // Daftar 'Scene' atau layar yang ada di game. MainScene adalah layar utama kita.
    scene: [MainScene, ShopScene],
};

// Export settingan ini biar bisa dipakai di GameContainer.tsx
export default config;
