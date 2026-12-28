interface FavoriteButtonProps {
    number: number; // Nummer van de foto in het hele album
    active: boolean;
    onToggle: () => void;
    className: string;
    children?: React.ReactNode;
}

// Aan/uit-knop: de naam blijft gelijk, aria-pressed vertelt of de foto favoriet is
export default function FavoriteButton({ number, active, onToggle, className, children }: FavoriteButtonProps) {
    return (
        <button
            type="button"
            onClick={onToggle}
            aria-pressed={active}
            aria-label={`Favoriet: foto ${number}`}
            className={className}
        >
            {/* \uFE0E houdt het hartje een gewoon teken in plaats van een emoji */}
            <span aria-hidden="true">{active ? '\u2665\uFE0E' : '\u2661\uFE0E'}</span>
            {children}
        </button>
    );
}
