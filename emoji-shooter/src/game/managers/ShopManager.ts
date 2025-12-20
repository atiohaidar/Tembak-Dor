import Phaser from "phaser";
import { UI, SHOP } from "../GameConfig";
import GameDataManager from "./GameDataManager";
import MainScene from "../scenes/MainScene";

export default class ShopManager {
    private scene: MainScene;
    private shopOverlay: Phaser.GameObjects.Container | null = null;
    private shopButtons: Phaser.GameObjects.Text[] = []; // Track buttons separately
    private gameData: GameDataManager;

    constructor(scene: MainScene) {
        this.scene = scene;
        this.gameData = GameDataManager.getInstance();
    }

    public showShop(): void {
        const width = this.scene.scale.width;
        const height = this.scene.scale.height;

        // Background
        const bg = this.scene.add.graphics();
        bg.fillStyle(0x000000, 0.9);
        bg.fillRect(0, 0, width, height);

        // Title
        const title = this.scene.add.text(width / 2, 50, "🛒 TOKO", {
            fontFamily: UI.FONT_FAMILY,
            fontSize: "36px",
            color: "#ffd700"
        }).setOrigin(0.5);

        // Current coins
        const coins = this.gameData.getCoins();
        const coinsText = this.scene.add.text(width / 2, 100, `Koin: ${coins} 🪙`, {
            fontFamily: UI.FONT_FAMILY,
            fontSize: "20px",
            color: "#ffd700"
        }).setOrigin(0.5);

        const elements: Phaser.GameObjects.GameObject[] = [bg, title, coinsText];
        this.shopButtons = []; // Reset buttons array

        // Shop items
        let yPos = 180;
        const items = Object.values(SHOP.ITEMS);

        items.forEach((item) => {
            const canAfford = coins >= item.price;
            const itemColor = canAfford ? "#ffffff" : "#666666";

            const itemBg = this.scene.add.graphics();
            itemBg.fillStyle(0x333333, 0.8);
            itemBg.fillRoundedRect(width / 2 - 150, yPos - 25, 300, 80, 10);

            const emoji = this.scene.add.text(width / 2 - 120, yPos + 15, item.emoji, {
                fontSize: "40px"
            }).setOrigin(0.5);

            const name = this.scene.add.text(width / 2 - 60, yPos, item.name, {
                fontFamily: UI.FONT_FAMILY,
                fontSize: "16px",
                color: itemColor
            }).setOrigin(0, 0.5);

            const desc = this.scene.add.text(width / 2 - 60, yPos + 25, item.description, {
                fontFamily: UI.FONT_FAMILY,
                fontSize: "12px",
                color: "#888888"
            }).setOrigin(0, 0.5);

            // BUY BUTTON - Added OUTSIDE container for proper input handling
            const buyBtn = this.scene.add.text(width / 2 + 100, yPos + 10, `${item.price} 🪙`, {
                fontFamily: UI.FONT_FAMILY,
                fontSize: "16px",
                color: canAfford ? "#00ff00" : "#ff0000",
                backgroundColor: canAfford ? "#004400" : "#440000",
                padding: { x: 10, y: 5 }
            }).setOrigin(0.5).setDepth(1200);

            if (canAfford) {
                buyBtn.setInteractive({ useHandCursor: true });
                buyBtn.on('pointerover', () => buyBtn.setScale(1.1));
                buyBtn.on('pointerout', () => buyBtn.setScale(1));
                buyBtn.on('pointerdown', () => this.purchaseItem(item.id, item.price));
            }

            // Add to separate tracking array (NOT container)
            this.shopButtons.push(buyBtn);
            elements.push(itemBg, emoji, name, desc);
            yPos += 100;
        });

        // Close button - Also OUTSIDE container
        const closeBtn = this.scene.add.text(width / 2, height - 60, "✖ TUTUP", {
            fontFamily: UI.FONT_FAMILY,
            fontSize: "24px",
            color: "#ff4444"
        }).setOrigin(0.5).setInteractive({ useHandCursor: true }).setDepth(1200);

        closeBtn.on('pointerdown', () => this.hideShop());
        this.shopButtons.push(closeBtn);

        this.shopOverlay = this.scene.add.container(0, 0, elements).setDepth(1100);
    }

    private purchaseItem(itemId: string, price: number): void {
        if (!this.gameData.spendCoins(price)) {
            return;
        }

        // Apply effect based on item
        switch (itemId) {
            case "extra_life":
                this.gameData.addExtraStartingLife();
                this.showPurchaseConfirmation("❤️ +1 Nyawa Awal!");
                break;
            case "shield_start":
                this.gameData.setStartWithShield(true);
                this.showPurchaseConfirmation("🛡️ Mulai dengan Shield!");
                break;
            case "coin_magnet":
                this.gameData.upgradeCoinMagnet();
                this.showPurchaseConfirmation("🧲 +50% Drop Koin!");
                break;
            case "rapid_fire":
                this.gameData.upgradeRapidFire();
                this.showPurchaseConfirmation("🔥 Tembakan Lebih Cepat!");
                break;
            case "big_bullets":
                this.gameData.upgradeBigBullets();
                this.showPurchaseConfirmation("🎱 Peluru Lebih Besar!");
                break;
        }

        // Refresh shop to update coin display
        this.hideShop();
        this.showShop();
    }

    private showPurchaseConfirmation(message: string): void {
        const width = this.scene.scale.width;
        const height = this.scene.scale.height;

        const text = this.scene.add.text(width / 2, height / 2, message, {
            fontFamily: UI.FONT_FAMILY,
            fontSize: "24px",
            color: "#00ff00",
            stroke: "#000",
            strokeThickness: 4
        }).setOrigin(0.5).setDepth(1300);

        this.scene.tweens.add({
            targets: text,
            y: height / 2 - 50,
            alpha: 0,
            duration: 1500,
            ease: "Power2",
            onComplete: () => text.destroy()
        });
    }

    public hideShop(): void {
        // Destroy container
        if (this.shopOverlay) {
            this.shopOverlay.destroy();
            this.shopOverlay = null;
        }
        // Destroy buttons separately
        this.shopButtons.forEach(btn => btn.destroy());
        this.shopButtons = [];
    }
}

