'use client';

import { useId, useState } from 'react';
import ConfirmButton from '@/components/ConfirmButton';
import { supabase } from '@/lib/supabase-browser';

export interface PortfolioText {
    id: string;
    title: string;
    body: string;
}

export type TextValues = Pick<PortfolioText, 'title' | 'body'>;

interface PortfolioTextsProps {
    texts: PortfolioText[];
    disabled?: boolean;
    // Voert een wijziging uit, toont de melding en laadt de lijst opnieuw. Geeft terug of het gelukt is.
    run: (action: () => Promise<void>, success: string) => Promise<boolean>;
    // Wat er in de velden staat, ook als het nog niet is opgeslagen. De id is null bij een nieuwe tekst.
    onDraft?: (id: string | null, values: TextValues) => void;
}

const inputClass =
    'w-full bg-neutral-950 border border-neutral-800 rounded px-3 py-2 text-white focus:outline-none focus:border-neutral-600';

// Velden voor één tekst, zowel om een nieuwe toe te voegen als om een bestaande te wijzigen
function TextForm({
    initial,
    submitLabel,
    disabled,
    onSubmit,
    onDraft,
    children,
}: {
    initial?: TextValues;
    submitLabel: string;
    disabled?: boolean;
    onSubmit: (values: TextValues) => Promise<boolean>;
    onDraft?: (values: TextValues) => void;
    children?: React.ReactNode;
}) {
    const id = useId();
    const [title, setTitle] = useState(initial?.title ?? '');
    const [body, setBody] = useState(initial?.body ?? '');
    const unchanged = title.trim() === (initial?.title ?? '') && body.trim() === (initial?.body ?? '');

    const change = (values: TextValues) => {
        setTitle(values.title);
        setBody(values.body);
        onDraft?.(values);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        const saved = await onSubmit({ title: title.trim(), body: body.trim() });
        if (!saved) return;
        change(initial ? { title: title.trim(), body: body.trim() } : { title: '', body: '' });
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-3">
            <div>
                <label htmlFor={`${id}-title`} className="block text-sm text-neutral-400 mb-2">
                    Titel (mag leeg blijven)
                </label>
                <input
                    id={`${id}-title`}
                    type="text"
                    maxLength={100}
                    value={title}
                    onChange={(e) => change({ title: e.target.value, body })}
                    className={inputClass}
                />
            </div>
            <div>
                <label htmlFor={`${id}-body`} className="block text-sm text-neutral-400 mb-2">
                    Tekst
                </label>
                <textarea
                    id={`${id}-body`}
                    rows={4}
                    maxLength={2000}
                    value={body}
                    onChange={(e) => change({ title, body: e.target.value })}
                    className={inputClass}
                    required
                />
            </div>
            <div className="flex flex-wrap items-start gap-2">
                <button
                    type="submit"
                    disabled={disabled || unchanged || !body.trim()}
                    className="text-xs bg-white text-neutral-950 font-semibold px-3 py-1.5 rounded hover:bg-neutral-200 transition-colors disabled:opacity-50"
                >
                    {submitLabel}
                </button>
                {children}
            </div>
        </form>
    );
}

// Teksten die tussen de portfoliofoto's staan: toevoegen, wijzigen en verwijderen
export default function PortfolioTexts({ texts, disabled, run, onDraft }: PortfolioTextsProps) {
    const add = (values: TextValues) =>
        run(async () => {
            const { error } = await supabase.from('portfolio_texts').insert(values);
            if (error) throw error;
        }, 'Tekst toegevoegd. Hij staat vooraan tot je de volgorde wijzigt.');

    const update = (id: string, values: TextValues) =>
        run(async () => {
            const { data, error } = await supabase.from('portfolio_texts').update(values).eq('id', id).select('id');
            if (error) throw error;
            if (data.length === 0) throw new Error('tekst niet gevonden of geen toegang');
        }, 'Tekst opgeslagen.');

    const remove = async (id: string) => {
        await run(async () => {
            const { data, error } = await supabase.from('portfolio_texts').delete().eq('id', id).select('id');
            if (error) throw error;
            if (data.length === 0) throw new Error('tekst niet gevonden of geen toegang');
        }, 'Tekst verwijderd.');
    };

    return (
        <section className="bg-neutral-900 p-6 rounded-xl border border-neutral-800 space-y-6">
            <h2 className="text-xl font-semibold text-white">Teksten ({texts.length})</h2>

            {texts.length > 0 && (
                <ul className="space-y-4">
                    {texts.map((text) => (
                        <li key={text.id} className="p-4 bg-neutral-950 rounded border border-neutral-800">
                            <TextForm
                                initial={text}
                                submitLabel="Opslaan"
                                disabled={disabled}
                                onSubmit={(values) => update(text.id, values)}
                                onDraft={(values) => onDraft?.(text.id, values)}
                            >
                                <ConfirmButton
                                    label="Verwijderen"
                                    question="Deze tekst definitief verwijderen?"
                                    confirmLabel="Ja, verwijderen"
                                    disabled={disabled}
                                    onConfirm={() => remove(text.id)}
                                />
                            </TextForm>
                        </li>
                    ))}
                </ul>
            )}

            <div className="space-y-3">
                <h3 className="font-semibold text-white">Nieuwe tekst</h3>
                <TextForm
                    submitLabel="Tekst toevoegen"
                    disabled={disabled}
                    onSubmit={add}
                    onDraft={(values) => onDraft?.(null, values)}
                />
            </div>
        </section>
    );
}
