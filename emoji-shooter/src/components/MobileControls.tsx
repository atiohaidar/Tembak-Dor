import { useState, useRef, useCallback, useEffect } from 'react';
import { inputEventBus, INPUT_EVENTS } from '../game/inputEventBus';

interface JoystickState {
    active: boolean;
    x: number;
    y: number;
}

const DEADZONE = 0.15; // Ignore input below 15% of max radius

export default function MobileControls() {
    const [visible, setVisible] = useState(false);
    const [cursorAim, setCursorAim] = useState(true);
    const [moveStick, setMoveStick] = useState<JoystickState>({ active: false, x: 0, y: 0 });
    const [aimStick, setAimStick] = useState<JoystickState>({ active: false, x: 0, y: 0 });
    const [firePressed, setFirePressed] = useState(false);

    const moveRef = useRef<HTMLDivElement>(null);
    const aimRef = useRef<HTMLDivElement>(null);

    // Apply deadzone and emit move events
    useEffect(() => {
        if (moveStick.active) {
            const magnitude = Math.sqrt(moveStick.x ** 2 + moveStick.y ** 2);
            if (magnitude > DEADZONE) {
                // Remap from deadzone to 1
                const remapped = (magnitude - DEADZONE) / (1 - DEADZONE);
                const scale = remapped / magnitude;
                inputEventBus.emit(INPUT_EVENTS.MOVE, moveStick.x * scale, moveStick.y * scale);
            } else {
                inputEventBus.emit(INPUT_EVENTS.MOVE, 0, 0);
            }
        } else {
            inputEventBus.emit(INPUT_EVENTS.MOVE, 0, 0);
        }
    }, [moveStick]);

    // Apply deadzone and emit aim events
    useEffect(() => {
        if (aimStick.active) {
            const magnitude = Math.sqrt(aimStick.x ** 2 + aimStick.y ** 2);
            if (magnitude > DEADZONE) {
                const angle = Math.atan2(aimStick.y, aimStick.x);
                inputEventBus.emit(INPUT_EVENTS.AIM, angle);
            }
        }
    }, [aimStick]);

    const handleJoystickMove = useCallback((
        e: React.TouchEvent,
        ref: React.RefObject<HTMLDivElement | null>,
        setStick: React.Dispatch<React.SetStateAction<JoystickState>>
    ) => {
        if (!ref.current) return;

        const rect = ref.current.getBoundingClientRect();
        const centerX = rect.left + rect.width / 2;
        const centerY = rect.top + rect.height / 2;
        const maxRadius = rect.width / 2;

        const touch = e.touches[0];
        let dx = touch.clientX - centerX;
        let dy = touch.clientY - centerY;

        // Clamp to circle
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist > maxRadius) {
            dx = (dx / dist) * maxRadius;
            dy = (dy / dist) * maxRadius;
        }

        setStick({
            active: true,
            x: dx / maxRadius,
            y: dy / maxRadius
        });
    }, []);

    const handleJoystickEnd = useCallback((
        setStick: React.Dispatch<React.SetStateAction<JoystickState>>
    ) => {
        setStick({ active: false, x: 0, y: 0 });
    }, []);

    const handleShoot = useCallback(() => {
        setFirePressed(true);
        inputEventBus.emit(INPUT_EVENTS.SHOOT);
        setTimeout(() => setFirePressed(false), 100);
    }, []);

    const toggleVisibility = useCallback(() => {
        setVisible(v => !v);
    }, []);

    const toggleAimMode = useCallback(() => {
        setCursorAim(prev => {
            const newMode = !prev;
            inputEventBus.emit(INPUT_EVENTS.TOGGLE_AIM_MODE, newMode);
            return newMode;
        });
    }, []);

    // Dynamic styles for active joysticks
    const getMoveJoystickStyle = () => ({
        position: 'fixed' as const,
        left: '5vw',
        bottom: '5vw',
        width: '24vw',
        height: '24vw',
        borderRadius: '50%',
        background: moveStick.active
            ? 'rgba(100, 255, 100, 0.25)'
            : 'rgba(255, 255, 255, 0.15)',
        border: moveStick.active
            ? '3px solid rgba(100, 255, 100, 0.6)'
            : '3px solid rgba(255, 255, 255, 0.3)',
        boxShadow: moveStick.active
            ? '0 0 20px rgba(100, 255, 100, 0.4)'
            : 'none',
        zIndex: 1000,
        touchAction: 'none' as const,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        transition: 'background 0.15s, border 0.15s, box-shadow 0.15s'
    });

    const getAimJoystickStyle = () => ({
        position: 'fixed' as const,
        right: '5vw',
        bottom: '5vw',
        width: '24vw',
        height: '24vw',
        borderRadius: '50%',
        background: aimStick.active
            ? 'rgba(255, 150, 150, 0.25)'
            : 'rgba(255, 100, 100, 0.15)',
        border: aimStick.active
            ? '3px solid rgba(255, 150, 150, 0.6)'
            : '3px solid rgba(255, 100, 100, 0.3)',
        boxShadow: aimStick.active
            ? '0 0 20px rgba(255, 100, 100, 0.4)'
            : 'none',
        zIndex: 1000,
        touchAction: 'none' as const,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        transition: 'background 0.15s, border 0.15s, box-shadow 0.15s'
    });

    return (
        <>
            {/* Toggle Button */}
            <button
                onClick={toggleVisibility}
                style={{
                    position: 'fixed',
                    top: '80px',
                    right: '20px',
                    zIndex: 1000,
                    background: '#000',
                    border: visible ? '2px solid #00ff00' : '2px solid #888',
                    borderRadius: '0px',
                    padding: '8px 12px',
                    color: visible ? '#00ff00' : '#888',
                    fontSize: '10px',
                    fontFamily: '"Press Start 2P", cursive',
                    cursor: 'pointer',
                    touchAction: 'manipulation'
                }}
            >
                {visible ? '🎮 ON' : '🎮 OFF'}
            </button>

            {/* Aim Mode Toggle */}
            <button
                onClick={toggleAimMode}
                style={{
                    position: 'fixed',
                    top: '120px',
                    right: '20px',
                    zIndex: 1000,
                    background: '#000',
                    border: cursorAim ? '2px solid #00ffff' : '2px solid #ff00ff',
                    borderRadius: '0px',
                    padding: '8px 12px',
                    color: cursorAim ? '#00ffff' : '#ff00ff',
                    fontSize: '10px',
                    fontFamily: '"Press Start 2P", cursive',
                    cursor: 'pointer',
                    touchAction: 'manipulation'
                }}
            >
                {cursorAim ? '🎯 CURSOR' : '⬆️ CLASSIC'}
            </button>

            {visible && (
                <>
                    {/* Move Joystick */}
                    <div
                        ref={moveRef}
                        onTouchStart={(e) => handleJoystickMove(e, moveRef, setMoveStick)}
                        onTouchMove={(e) => handleJoystickMove(e, moveRef, setMoveStick)}
                        onTouchEnd={() => handleJoystickEnd(setMoveStick)}
                        style={getMoveJoystickStyle()}
                    >
                        <div
                            style={{
                                width: '35%',
                                height: '35%',
                                borderRadius: '50%',
                                background: moveStick.active
                                    ? 'rgba(100, 255, 100, 0.8)'
                                    : 'rgba(255, 255, 255, 0.5)',
                                boxShadow: moveStick.active
                                    ? '0 0 15px rgba(100, 255, 100, 0.8)'
                                    : '0 0 10px rgba(255, 255, 255, 0.5)',
                                transform: `translate(${moveStick.x * 6}vw, ${moveStick.y * 6}vw)`,
                                transition: moveStick.active ? 'none' : 'transform 0.1s ease-out'
                            }}
                        />
                        <span style={{
                            position: 'absolute',
                            bottom: '-25px',
                            fontSize: '10px',
                            color: 'rgba(255,255,255,0.5)',
                            fontFamily: '"Press Start 2P", cursive'
                        }}>MOVE</span>
                    </div>

                    {/* Aim Joystick */}
                    {cursorAim && (
                        <div
                            ref={aimRef}
                            onTouchStart={(e) => handleJoystickMove(e, aimRef, setAimStick)}
                            onTouchMove={(e) => handleJoystickMove(e, aimRef, setAimStick)}
                            onTouchEnd={() => handleJoystickEnd(setAimStick)}
                            style={getAimJoystickStyle()}
                        >
                            <div
                                style={{
                                    width: '35%',
                                    height: '35%',
                                    borderRadius: '50%',
                                    background: aimStick.active
                                        ? 'rgba(255, 150, 150, 0.8)'
                                        : 'rgba(255, 100, 100, 0.5)',
                                    boxShadow: aimStick.active
                                        ? '0 0 15px rgba(255, 150, 150, 0.8)'
                                        : '0 0 10px rgba(255, 100, 100, 0.5)',
                                    transform: `translate(${aimStick.x * 6}vw, ${aimStick.y * 6}vw)`,
                                    transition: aimStick.active ? 'none' : 'transform 0.1s ease-out'
                                }}
                            />
                            <span style={{
                                position: 'absolute',
                                bottom: '-25px',
                                fontSize: '10px',
                                color: 'rgba(255,100,100,0.5)',
                                fontFamily: '"Press Start 2P", cursive'
                            }}>AIM</span>
                        </div>
                    )}

                    {/* Fire Button with ripple effect */}
                    <button
                        onTouchStart={handleShoot}
                        style={{
                            position: 'fixed',
                            right: '32vw',
                            bottom: '5vw',
                            width: '18vw',
                            height: '18vw',
                            borderRadius: '50%',
                            background: firePressed
                                ? 'linear-gradient(135deg, #ff8888 0%, #ff6b6b 100%)'
                                : 'linear-gradient(135deg, #ff6b6b 0%, #ff4757 100%)',
                            border: '4px solid rgba(255, 255, 255, 0.3)',
                            boxShadow: firePressed
                                ? '0 0 30px rgba(255, 100, 100, 0.8), 0 0 60px rgba(255, 71, 87, 0.4)'
                                : '0 4px 15px rgba(255, 71, 87, 0.5)',
                            zIndex: 1000,
                            fontSize: '30px',
                            cursor: 'pointer',
                            touchAction: 'manipulation',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            transform: firePressed ? 'scale(0.9)' : 'scale(1)',
                            transition: 'transform 0.1s, box-shadow 0.1s, background 0.1s'
                        }}
                    >
                        🔥
                    </button>
                </>
            )}
        </>
    );
}

