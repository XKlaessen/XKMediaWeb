'use client';

import { useId, useState, useSyncExternalStore } from 'react';
import { addDays, dayInBelgium, endOfDay, formatDay, lastDay } from '@/lib/expiry';

interface ExpirySettingProps {
    expiresAt: string | null; // null = verloopt niet
    disabled?: boolean;
    onSave: (expiresAt: string | null) => Promise<void>;
}

const MINUTE = 60 * 1000;
const QUICK_DAYS = [30, 60, 90];

// De klok, per minuut. Op de server is die onbekend, zodat server en browser hetzelfde tonen.
const subscribeToClock = (onChange: () => void) => {
    const timer = setInterval(onChange, MINUTE / 2);
    return () => clearInterval(timer);
};
const currentMinute = () => Math.floor(Date.now() / MINUTE);
const unknownMinute = () => null;

function describe(expiresAt: string | null, now: number) {
    if (!expiresAt) return 'De klantenlink verloopt niet.';
    const date = formatDay(lastDay(expiresAt));
    return Date.parse(expiresAt) <= now
        ? `De klantenlink is verlopen. De laatste dag was ${date}.`
        : `De klantenlink werkt tot en met ${date}.`;
}

// Stelt in tot en met welke dag de klantenlink van een privéalbum werkt
export default function ExpirySetting({ expiresAt, disabled, onSave }: ExpirySettingProps) {
    const id = useId();
    const minute = useSyncExternalStore(subscribeToClock, currentMinute, unknownMinute);
    const savedDay = expiresAt ? lastDay(expiresAt) : '';
    const [day, setDay] = useState(savedDay);
    const [error, setError] = useState('');

    // Neem een nieuwe opgeslagen datum over in het veld
    const [previous, setPrevious] = useState(expiresAt);
    if (previous !== expiresAt) {
        setPrevious(expiresAt);
        setDay(savedDay);
        setError('');
    }

    const chooseDay = (value: string) => {
        setDay(value);
        setError('');
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        // Een jaartal van meer dan vier cijfers geeft een langere tekst
        if (day.length !== 10 || day < dayInBelgium(Date.now())) {
            setError('Kies vandaag of een latere dag.');
            return;
        }
        setError('');
        onSave(endOfDay(day));
    };

    return (
        <form onSubmit={handleSubmit} noValidate className="space-y-2">
            <p className="text-sm text-neutral-300">{minute !== null && describe(expiresAt, minute * MINUTE)}</p>

            <label htmlFor={id} className="block text-sm text-neutral-400">
                Laatste dag van de klantenlink
            </label>
            <div className="flex flex-wrap gap-2">
                <input
                    id={id}
                    type="date"
                    value={day}
                    min={minute === null ? undefined : dayInBelgium(minute * MINUTE)}
                    max="9999-12-31"
                    disabled={disabled}
                    aria-invalid={error !== ''}
                    aria-describedby={`${id}-error`}
                    onChange={(e) => chooseDay(e.target.value)}
                    className="bg-neutral-950 border border-neutral-800 rounded px-3 py-2 text-white focus:outline-none focus:border-neutral-600 scheme-dark disabled:opacity-50"
                />
                <button
                    type="submit"
                    disabled={disabled || !day || day === savedDay}
                    className="bg-white text-neutral-950 font-semibold px-4 py-2 rounded hover:bg-neutral-200 transition-colors disabled:opacity-50"
                >
                    Datum opslaan
                </button>
            </div>
            <div id={`${id}-error`} role="status" className="text-sm text-amber-300">
                {error}
            </div>

            <div className="flex flex-wrap gap-2">
                {/* Vult alleen het veld in, zodat je de datum ziet voordat je opslaat */}
                {QUICK_DAYS.map((count) => (
                    <button
                        key={count}
                        type="button"
                        disabled={disabled}
                        onClick={() => chooseDay(addDays(dayInBelgium(Date.now()), count))}
                        className="text-xs bg-neutral-800 hover:bg-neutral-700 text-neutral-200 px-3 py-1.5 rounded transition-colors disabled:opacity-50"
                    >
                        {count} dagen
                    </button>
                ))}
                <button
                    type="button"
                    disabled={disabled || !expiresAt}
                    onClick={() => onSave(null)}
                    className="text-xs bg-neutral-800 hover:bg-neutral-700 text-neutral-200 px-3 py-1.5 rounded transition-colors disabled:opacity-50"
                >
                    Datum verwijderen
                </button>
            </div>
        </form>
    );
}
