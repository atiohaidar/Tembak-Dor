// EventEmitter sederhana untuk komunikasi antara React (MobileControls) dan Phaser (Player)
// Menggunakan pattern singleton agar instance yang sama dipakai di mana-mana

type EventCallback = (...args: any[]) => void;

class InputEventBus {
    private events: Map<string, EventCallback[]> = new Map();

    on(event: string, callback: EventCallback) {
        if (!this.events.has(event)) {
            this.events.set(event, []);
        }
        this.events.get(event)!.push(callback);
    }

    off(event: string, callback: EventCallback) {
        const callbacks = this.events.get(event);
        if (callbacks) {
            const index = callbacks.indexOf(callback);
            if (index > -1) {
                callbacks.splice(index, 1);
            }
        }
    }

    emit(event: string, ...args: any[]) {
        const callbacks = this.events.get(event);
        if (callbacks) {
            callbacks.forEach(cb => cb(...args));
        }
    }
}

// Singleton instance
export const inputEventBus = new InputEventBus();

// Event types untuk type safety
export const INPUT_EVENTS = {
    MOVE: 'move',           // (dx: number, dy: number) - normalized -1 to 1
    AIM: 'aim',             // (angle: number) - in radians
    SHOOT: 'shoot',         // () - fire command
    TOGGLE_AIM_MODE: 'toggle-aim-mode', // (useCursor: boolean) - toggle aiming mode
    HUD: 'hud',             // (hud: Partial<HudState>) - game to React
    SCREEN: 'screen',       // (screen: GameScreen | null) - game to React, null closes it
    ACTION: 'action',       // (action: GameAction) - React buttons to game
} as const;

export interface HudState {
    score: number;
    lives: number;
    coins: number;
    wave: number;
    combo: number;
}

export interface GameOverStats {
    score: number;
    highScore: number;
    isNewHighScore: boolean;
    coins: number;
    enemiesKilled: number;
    time: string;
    wave: number;
    maxCombo: number;
}

export type GameScreen =
    | { name: 'help' }
    | { name: 'pause' }
    | { name: 'gameover'; stats: GameOverStats };

export type GameAction = 'pause' | 'resume' | 'restart' | 'close-help';
