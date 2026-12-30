'use client';

import { useEffect, useId, useState } from 'react';
import Link from 'next/link';
import PhotoOrder from '@/components/admin/PhotoOrder';
import ConfirmButton from '@/components/ConfirmButton';
import { supabase } from '@/lib/supabase-browser';

interface Field {
    name: string; // kolom in de tabel
    label: string;
    maxLength?: number; // gelijk aan de grens in de database
    required?: boolean;
    multiline?: boolean;
    checkbox?: boolean; // ja of nee in plaats van tekst
}

interface TextListManagerProps {
    table: 'services' | 'reviews';
    title: string;
    intro: string;
    singular: string; // een de-woord, bv. "dienst"
    plural: string;
    children?: React.ReactNode; // Staat onder de lijst
    fields: Field[]; // het eerste veld is de naam van het item in de volgorde
}

type Values = Record<string, string | boolean>;

interface Item {
    id: string;
    values: Values;
}

const inputClass =
    'w-full bg-neutral-950 border border-neutral-800 rounded px-3 py-2 text-white focus:outline-none focus:border-neutral-600';

async function loadItems(table: string, fields: Field[]): Promise<Item[] | null> {
    const { data } = await supabase
        .from(table)
        .select('*')
        .order('position', { ascending: true, nullsFirst: true })
        .order('created_at', { ascending: false });
    return (
        data?.map((row) => ({
            id: row.id,
            values: Object.fromEntries(fields.map(({ name }) => [name, row[name]])),
        })) ?? null
    );
}

// Velden voor één item, zowel om een nieuw toe te voegen als om een bestaand te wijzigen
function ItemForm({
    name,
    fields,
    initial,
    submitLabel,
    disabled,
    onSubmit,
    children,
}: {
    name: string;
    fields: Field[];
    initial?: Values;
    submitLabel: string;
    disabled?: boolean;
    onSubmit: (values: Values) => Promise<boolean>;
    children?: React.ReactNode;
}) {
    const id = useId();
    const empty = Object.fromEntries(fields.map((field) => [field.name, field.checkbox ? false : '']));
    const saved = initial ?? empty;
    const [values, setValues] = useState(saved);

    const trimmed: Values = Object.fromEntries(
        fields.map(({ name }) => {
            const value = values[name];
            return [name, typeof value === 'string' ? value.trim() : value];
        }),
    );
    const unchanged = fields.every((field) => trimmed[field.name] === saved[field.name]);
    const incomplete = fields.some((field) => field.required && !trimmed[field.name]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (await onSubmit(trimmed)) setValues(initial ? trimmed : empty);
    };

    return (
        <form aria-label={name} onSubmit={handleSubmit} className="space-y-3">
            {fields.map((field) => {
                if (field.checkbox) {
                    return (
                        <label key={field.name} className="flex items-center gap-3 text-sm text-neutral-300">
                            <input
                                type="checkbox"
                                checked={values[field.name] === true}
                                onChange={(e) => {
                                    const { checked } = e.target;
                                    setValues((current) => ({ ...current, [field.name]: checked }));
                                }}
                                className="w-4 h-4"
                            />
                            {field.label}
                        </label>
                    );
                }
                const props = {
                    id: `${id}-${field.name}`,
                    maxLength: field.maxLength,
                    required: field.required,
                    value: String(values[field.name]),
                    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
                        const { value } = e.target;
                        setValues((current) => ({ ...current, [field.name]: value }));
                    },
                    className: inputClass,
                };
                return (
                    <div key={field.name}>
                        <label htmlFor={props.id} className="block text-sm text-neutral-400 mb-2">
                            {field.label}
                        </label>
                        {field.multiline ? <textarea rows={4} {...props} /> : <input type="text" {...props} />}
                    </div>
                );
            })}
            <div className="flex flex-wrap items-start gap-2">
                <button
                    type="submit"
                    disabled={disabled || unchanged || incomplete}
                    className="text-xs bg-white text-neutral-950 font-semibold px-3 py-1.5 rounded hover:bg-neutral-200 transition-colors disabled:opacity-50"
                >
                    {submitLabel}
                </button>
                {children}
            </div>
        </form>
    );
}

