import { useState } from "react";
import HapticManager from "../game/managers/HapticManager";
import SettingsManager from "../game/managers/SettingsManager";
import ViewHead from "./ViewHead";

export default function SettingsView({ onBack }: { onBack: () => void }) {
    const settings = SettingsManager.getInstance();
    const [values, setValues] = useState(() => settings.getAllSettings());
    const refresh = () => setValues(settings.getAllSettings());

    const sliders = [
        { label: "Volume", value: values.masterVolume, set: (v: number) => settings.setMasterVolume(v) },
        { label: "Efek suara", value: values.sfxVolume, set: (v: number) => settings.setSfxVolume(v) },
        { label: "Musik", value: values.musicVolume, set: (v: number) => settings.setMusicVolume(v) }
    ];

    const toggleHaptic = () => {
        settings.setHapticEnabled(!values.hapticEnabled);
        if (!values.hapticEnabled) {
            HapticManager.vibrate(50); // Test vibration
        }
        refresh();
    };

    return (
        <>
            <ViewHead title="Pengaturan" onBack={onBack} />
            <div className="rows">
                {sliders.map(({ label, value, set }) => (
                    <label key={label} className="slider">
                        <span>{label} <b>{value}%</b></span>
                        <input
                            type="range"
                            min="0"
                            max="100"
                            value={value}
                            onChange={(e) => { set(Number(e.target.value)); refresh(); }}
                        />
                    </label>
                ))}
                <button
                    type="button"
                    className="row row-switch"
                    role="switch"
                    aria-checked={values.hapticEnabled}
                    disabled={!HapticManager.isAvailable()}
                    onClick={toggleHaptic}
                >
                    Getar
                </button>
                <button type="button" className="row" onClick={() => { settings.resetToDefaults(); refresh(); }}>
                    Reset
                </button>
            </div>
        </>
    );
}
