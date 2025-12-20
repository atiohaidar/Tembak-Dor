import { useEffect, useRef } from "react";
import Phaser from "phaser";
import config from "../game/PhaserGame";

export default function GameContainer() {
    const gameRef = useRef<Phaser.Game | null>(null);

    useEffect(() => {
        if (gameRef.current) return;

        gameRef.current = new Phaser.Game({
            ...config,
            parent: "game-container",
        });

        return () => {
            gameRef.current?.destroy(true);
            gameRef.current = null;
        };
    }, []);

    return (
        <div
      id= "game-container"
    className = "border border-purple-500"
        />
  );
}
