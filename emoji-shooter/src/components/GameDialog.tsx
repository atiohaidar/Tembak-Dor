import { useEffect, useRef, useState } from "react";
import type { KeyboardEvent, SyntheticEvent } from "react";
import { POWERUPS } from "../game/GameConfig";
import { inputEventBus, INPUT_EVENTS } from "../game/inputEventBus";
import type { GameAction, GameOverStats, GameScreen } from "../game/inputEventBus";
import SettingsView from "./SettingsView";
import ShopView from "./ShopView";
import ViewHead from "./ViewHead";

type SubView = "help" | "settings" | "shop";

interface GameDialogProps {
    screen: GameScreen | null;
    touchControls: boolean;
    cursorAim: boolean;
    onToggleTouchControls: () => void;
    onToggleCursorAim: () => void;
}

const act = (action: GameAction) => inputEventBus.emit(INPUT_EVENTS.ACTION, action);

// Every screen on top of the game: a card in the middle, a bottom sheet on phones
export default function GameDialog({
    screen, touchControls, cursorAim, onToggleTouchControls, onToggleCursorAim
}: GameDialogProps) {
    const dialogRef = useRef<HTMLDialogElement>(null);
    const [subView, setSubView] = useState<SubView | null>(null);

    useEffect(() => {
        const dialog = dialogRef.current;
        if (!dialog) return;
        if (screen && !dialog.open) {
            dialog.showModal();
        } else if (!screen && dialog.open) {
            dialog.close();
            // Otherwise the menu button keeps focus and Space (shoot) would press it
            if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
        }
    }, [screen]);

    const back = () => setSubView(null);

    // Escape, or the back gesture on phones
    const leave = () => {
        if (subView) back();
        else if (screen?.name === "pause") act("resume");
        else if (screen?.name === "help") act("close-help");
    };

    // Keys stay inside the dialog, the game would otherwise swallow Space
    const handleKeyDown = (e: KeyboardEvent<HTMLDialogElement>) => {
        e.stopPropagation();
        if (e.key !== "Escape") return;
        e.preventDefault();
        leave();
    };

    const handleCancel = (e: SyntheticEvent<HTMLDialogElement>) => {
        e.preventDefault();
        leave();
    };

    // The browser may close it anyway, but the game is still waiting for an answer
    const handleClose = () => {
        if (screen) dialogRef.current?.showModal();
    };

    const renderView = () => {
        if (!screen) return null;
        if (screen.name === "gameover") return <GameOver stats={screen.stats} />;
        if (screen.name === "help") {
            return (
                <>
                    <h1>Cara main</h1>
                    <Help />
                    <button type="button" className="btn-main" onClick={() => act("close-help")}>Mulai</button>
                </>
            );
        }
        if (subView === "settings") return <SettingsView onBack={back} />;
        if (subView === "shop") return <ShopView onBack={back} />;
        if (subView === "help") {
            return (
                <>
                    <ViewHead title="Cara main" onBack={back} />
                    <Help />
                </>
            );
        }
        return (
            <>
                <h1>Jeda</h1>
                <button type="button" className="btn-main" onClick={() => act("resume")}>Lanjut</button>
                <div className="rows">
                    <button type="button" className="row" onClick={() => act("restart")}>Ulang</button>
                    <button type="button" className="row" onClick={() => setSubView("shop")}>Toko</button>
                    <button type="button" className="row" onClick={() => setSubView("help")}>Cara main</button>
                    <button type="button" className="row" onClick={() => setSubView("settings")}>Pengaturan</button>
                    <button type="button" className="row row-switch" role="switch" aria-checked={touchControls} onClick={onToggleTouchControls}>
                        Kontrol layar
                    </button>
                    <button type="button" className="row row-switch" role="switch" aria-checked={cursorAim} onClick={onToggleCursorAim}>
                        Bidik kursor
                    </button>
                </div>
            </>
        );
    };

    return (
        <dialog
            ref={dialogRef}
            className="game-dialog"
            onKeyDown={handleKeyDown}
            onCancel={handleCancel}
            onClose={handleClose}
        >
            <div className="game-dialog-body">{renderView()}</div>
        </dialog>
    );
}

function Help() {
    return (
        <>
            <p className="goal">Tembak semua musuh sebelum lolos.</p>
            <dl className="facts">
                <div><dt>Gerak</dt><dd>W A S D</dd></div>
                <div><dt>Lari</dt><dd>Shift</dd></div>
                <div><dt>Tembak</dt><dd>Spasi, klik</dd></div>
                <div><dt>Jeda</dt><dd>Esc</dd></div>
            </dl>
            <ul className="power-ups">
                {Object.values(POWERUPS.TYPES).map(({ emoji, label }) => (
                    <li key={label}><span aria-hidden="true">{emoji}</span>{label}</li>
                ))}
            </ul>
        </>
    );
}

function GameOver({ stats }: { stats: GameOverStats }) {
    const [showStats, setShowStats] = useState(false);
    const progress = stats.highScore > 0 ? stats.score / stats.highScore : 0;

    return (
        <>
            <h1>{stats.isNewHighScore ? "Rekor baru" : "Permainan selesai"}</h1>
            <p className={`final-score ${stats.score > 99999 ? "long" : ""}`}>{stats.score}</p>
            <div className="score-bar"><div style={{ width: `${progress * 100}%` }} /></div>
            <p className="score-row">
                <span>Rekor <b>{stats.highScore}</b></span>
                <span>Koin <b>+{stats.coins}</b></span>
            </p>
            {showStats && (
                <dl className="facts">
                    <div><dt>Musuh</dt><dd>{stats.enemiesKilled}</dd></div>
                    <div><dt>Waktu</dt><dd>{stats.time}</dd></div>
                    <div><dt>Gelombang</dt><dd>{stats.wave}</dd></div>
                    <div><dt>Kombo</dt><dd>{stats.maxCombo}x</dd></div>
                </dl>
            )}
            <button type="button" className="btn-main" onClick={() => act("restart")}>Ulang</button>
            <button type="button" className="btn-quiet" aria-expanded={showStats} onClick={() => setShowStats(!showStats)}>
                Statistik
            </button>
        </>
    );
}
