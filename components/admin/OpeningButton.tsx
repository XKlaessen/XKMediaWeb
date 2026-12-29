'use client';

interface OpeningButtonProps {
    number: number; // Nummer in de lijst, zodat elke knop een eigen naam heeft
    active: boolean;
    disabled: boolean;
    onChoose: () => void;
}

// Kiest met welke foto de homepagina opent. Er is er altijd één, dus uitzetten kan alleen door een andere te kiezen.
export default function OpeningButton({ number, active, disabled, onChoose }: OpeningButtonProps) {
    return (
        <button
            type="button"
            aria-pressed={active}
            aria-disabled={disabled} // Geen disabled: zo blijft de toetsenbordfocus staan
            aria-label={`Homepagina openen met foto ${number}`}
            onClick={() => !disabled && !active && onChoose()}
            className="text-xs bg-neutral-800 hover:bg-neutral-700 text-neutral-200 px-3 py-1.5 rounded transition-colors aria-disabled:opacity-50 aria-pressed:bg-white aria-pressed:text-neutral-950 aria-pressed:font-semibold"
        >
            {active ? '✓ Openingsfoto' : 'Als opening'}
        </button>
    );
}
