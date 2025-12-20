/**
 * StatsManager - Manages game statistics, score, combo, and lives
 * Extracted from MainScene for better modularity
 */

import { GAME } from "../GameConfig";
import GameDataManager from "./GameDataManager";

export interface GameStats {
    score: number;
    lives: number;
    combo: number;
    maxCombo: number;
    sessionCoins: number;
    enemiesKilled: number;
    gameStartTime: number;
    waveReached: number;
}

export default class StatsManager {
    private score: number = 0;
    private lives: number = GAME.STARTING_LIVES;
    private combo: number = 0;
    private maxCombo: number = 0;
    private comboDecayTimer: number = 0;
    private sessionCoins: number = 0;
    private enemiesKilled: number = 0;
    private gameStartTime: number = 0;

    // Callback for UI updates
    private onScoreChange?: (score: number) => void;
    private onLivesChange?: (lives: number) => void;
    private onComboChange?: (combo: number) => void;
    private onCoinsChange?: (coins: number) => void;

    constructor() {
        this.reset();
    }

    /**
     * Set UI update callbacks
     */
    setCallbacks(
        onScoreChange: (score: number) => void,
        onLivesChange: (lives: number) => void,
        onComboChange: (combo: number) => void,
        onCoinsChange: (coins: number) => void
    ): void {
        this.onScoreChange = onScoreChange;
        this.onLivesChange = onLivesChange;
        this.onComboChange = onComboChange;
        this.onCoinsChange = onCoinsChange;
    }

    /**
     * Reset all stats for new game
     */
    reset(): void {
        this.score = 0;
        this.combo = 0;
        this.maxCombo = 0;
        this.comboDecayTimer = 0;
        this.sessionCoins = 0;
        this.enemiesKilled = 0;
        this.gameStartTime = Date.now();

        // Apply purchased upgrades
        const gameData = GameDataManager.getInstance();
        this.lives = GAME.STARTING_LIVES + gameData.getExtraStartingLives();
    }

    // ==================== SCORE ====================
    getScore(): number {
        return this.score;
    }

    addScore(amount: number): void {
        this.score += amount;
        this.onScoreChange?.(this.score);
    }

    // ==================== LIVES ====================
    getLives(): number {
        return this.lives;
    }

    addLife(): void {
        this.lives++;
        this.onLivesChange?.(this.lives);
    }

    reduceLives(): boolean {
        this.lives--;
        this.onLivesChange?.(this.lives);
        return this.lives <= 0; // Returns true if game over
    }

    // ==================== COMBO ====================
    getCombo(): number {
        return this.combo;
    }

    getMaxCombo(): number {
        return this.maxCombo;
    }

    getComboMultiplier(): number {
        return Math.min(this.combo, GAME.COMBO.MAX_MULTIPLIER);
    }

    addCombo(): void {
        this.combo++;
        if (this.combo > this.maxCombo) {
            this.maxCombo = this.combo;
        }
        this.comboDecayTimer = GAME.COMBO.DECAY_TIME;
        this.onComboChange?.(this.combo);
    }

    resetCombo(): void {
        this.combo = 0;
        this.onComboChange?.(0);
    }

    /**
     * Update combo decay - call in scene update loop
     */
    updateComboDecay(delta: number): void {
        if (this.combo > 0) {
            this.comboDecayTimer -= delta;
            if (this.comboDecayTimer <= 0) {
                this.resetCombo();
            }
        }
    }

    // ==================== COINS ====================
    getSessionCoins(): number {
        return this.sessionCoins;
    }

    addCoins(amount: number): void {
        this.sessionCoins += amount;
        GameDataManager.getInstance().addCoins(amount);
        this.onCoinsChange?.(this.sessionCoins);
    }

    // ==================== ENEMIES ====================
    getEnemiesKilled(): number {
        return this.enemiesKilled;
    }

    incrementEnemiesKilled(): void {
        this.enemiesKilled++;
    }

    // ==================== TIME ====================
    getTimeSurvived(): { minutes: number; seconds: number; formatted: string } {
        const timeSurvivedMs = Date.now() - this.gameStartTime;
        const minutes = Math.floor(timeSurvivedMs / 60000);
        const seconds = Math.floor((timeSurvivedMs % 60000) / 1000);
        return {
            minutes,
            seconds,
            formatted: `${minutes}:${seconds.toString().padStart(2, '0')}`
        };
    }

    // ==================== FULL STATS ====================
    getStats(waveReached: number): GameStats {
        return {
            score: this.score,
            lives: this.lives,
            combo: this.combo,
            maxCombo: this.maxCombo,
            sessionCoins: this.sessionCoins,
            enemiesKilled: this.enemiesKilled,
            gameStartTime: this.gameStartTime,
            waveReached
        };
    }
}
