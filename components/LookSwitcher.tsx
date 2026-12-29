'use client';

import { useEffect, useState } from 'react';

// TIJDELIJK: vergelijkt drie stijlen op je eigen computer. Verdwijnt zodra er een gekozen is.
const LOOKS = ['Strak', 'Zoeker', 'Club'];

export default function LookSwitcher() {
    const [look, setLook] = useState(0);

    useEffect(() => {
        const frame = requestAnimationFrame(() => setLook(Number(localStorage.getItem('look') ?? 0)));
        return () => cancelAnimationFrame(frame);
    }, []);

    useEffect(() => {
        document.documentElement.dataset.look = String(look + 1);
    }, [look]);

    return (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[100] flex gap-1 rounded-full bg-black/90 border border-white/30 p-1 text-sm font-sans">
            {LOOKS.map((name, index) => (
                <button
                    key={name}
                    type="button"
                    aria-pressed={look === index}
                    onClick={() => {
                        localStorage.setItem('look', String(index));
                        setLook(index);
                    }}
                    className="rounded-full px-4 py-2 text-white aria-pressed:bg-white aria-pressed:text-black"
                >
                    {index + 1}. {name}
                </button>
            ))}
        </div>
    );
}
