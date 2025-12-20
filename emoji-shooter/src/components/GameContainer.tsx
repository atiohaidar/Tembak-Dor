import { useEffect, useRef } from "react";
import Phaser from "phaser";
import config from "../game/PhaserGame";

export default function GameContainer() {
    const gameRef = useRef<Phaser.Game | null>(null);

    // Hook ini jalan sekali pas komponen pertama kali muncul di layar
    useEffect(() => {
        // Kalau gamenya sudah jalan, nggak usah buat lagi (biar nggak dobel)
        if (gameRef.current) return;

        // Bikin instance game Phaser baru
        gameRef.current = new Phaser.Game({
            ...config, // Ambil semua settingan dari file config
            parent: "game-container", // Masukkan gamenya ke dalam div dengan id "game-container"
        });

        // Fungsi ini jalan pas komponen ditutup/dihapus (cleanup)
        return () => {
            // Hapus gamenya dari memori biar nggak menuh-menuhin RAM
            gameRef.current?.destroy(true);
            // Kosongkan lagi variabel simpanannya
            gameRef.current = null;
        };
    }, []);

    return (
        <div
            id="game-container"
            className="border border-purple-500"
        />
    );
}
