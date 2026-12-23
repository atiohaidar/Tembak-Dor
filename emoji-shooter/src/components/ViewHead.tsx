// Title row of a screen opened from the pause menu
export default function ViewHead({ title, onBack }: { title: string; onBack: () => void }) {
    return (
        <div className="view-head">
            <button type="button" className="btn-back" aria-label="Kembali" onClick={onBack}>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5M12 19l-7-7 7-7" /></svg>
            </button>
            <h1>{title}</h1>
        </div>
    );
}
