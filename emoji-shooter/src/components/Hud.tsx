import { useEffect, useState } from "react";
import { GAME } from "../game/GameConfig";
import { inputEventBus, INPUT_EVENTS } from "../game/inputEventBus";
import type { HudState } from "../game/inputEventBus";

interface HudProps {
    isHidden: boolean;
}

export default function Hud({ isHidden }: HudProps) {
    const [hud, setHud] = useState<HudState>({
        score: 0,
        lives: GAME.STARTING_LIVES,
        coins: 0,
        wave: 1,
        combo: 0
    });

    useEffect(() => {
        const handleHud = (changes: Partial<HudState>) => setHud(prev => ({ ...prev, ...changes }));
        inputEventBus.on(INPUT_EVENTS.HUD, handleHud);
        return () => inputEventBus.off(INPUT_EVENTS.HUD, handleHud);
    }, []);

    if (isHidden) return null;

    return (
        <header className="hud">
            <div className="hud-score">
                <span className="hud-number" aria-label="Skor">{hud.score}</span>
                {hud.combo >= 2 && (
                    <span className="hud-combo">Kombo x{Math.min(hud.combo, GAME.COMBO.MAX_MULTIPLIER)}</span>
                )}
            </div>
            <span className="hud-wave">Gelombang {hud.wave}</span>
            <div className="hud-side">
                <span aria-label={`Nyawa ${hud.lives}`}>❤️ <b>{hud.lives}</b></span>
                <span aria-label={`Koin ${hud.coins}`}>🪙 <b>{hud.coins}</b></span>
                <button
                    type="button"
                    className="menu-button"
                    aria-label="Menu"
                    aria-haspopup="dialog"
                    onClick={() => inputEventBus.emit(INPUT_EVENTS.ACTION, "pause")}
                >
                    <svg viewBox="0 0 16 16" aria-hidden="true">
                        <circle cx="8" cy="3.2" r="1.3" /><circle cx="8" cy="8" r="1.3" /><circle cx="8" cy="12.8" r="1.3" />
                    </svg>
                </button>
            </div>
        </header>
    );
}
