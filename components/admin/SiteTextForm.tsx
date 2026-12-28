'use client';

import { useId, useState } from 'react';
import { TEXT_GROUPS, type SiteTexts } from '@/lib/site-texts';
import { supabase } from '@/lib/supabase-browser';

type Group = (typeof TEXT_GROUPS)[number];

const inputClass =
    'w-full bg-neutral-950 border border-neutral-800 rounded px-3 py-2 text-white focus:outline-none focus:border-neutral-600';

// Alle teksten van één groep, met één knop om ze op te slaan
export default function SiteTextForm({ group, texts }: { group: Group; texts: SiteTexts }) {
    const id = useId();
    const [values, setValues] = useState(texts);
    const [saved, setSaved] = useState(texts);
    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState('');

    const changed = group.fields.filter(({ key }) => values[key].trim() !== saved[key]);
    const incomplete = group.fields.some((field) => !('optional' in field) && !values[field.key].trim());
    const blocked = saving || changed.length === 0 || incomplete;

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (blocked) return;
        const rows = changed.map(({ key }) => ({ key, value: values[key].trim() }));
        setSaving(true);
        setMessage('');
        try {
            const { error } = await supabase.from('site_texts').upsert(rows);
            if (error) throw error;
            setSaved((current) => ({ ...current, ...Object.fromEntries(rows.map(({ key, value }) => [key, value])) }));
            setMessage('Opgeslagen.');
        } catch (error) {
            const reason = error && typeof error === 'object' && 'message' in error ? error.message : 'onbekende fout';
            setMessage(`Niet gelukt: ${reason}`);
        }
        setSaving(false);
    };

    return (
        <form
            aria-labelledby={`${id}-title`}
            onSubmit={handleSubmit}
            className="bg-neutral-900 p-6 rounded-xl border border-neutral-800 space-y-4"
        >
            <h2 id={`${id}-title`} className="text-xl font-semibold text-white">
                {group.title}
            </h2>
            {'note' in group && <p className="text-sm text-neutral-400">{group.note}</p>}
            {group.fields.map((field) => {
                const props = {
                    id: `${id}-${field.key}`,
                    maxLength: field.maxLength,
                    required: !('optional' in field),
                    value: values[field.key],
                    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
                        const { value } = e.target;
                        setValues((current) => ({ ...current, [field.key]: value }));
                        setMessage('');
                    },
                    className: inputClass,
                };
                return (
                    <div key={field.key}>
                        <label htmlFor={props.id} className="block text-sm text-neutral-400 mb-2">
                            {field.label}
                        </label>
                        {'multiline' in field ? (
                            <textarea rows={field.maxLength > 1000 ? 10 : 3} {...props} />
                        ) : (
                            <input type="text" {...props} />
                        )}
                    </div>
                );
            })}
            {/* aria-disabled in plaats van disabled: zo blijft de toetsenbordfocus na het opslaan staan */}
            <button
                type="submit"
                aria-disabled={blocked}
                className="bg-white text-neutral-950 font-semibold px-4 py-2 rounded hover:bg-neutral-200 transition-colors aria-disabled:opacity-50"
            >
                Opslaan
            </button>
            <p role="status" className="text-sm text-neutral-300 break-words">
                {message}
            </p>
        </form>
    );
}

// Geeft null als het laden mislukt: anders zou je per ongeluk de standaardteksten opslaan
export async function loadSiteTextRows() {
    const { data } = await supabase.from('site_texts').select('key, value');
    return data;
}
