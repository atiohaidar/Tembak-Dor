import { useState, useRef, useCallback, useEffect } from 'react';
import { inputEventBus, INPUT_EVENTS } from '../game/inputEventBus';

interface JoystickState {
    active: boolean;
    x: number;
    y: number;
}

const DEADZONE = 0.15; // Ignore input below 15% of max radius

interface MobileControlsProps {
    cursorAim: boolean;
}

export default function MobileControls({ cursorAim }: MobileControlsProps) {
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

    const knobStyle = (stick: JoystickState) => ({
        transform: `translate(calc(var(--stick) * ${stick.x * 0.25}), calc(var(--stick) * ${stick.y * 0.25}))`
    });

    return (
        <>
            {/* Move Joystick */}
            <div
                ref={moveRef}
                className={`stick stick-move ${moveStick.active ? 'active' : ''}`}
                onTouchStart={(e) => handleJoystickMove(e, moveRef, setMoveStick)}
                onTouchMove={(e) => handleJoystickMove(e, moveRef, setMoveStick)}
                onTouchEnd={() => handleJoystickEnd(setMoveStick)}
            >
                <div className="stick-knob" style={knobStyle(moveStick)} />
                <span className="stick-label">Gerak</span>
            </div>

            {/* Aim Joystick */}
            {cursorAim && (
                <div
                    ref={aimRef}
                    className={`stick stick-aim ${aimStick.active ? 'active' : ''}`}
                    onTouchStart={(e) => handleJoystickMove(e, aimRef, setAimStick)}
                    onTouchMove={(e) => handleJoystickMove(e, aimRef, setAimStick)}
                    onTouchEnd={() => handleJoystickEnd(setAimStick)}
                >
                    <div className="stick-knob" style={knobStyle(aimStick)} />
                    <span className="stick-label">Bidik</span>
                </div>
            )}

            {/* Fire Button */}
            <button
                type="button"
                className={`fire-button ${firePressed ? 'pressed' : ''}`}
                onTouchStart={handleShoot}
            >
                Tembak
            </button>
        </>
    );
}