// Beheerpagina voor een lijst teksten: toevoegen, wijzigen, verwijderen en ordenen
export default function TextListManager({ table, title, intro, singular, plural, fields, children }: TextListManagerProps) {
    const [items, setItems] = useState<Item[]>([]);
    const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>('loading');
    const [busy, setBusy] = useState(false);
    const [message, setMessage] = useState('');

    const capitalized = singular[0].toUpperCase() + singular.slice(1);
    const nameOf = (item: Item) => String(item.values[fields[0].name]);

    useEffect(() => {
        let active = true;
        loadItems(table, fields).then((result) => {
            if (!active) return;
            if (result) setItems(result);
            setStatus(result ? 'ready' : 'failed');
        });
        return () => {
            active = false;
        };
    }, [table, fields]);

    const refresh = async () => {
        const result = await loadItems(table, fields);
        if (result) setItems(result);
        else setMessage(`De ${plural} konden niet opnieuw worden geladen. Vernieuw de pagina.`);
    };

    // Voert een wijziging uit, toont de melding en laadt de lijst opnieuw. Geeft terug of het gelukt is.
    const run = async (action: () => Promise<void>, success: string) => {
        setBusy(true);
        setMessage('');
        let done = false;
        try {
            await action();
            setMessage(success);
            done = true;
        } catch (error) {
            const reason = error && typeof error === 'object' && 'message' in error ? error.message : 'onbekende fout';
            setMessage(`Niet gelukt: ${reason}`);
        }
        await refresh();
        setBusy(false);
        return done;
    };

    const add = (values: Values) =>
        run(async () => {
            const { error } = await supabase.from(table).insert(values);
            if (error) throw error;
        }, `${capitalized} toegevoegd. Hij staat vooraan tot je de volgorde wijzigt.`);

    const update = (id: string, values: Values) =>
        run(async () => {
            const { data, error } = await supabase.from(table).update(values).eq('id', id).select('id');
            if (error) throw error;
            if (data.length === 0) throw new Error(`${singular} niet gevonden of geen toegang`);
        }, `${capitalized} opgeslagen.`);

    const remove = async (id: string) => {
        await run(async () => {
            const { data, error } = await supabase.from(table).delete().eq('id', id).select('id');
            if (error) throw error;
            if (data.length === 0) throw new Error(`${singular} niet gevonden of geen toegang`);
        }, `${capitalized} verwijderd.`);
    };

    return (
        <div className="min-h-screen bg-neutral-950 text-neutral-100 p-8">
            <div className="max-w-4xl mx-auto space-y-8">
                <header className="border-b border-neutral-800 pb-6">
                    <Link href="/admin/dashboard" className="text-sm text-neutral-400 hover:text-white transition-colors">
                        &larr; Terug naar dashboard
                    </Link>
                    <h1 className="text-3xl font-bold text-white mt-4">{title}</h1>
                    <p className="text-sm text-neutral-400 mt-1">{intro}</p>
                </header>

                {/* Vast in beeld, want de pagina wordt lang */}
                <div role="status" className="fixed inset-x-4 bottom-4 z-20 flex justify-center pointer-events-none">
                    {message && (
                        <p className="p-4 rounded bg-neutral-900 border border-neutral-700 text-sm shadow-lg">{message}</p>
                    )}
                </div>

                {status === 'loading' && <p className="text-sm text-neutral-400">Laden...</p>}
                {status === 'failed' && (
                    <p className="text-sm text-neutral-400">De {plural} konden niet worden geladen. Vernieuw de pagina.</p>
                )}
                {status === 'ready' && (
                    <>
                        <section className="bg-neutral-900 p-6 rounded-xl border border-neutral-800 space-y-3">
                            <h2 className="text-xl font-semibold text-white">Nieuwe {singular}</h2>
                            <ItemForm
                                name={`Nieuwe ${singular}`}
                                fields={fields}
                                submitLabel={`${capitalized} toevoegen`}
                                disabled={busy}
                                onSubmit={add}
                            />
                        </section>

                        {items.length > 1 && (
                            <section className="bg-neutral-900 p-6 rounded-xl border border-neutral-800 space-y-6">
                                <h2 className="text-xl font-semibold text-white">Volgorde</h2>
                                <PhotoOrder
                                    albumId={table}
                                    photos={items.map((item) => ({
                                        id: item.id,
                                        thumb: null,
                                        resized: true,
                                        text: nameOf(item),
                                    }))}
                                    disabled={busy}
                                    onSaved={refresh}
                                />
                            </section>
                        )}

                        <section className="bg-neutral-900 p-6 rounded-xl border border-neutral-800 space-y-6">
                            <h2 className="text-xl font-semibold text-white">
                                {title} ({items.length})
                            </h2>
                            {items.length > 0 ? (
                                <ul className="space-y-4">
                                    {items.map((item) => (
                                        <li key={item.id} className="p-4 bg-neutral-950 rounded border border-neutral-800">
                                            <ItemForm
                                                name={nameOf(item)}
                                                fields={fields}
                                                initial={item.values}
                                                submitLabel="Opslaan"
                                                disabled={busy}
                                                onSubmit={(values) => update(item.id, values)}
                                            >
                                                <ConfirmButton
                                                    label="Verwijderen"
                                                    question={`Deze ${singular} definitief verwijderen?`}
                                                    confirmLabel="Ja, verwijderen"
                                                    disabled={busy}
                                                    onConfirm={() => remove(item.id)}
                                                />
                                            </ItemForm>
                                        </li>
                                    ))}
                                </ul>
                            ) : (
                                <p className="text-sm text-neutral-500">Nog geen {plural}.</p>
                            )}
                        </section>

                        {children}
                    </>
                )}
            </div>
        </div>
    );
}
