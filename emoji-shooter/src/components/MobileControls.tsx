import { useState, useRef, useCallback, useEffect } from 'react';
import { inputEventBus, INPUT_EVENTS } from '../game/inputEventBus';

interface JoystickState {
    active: boolean;
    x: number;
    y: number;
}

export default function MobileControls() {
    const [visible, setVisible] = useState(false);
    const [cursorAim, setCursorAim] = useState(true); // true = cursor mode, false = classic
    const [moveStick, setMoveStick] = useState<JoystickState>({ active: false, x: 0, y: 0 });
    const [aimStick, setAimStick] = useState<JoystickState>({ active: false, x: 0, y: 0 });

    const moveRef = useRef<HTMLDivElement>(null);
    const aimRef = useRef<HTMLDivElement>(null);

    // Detect touch device on mount
    useEffect(() => {
        const isTouchDevice = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
        setVisible(isTouchDevice);
    }, []);

    // Emit move events when stick changes
    useEffect(() => {
        if (moveStick.active) {
            inputEventBus.emit(INPUT_EVENTS.MOVE, moveStick.x, moveStick.y);
        } else {
            inputEventBus.emit(INPUT_EVENTS.MOVE, 0, 0);
        }
    }, [moveStick]);

    // Emit aim events when stick changes
    useEffect(() => {
        if (aimStick.active && (aimStick.x !== 0 || aimStick.y !== 0)) {
            const angle = Math.atan2(aimStick.y, aimStick.x);
            inputEventBus.emit(INPUT_EVENTS.AIM, angle);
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

        // Normalize to -1 to 1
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
        inputEventBus.emit(INPUT_EVENTS.SHOOT);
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

    return (
        <>
            {/* Toggle Button - Always visible */}
            <button
                onClick={toggleVisibility}
                style={{
                    position: 'fixed',
                    top: '80px',
                    right: '20px',
                    zIndex: 1000,
                    background: visible ? 'rgba(100, 200, 100, 0.8)' : 'rgba(100, 100, 100, 0.8)',
                    border: 'none',
                    borderRadius: '8px',
                    padding: '8px 12px',
                    color: 'white',
                    fontSize: '12px',
                    fontFamily: '"Press Start 2P", cursive',
                    cursor: 'pointer',
                    touchAction: 'manipulation'
                }}
            >
                {visible ? '🎮 ON' : '🎮 OFF'}
            </button>

            {/* Aim Mode Toggle - Always visible */}
            <button
                onClick={toggleAimMode}
                style={{
                    position: 'fixed',
                    top: '120px',
                    right: '20px',
                    zIndex: 1000,
                    background: cursorAim
                        ? 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'
                        : 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
                    border: 'none',
                    borderRadius: '8px',
                    padding: '8px 12px',
                    color: 'white',
                    fontSize: '10px',
                    fontFamily: '"Press Start 2P", cursive',
                    cursor: 'pointer',
                    touchAction: 'manipulation',
                    boxShadow: '0 2px 10px rgba(0,0,0,0.3)'
                }}
            >
                {cursorAim ? '🎯 CURSOR' : '⬆️ CLASSIC'}
            </button>

            {visible && (
                <>
                    {/* Move Joystick (Left) */}
                    <div
                        ref={moveRef}
                        onTouchStart={(e) => handleJoystickMove(e, moveRef, setMoveStick)}
                        onTouchMove={(e) => handleJoystickMove(e, moveRef, setMoveStick)}
                        onTouchEnd={() => handleJoystickEnd(setMoveStick)}
                        style={{
                            position: 'fixed',
                            left: '30px',
                            bottom: '30px',
                            width: '120px',
                            height: '120px',
                            borderRadius: '50%',
                            background: 'rgba(255, 255, 255, 0.15)',
                            border: '3px solid rgba(255, 255, 255, 0.3)',
                            zIndex: 1000,
                            touchAction: 'none',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center'
                        }}
                    >
                        {/* Joystick Knob */}
                        <div
                            style={{
                                width: '50px',
                                height: '50px',
                                borderRadius: '50%',
                                background: 'rgba(255, 255, 255, 0.5)',
                                boxShadow: '0 0 10px rgba(255, 255, 255, 0.5)',
                                transform: `translate(${moveStick.x * 35}px, ${moveStick.y * 35}px)`,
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

                    {/* Aim Joystick (Right) - Only visible in cursor mode */}
                    {cursorAim && (
                        <div
                            ref={aimRef}
                            onTouchStart={(e) => handleJoystickMove(e, aimRef, setAimStick)}
                            onTouchMove={(e) => handleJoystickMove(e, aimRef, setAimStick)}
                            onTouchEnd={() => handleJoystickEnd(setAimStick)}
                            style={{
                                position: 'fixed',
                                right: '30px',
                                bottom: '30px',
                                width: '120px',
                                height: '120px',
                                borderRadius: '50%',
                                background: 'rgba(255, 100, 100, 0.15)',
                                border: '3px solid rgba(255, 100, 100, 0.3)',
                                zIndex: 1000,
                                touchAction: 'none',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center'
                            }}
                        >
                            {/* Joystick Knob */}
                            <div
                                style={{
                                    width: '50px',
                                    height: '50px',
                                    borderRadius: '50%',
                                    background: 'rgba(255, 100, 100, 0.5)',
                                    boxShadow: '0 0 10px rgba(255, 100, 100, 0.5)',
                                    transform: `translate(${aimStick.x * 35}px, ${aimStick.y * 35}px)`,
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

                    {/* Fire Button (Right Top) */}
                    <button
                        onTouchStart={handleShoot}
                        style={{
                            position: 'fixed',
                            right: '30px',
                            bottom: '180px',
                            width: '80px',
                            height: '80px',
                            borderRadius: '50%',
                            background: 'linear-gradient(135deg, #ff6b6b 0%, #ff4757 100%)',
                            border: '4px solid rgba(255, 255, 255, 0.3)',
                            boxShadow: '0 4px 15px rgba(255, 71, 87, 0.5)',
                            zIndex: 1000,
                            fontSize: '30px',
                            cursor: 'pointer',
                            touchAction: 'manipulation',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center'
                        }}
                    >
                        🔥
                    </button>
                </>
            )}
        </>
    );
}
