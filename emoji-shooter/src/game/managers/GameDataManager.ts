/**
 * GameDataManager - Manages persistent game data in localStorage
 * Handles coins, highscore, and purchased items
 */

const STORAGE_KEY = "emoji_shooter_data";

export interface GameData {
    coins: number;
    highScore: number;
    purchasedItems: string[];
    // Upgrades that apply at game start
    extraStartingLives: number;
    startWithShield: boolean;
    // New upgrades
    coinDropMultiplier: number;     // 1.0 = normal, 1.5 = +50%
    fireRateMultiplier: number;     // 1.0 = normal, 0.7 = 30% faster
    bulletSizeMultiplier: number;   // 1.0 = normal, 1.5 = 50% bigger
}

const DEFAULT_DATA: GameData = {
    coins: 0,
    highScore: 0,
    purchasedItems: [],
    extraStartingLives: 0,
    startWithShield: false,
    coinDropMultiplier: 1.0,
    fireRateMultiplier: 1.0,
    bulletSizeMultiplier: 1.0
};

export default class GameDataManager {
    private static instance: GameDataManager;
    private data: GameData;

    private constructor() {
        this.data = this.load();
    }

    static getInstance(): GameDataManager {
        if (!GameDataManager.instance) {
            GameDataManager.instance = new GameDataManager();
        }
        return GameDataManager.instance;
    }

    private load(): GameData {
        try {
            const stored = localStorage.getItem(STORAGE_KEY);
            if (stored) {
                return { ...DEFAULT_DATA, ...JSON.parse(stored) };
            }
        } catch (e) {
            console.warn("Failed to load game data:", e);
        }
        return { ...DEFAULT_DATA };
    }

    private save(): void {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
        } catch (e) {
            console.warn("Failed to save game data:", e);
        }
    }

    // ==================== COINS ====================
    getCoins(): number {
        return this.data.coins;
    }

    addCoins(amount: number): void {
        this.data.coins += amount;
        this.save();
    }

    spendCoins(amount: number): boolean {
        if (this.data.coins >= amount) {
            this.data.coins -= amount;
            this.save();
            return true;
        }
        return false;
    }

    // ==================== HIGHSCORE ====================
    getHighScore(): number {
        return this.data.highScore;
    }

    updateHighScore(score: number): boolean {
        if (score > this.data.highScore) {
            this.data.highScore = score;
            this.save();
            return true;
        }
        return false;
    }

    // ==================== PURCHASES ====================
    hasPurchased(itemId: string): boolean {
        return this.data.purchasedItems.includes(itemId);
    }

    purchaseItem(itemId: string): void {
        if (!this.hasPurchased(itemId)) {
            this.data.purchasedItems.push(itemId);
            this.save();
        }
    }

    // ==================== UPGRADES ====================
    getExtraStartingLives(): number {
        return this.data.extraStartingLives;
    }

    addExtraStartingLife(): void {
        this.data.extraStartingLives++;
        this.save();
    }

    shouldStartWithShield(): boolean {
        return this.data.startWithShield;
    }

    setStartWithShield(value: boolean): void {
        this.data.startWithShield = value;
        this.save();
    }

    // ==================== NEW UPGRADES ====================
    getCoinDropMultiplier(): number {
        return this.data.coinDropMultiplier;
    }

    upgradeCoinMagnet(): void {
        this.data.coinDropMultiplier = 1.5;
        this.save();
    }

    getFireRateMultiplier(): number {
        return this.data.fireRateMultiplier;
    }

    upgradeRapidFire(): void {
        this.data.fireRateMultiplier = 0.7; // 30% faster (lower = faster)
        this.save();
    }

    getBulletSizeMultiplier(): number {
        return this.data.bulletSizeMultiplier;
    }

    upgradeBigBullets(): void {
        this.data.bulletSizeMultiplier = 1.5;
        this.save();
    }

    // ==================== DEBUG ====================
    resetAllData(): void {
        this.data = { ...DEFAULT_DATA };
        this.save();
    }
}

