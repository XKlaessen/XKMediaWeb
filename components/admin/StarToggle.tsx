'use client';

interface StarToggleProps {
    number: number; // Nummer in de lijst, zodat elke knop een eigen naam heeft
    active: boolean;
    disabled: boolean;
    onToggle: () => void;
}

// Kiest of een portfoliofoto op de homepagina groot staat
export default function StarToggle({ number, active, disabled, onToggle }: StarToggleProps) {
    return (
        <button
            type="button"
            aria-pressed={active}
            aria-disabled={disabled} // Geen disabled: zo blijft de toetsenbordfocus staan
            aria-label={`Foto ${number} groot tonen`}
            onClick={() => !disabled && onToggle()}
            className="text-xs bg-neutral-800 hover:bg-neutral-700 text-neutral-200 px-3 py-1.5 rounded transition-colors aria-disabled:opacity-50 aria-pressed:bg-white aria-pressed:text-neutral-950 aria-pressed:font-semibold"
        >
            {active ? '★ Groot' : '☆ Groot tonen'}
        </button>
    );
}
