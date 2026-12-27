'use client';

import { useState } from 'react';

interface ConfirmButtonProps {
    label: string;
    question: string;
    confirmLabel: string;
    onConfirm: () => Promise<void>;
    disabled?: boolean;
}

// Knop die eerst om bevestiging vraagt, voor acties die je niet ongedaan kunt maken
export default function ConfirmButton({ label, question, confirmLabel, onConfirm, disabled }: ConfirmButtonProps) {
    const [asking, setAsking] = useState(false);

    if (!asking) {
        return (
            <button
                type="button"
                disabled={disabled}
                onClick={() => setAsking(true)}
                className="text-xs text-red-300 hover:text-red-200 border border-red-900 hover:border-red-700 px-3 py-1.5 rounded transition-colors disabled:opacity-50"
            >
                {label}
            </button>
        );
    }

    return (
        <div role="alert" className="space-y-2 text-xs">
            <p className="text-neutral-200">{question}</p>
            <div className="flex gap-2">
                <button
                    type="button"
                    disabled={disabled}
                    onClick={async () => {
                        await onConfirm();
                        setAsking(false);
                    }}
                    className="bg-red-800 hover:bg-red-700 text-white px-3 py-1.5 rounded transition-colors disabled:opacity-50"
                >
                    {confirmLabel}
                </button>
                <button
                    type="button"
                    disabled={disabled}
                    onClick={() => setAsking(false)}
                    className="bg-neutral-800 hover:bg-neutral-700 text-neutral-200 px-3 py-1.5 rounded transition-colors disabled:opacity-50"
                >
                    Annuleren
                </button>
            </div>
        </div>
    );
}
