import { useState, useCallback } from 'react';
import { SHOP } from '../game/GameConfig';
import GameDataManager from '../game/managers/GameDataManager';
import ViewHead from './ViewHead';

interface ShopItem {
    id: string;
    name: string;
    emoji: string;
    price: number;
}

export default function ShopView({ onBack }: { onBack: () => void }) {
    const [coins, setCoins] = useState(() => GameDataManager.getInstance().getCoins());
    const [purchaseMessage, setPurchaseMessage] = useState<string | null>(null);

    const handlePurchase = useCallback((item: ShopItem) => {
        const gameData = GameDataManager.getInstance();

        if (gameData.getCoins() < item.price) return;

        if (!gameData.spendCoins(item.price)) return;

        // Apply effect
        switch (item.id) {
            case "extra_life":
                gameData.addExtraStartingLife();
                setPurchaseMessage("Nyawa awal bertambah");
                break;
            case "shield_start":
                gameData.setStartWithShield(true);
                setPurchaseMessage("Perisai siap");
                break;
        }

        // Update coins display
        setCoins(gameData.getCoins());

        // Clear message after delay
        setTimeout(() => setPurchaseMessage(null), 1500);
    }, []);

    const items = Object.values(SHOP.ITEMS) as ShopItem[];

    return (
        <>
            <ViewHead title="Toko" onBack={onBack} />
            <p className="shop-coins" role="status">
                {purchaseMessage ?? <>Koin <b>{coins}</b></>}
            </p>
            <ul className="shop-items">
                {items.map((item) => (
                    <li key={item.id}>
                        <span className="shop-emoji" aria-hidden="true">{item.emoji}</span>
                        <span className="shop-name">{item.name}</span>
                        <button
                            type="button"
                            className="btn-price"
                            aria-label={`Beli ${item.name}, ${item.price} koin`}
                            disabled={coins < item.price}
                            onClick={() => handlePurchase(item)}
                        >
                            {item.price} 🪙
                        </button>
                    </li>
                ))}
            </ul>
        </>
    );
}
