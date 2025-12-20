import { useState, useEffect, useCallback } from 'react';
import { inputEventBus, INPUT_EVENTS } from '../game/inputEventBus';
import { SHOP } from '../game/GameConfig';
import GameDataManager from '../game/managers/GameDataManager';

interface ShopItem {
    id: string;
    name: string;
    emoji: string;
    price: number;
    description: string;
}

export default function ShopOverlay() {
    const [visible, setVisible] = useState(false);
    const [coins, setCoins] = useState(0);
    const [purchaseMessage, setPurchaseMessage] = useState<string | null>(null);

    // Listen for shop open/close events
    useEffect(() => {
        const handleOpen = () => {
            setCoins(GameDataManager.getInstance().getCoins());
            setVisible(true);
        };
        const handleClose = () => setVisible(false);

        inputEventBus.on(INPUT_EVENTS.OPEN_SHOP, handleOpen);
        inputEventBus.on(INPUT_EVENTS.CLOSE_SHOP, handleClose);

        return () => {
            inputEventBus.off(INPUT_EVENTS.OPEN_SHOP, handleOpen);
            inputEventBus.off(INPUT_EVENTS.CLOSE_SHOP, handleClose);
        };
    }, []);

    const handlePurchase = useCallback((item: ShopItem) => {
        const gameData = GameDataManager.getInstance();

        if (gameData.getCoins() < item.price) return;

        if (!gameData.spendCoins(item.price)) return;

        // Apply effect
        switch (item.id) {
            case "extra_life":
                gameData.addExtraStartingLife();
                setPurchaseMessage("❤️ +1 Nyawa Awal!");
                break;
            case "shield_start":
                gameData.setStartWithShield(true);
                setPurchaseMessage("🛡️ Mulai dengan Shield!");
                break;
        }

        // Update coins display
        setCoins(gameData.getCoins());

        // Clear message after delay
        setTimeout(() => setPurchaseMessage(null), 1500);
    }, []);

    const handleClose = useCallback(() => {
        setVisible(false);
        inputEventBus.emit(INPUT_EVENTS.CLOSE_SHOP);
    }, []);

    if (!visible) return null;

    const items = Object.values(SHOP.ITEMS) as ShopItem[];

    return (
        <div style={{
            position: 'fixed',
            inset: 0,
            zIndex: 2000,
            background: 'rgba(0, 0, 20, 0.95)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            fontFamily: '"Press Start 2P", cursive'
        }}>
            {/* Title */}
            <h1 style={{
                fontSize: '32px',
                color: '#ffd700',
                marginBottom: '10px',
                textShadow: '2px 2px 0 #000'
            }}>
                🛒 TOKO
            </h1>

            {/* Coins */}
            <p style={{
                fontSize: '18px',
                color: '#ffd700',
                marginBottom: '30px'
            }}>
                Koin: {coins} 🪙
            </p>

            {/* Purchase Message */}
            {purchaseMessage && (
                <div style={{
                    position: 'absolute',
                    top: '40%',
                    fontSize: '24px',
                    color: '#00ff00',
                    textShadow: '2px 2px 0 #000',
                    animation: 'fadeUp 1.5s ease-out forwards'
                }}>
                    {purchaseMessage}
                </div>
            )}

            {/* Shop Items */}
            <div style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '20px',
                marginBottom: '40px'
            }}>
                {items.map((item) => {
                    const canAfford = coins >= item.price;
                    return (
                        <div
                            key={item.id}
                            style={{
                                background: 'rgba(50, 50, 70, 0.9)',
                                border: `2px solid ${canAfford ? '#00ff00' : '#666'}`,
                                borderRadius: '8px',
                                padding: '15px 25px',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '20px',
                                minWidth: '350px'
                            }}
                        >
                            <span style={{ fontSize: '40px' }}>{item.emoji}</span>
                            <div style={{ flex: 1 }}>
                                <p style={{
                                    fontSize: '14px',
                                    color: canAfford ? '#fff' : '#666',
                                    margin: 0
                                }}>
                                    {item.name}
                                </p>
                                <p style={{
                                    fontSize: '10px',
                                    color: '#888',
                                    margin: '5px 0 0 0'
                                }}>
                                    {item.description}
                                </p>
                            </div>
                            <button
                                onClick={() => handlePurchase(item)}
                                disabled={!canAfford}
                                style={{
                                    background: canAfford ? '#003300' : '#330000',
                                    border: `2px solid ${canAfford ? '#00ff00' : '#ff0000'}`,
                                    borderRadius: '4px',
                                    padding: '10px 15px',
                                    color: canAfford ? '#00ff00' : '#ff0000',
                                    fontSize: '12px',
                                    fontFamily: '"Press Start 2P", cursive',
                                    cursor: canAfford ? 'pointer' : 'not-allowed',
                                    transition: 'transform 0.1s'
                                }}
                                onMouseOver={(e) => canAfford && (e.currentTarget.style.transform = 'scale(1.1)')}
                                onMouseOut={(e) => e.currentTarget.style.transform = 'scale(1)'}
                            >
                                {item.price} 🪙
                            </button>
                        </div>
                    );
                })}
            </div>

            {/* Close Button */}
            <button
                onClick={handleClose}
                style={{
                    background: '#000',
                    border: '2px solid #ff4444',
                    borderRadius: '4px',
                    padding: '12px 30px',
                    color: '#ff4444',
                    fontSize: '16px',
                    fontFamily: '"Press Start 2P", cursive',
                    cursor: 'pointer'
                }}
                onMouseOver={(e) => e.currentTarget.style.transform = 'scale(1.1)'}
                onMouseOut={(e) => e.currentTarget.style.transform = 'scale(1)'}
            >
                ← KEMBALI
            </button>
        </div>
    );
}
