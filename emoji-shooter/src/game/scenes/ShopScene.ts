import Phaser from "phaser";
import { UI, SHOP } from "../GameConfig";
import GameDataManager from "../managers/GameDataManager";

export default class ShopScene extends Phaser.Scene {
    private gameData: GameDataManager;

    constructor() {
        super("ShopScene");
        this.gameData = GameDataManager.getInstance();
    }

    create() {
        const width = this.scale.width;
        const height = this.scale.height;

        // Dark background
        const bg = this.add.graphics();
        bg.fillStyle(0x111122, 1);
        bg.fillRect(0, 0, width, height);

        // Title
        this.add.text(width / 2, 50, "🛒 TOKO", {
            fontFamily: UI.FONT_FAMILY,
            fontSize: "48px",
            color: "#ffd700"
        }).setOrigin(0.5);

        // Current coins
        const coins = this.gameData.getCoins();
        const coinsText = this.add.text(width / 2, 110, `Koin: ${coins} 🪙`, {
            fontFamily: UI.FONT_FAMILY,
            fontSize: "24px",
            color: "#ffd700"
        }).setOrigin(0.5);

        // Shop items
        let yPos = 200;
        const items = Object.values(SHOP.ITEMS);

        items.forEach((item) => {
            const canAfford = coins >= item.price;
            const itemColor = canAfford ? "#ffffff" : "#666666";

            // Item background
            const itemBg = this.add.graphics();
            itemBg.fillStyle(0x333344, 0.9);
            itemBg.fillRoundedRect(width / 2 - 180, yPos - 30, 360, 90, 12);
            itemBg.lineStyle(2, canAfford ? 0x00ff00 : 0x666666, 0.5);
            itemBg.strokeRoundedRect(width / 2 - 180, yPos - 30, 360, 90, 12);

            // Emoji
            this.add.text(width / 2 - 140, yPos + 15, item.emoji, {
                fontSize: "48px"
            }).setOrigin(0.5);

            // Name
            this.add.text(width / 2 - 80, yPos, item.name, {
                fontFamily: UI.FONT_FAMILY,
                fontSize: "18px",
                color: itemColor
            }).setOrigin(0, 0.5);

            // Description
            this.add.text(width / 2 - 80, yPos + 28, item.description, {
                fontFamily: UI.FONT_FAMILY,
                fontSize: "12px",
                color: "#888888"
            }).setOrigin(0, 0.5);

            // Buy button
            const buyBtn = this.add.text(width / 2 + 120, yPos + 10, `${item.price} 🪙`, {
                fontFamily: UI.FONT_FAMILY,
                fontSize: "18px",
                color: canAfford ? "#00ff00" : "#ff0000",
                backgroundColor: canAfford ? "#003300" : "#330000",
                padding: { x: 15, y: 8 }
            }).setOrigin(0.5);

            if (canAfford) {
                buyBtn.setInteractive({ useHandCursor: true });
                buyBtn.on('pointerover', () => buyBtn.setScale(1.1));
                buyBtn.on('pointerout', () => buyBtn.setScale(1));
                buyBtn.on('pointerdown', () => {
                    this.purchaseItem(item.id, item.price, coinsText);
                });
            }

            yPos += 120;
        });

        // Back button
        const backBtn = this.add.text(width / 2, height - 80, "← KEMBALI", {
            fontFamily: UI.FONT_FAMILY,
            fontSize: "28px",
            color: "#00ffff",
            backgroundColor: "#003344",
            padding: { x: 20, y: 10 }
        }).setOrigin(0.5).setInteractive({ useHandCursor: true });

        backBtn.on('pointerover', () => backBtn.setScale(1.1));
        backBtn.on('pointerout', () => backBtn.setScale(1));
        backBtn.on('pointerdown', () => this.returnToGame());
    }

    private purchaseItem(itemId: string, price: number, coinsText: Phaser.GameObjects.Text): void {
        if (!this.gameData.spendCoins(price)) {
            return;
        }

        // Apply effect based on item
        switch (itemId) {
            case "extra_life":
                this.gameData.addExtraStartingLife();
                this.showConfirmation("❤️ +1 Nyawa Awal!");
                break;
            case "shield_start":
                this.gameData.setStartWithShield(true);
                this.showConfirmation("🛡️ Mulai dengan Shield!");
                break;
        }

        // Update coins display
        coinsText.setText(`Koin: ${this.gameData.getCoins()} 🪙`);

        // Refresh scene to update button states
        this.scene.restart();
    }

    private showConfirmation(message: string): void {
        const width = this.scale.width;
        const height = this.scale.height;

        const text = this.add.text(width / 2, height / 2, message, {
            fontFamily: UI.FONT_FAMILY,
            fontSize: "32px",
            color: "#00ff00",
            stroke: "#000",
            strokeThickness: 4
        }).setOrigin(0.5).setDepth(100);

        this.tweens.add({
            targets: text,
            y: height / 2 - 60,
            alpha: 0,
            scale: 1.5,
            duration: 1500,
            ease: "Power2",
            onComplete: () => text.destroy()
        });
    }

    private returnToGame(): void {
        this.scene.stop("ShopScene");
        this.scene.resume("MainScene");
    }
}
