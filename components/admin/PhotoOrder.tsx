'use client';

import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import Image from 'next/image';
import { ABOUT, PORTFOLIO } from '@/lib/portfolio';
import { supabase } from '@/lib/supabase-browser';
import { byFileNumber } from '@/lib/upload';

// Lijsten die geen album zijn: hun databasefunctie, en hoe de items heten in een foutmelding
const LISTS: Record<string, { save: string; items: string }> = {
    [PORTFOLIO]: { save: 'set_portfolio_order', items: "foto's" },
    [ABOUT]: { save: 'set_about_order', items: "foto's" },
    services: { save: 'set_service_order', items: 'diensten' },
    reviews: { save: 'set_review_order', items: 'reviews' },
};

interface PhotoOrderProps {
    albumId: string; // of een naam uit LISTS
    // Een item met text is een tekst in plaats van een foto
    // file_number: het getal uit de bestandsnaam. Is dat bij geen enkel item bekend, dan ontbreekt de sorteerknop.
    photos: {
        id: string;
        thumb: string | null;
        resized: boolean;
        text?: string;
        file_number?: number | null;
        created_at?: string;
    }[];
    disabled?: boolean;
    onSaved: () => Promise<void>;
    onOrder?: (ids: string[] | null) => void; // De nog niet opgeslagen volgorde, null als dit gesloten is
}

const primaryButton =
    'text-xs bg-white text-neutral-950 font-semibold px-3 py-1.5 rounded hover:bg-neutral-200 transition-colors disabled:opacity-50 aria-disabled:opacity-50';
const button =
    'text-xs bg-neutral-800 hover:bg-neutral-700 text-neutral-200 px-3 py-1.5 rounded transition-colors disabled:opacity-50 aria-disabled:opacity-50';

// Het nummer van een foto. Typ een ander nummer om de foto meteen naar die plaats te verhuizen.
function PlaceField({
    number,
    label,
    locked,
    onPlace,
}: {
    number: number;
    label: string;
    locked: boolean;
    onPlace: (field: HTMLInputElement, place: number) => void;
}) {
    const [draft, setDraft] = useState<string | null>(null); // null = niet aan het typen

    const commit = (field: HTMLInputElement) => {
        if (draft === null) return;
        setDraft(null);
        if (/^\d+$/.test(draft)) onPlace(field, Number(draft));
    };

    return (
        <input
            type="text"
            inputMode="numeric"
            aria-label={label}
            value={draft ?? number}
            readOnly={locked}
            onFocus={(e) => e.target.select()}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
                if (e.key === 'Enter') commit(e.currentTarget);
                if (e.key === 'Escape') setDraft(null);
            }}
            onBlur={(e) => commit(e.currentTarget)}
            className="w-12 bg-neutral-950 border border-neutral-800 rounded px-2 py-1 text-xs text-white focus:outline-none focus:border-neutral-600"
        />
    );
}

// Laat de beheerder de volgorde van de foto's kiezen. Er wordt pas iets bewaard bij opslaan.
export default function PhotoOrder({ albumId, photos, disabled = false, onSaved, onOrder }: PhotoOrderProps) {
    const [order, setOrder] = useState<string[] | null>(null); // null = gesloten
    const [saving, setSaving] = useState(false);
    const [notice, setNotice] = useState({ nr: 0, text: '', error: false });
    const [dragged, setDragged] = useState<string | null>(null);
    const [target, setTarget] = useState<string | null>(null);
    const openButton = useRef<HTMLButtonElement>(null);
    const panel = useRef<HTMLDivElement>(null);

    useEffect(() => onOrder?.(order), [order, onOrder]);

    const locked = disabled || saving;

    // De lijst met foto's kan veranderen terwijl dit open staat. Verwijderde foto's vallen weg en
    // nieuwe komen vooraan, net als overal waar nog geen volgorde is opgeslagen.
    const byId = new Map(photos.map((photo) => [photo.id, photo]));
    const chosen = new Set(order);
    const ids = [
        ...photos.filter((photo) => !chosen.has(photo.id)).map((photo) => photo.id),
        ...(order ?? []).filter((id) => byId.has(id)),
    ];

    // Het nummer zorgt dat een schermlezer ook twee keer dezelfde tekst voorleest
    const announce = (text: string, error = false) => setNotice(({ nr }) => ({ nr: nr + 1, text, error }));

    const open = () => {
        flushSync(() => {
            setOrder(ids);
            announce('');
        });
        panel.current?.focus();
    };

    const close = () => {
        flushSync(() => setOrder(null));
        // De knop die de focus had is nu weg
        if (document.activeElement === document.body) openButton.current?.focus();
    };

    const move = (id: string, to: number) => {
        const from = ids.indexOf(id);
        if (locked || from === -1 || to < 0 || to >= ids.length || to === from) return false;
        const next = ids.filter((other) => other !== id);
        next.splice(to, 0, id);
        flushSync(() => {
            setOrder(next);
            announce(`${byId.get(id)?.text === undefined ? 'Foto' : 'Tekst'} ${from + 1} staat nu op plaats ${to + 1} van ${next.length}.`);
        });
        return true;
    };

    const handleMove = (clicked: HTMLElement, id: string, to: number) => {
        if (!move(id, to)) return;
        // Verplaatsen in de pagina kan de focus wegnemen
        clicked.focus({ preventScroll: true });
        clicked.closest('li')?.scrollIntoView({ block: 'nearest' });
    };

    // Teksten houden hun plaats; alleen de foto's wisseln onderling
    const sortable = photos.some((photo) => typeof photo.file_number === 'number');
    const handleSort = () => {
        if (locked) return;
        const isPhoto = (id: string) => byId.get(id)?.text === undefined;
        const sorted = ids
            .filter(isPhoto)
            .map((id) => byId.get(id)!)
            .sort(
                (a, b) =>
                    byFileNumber(a.file_number ?? null, b.file_number ?? null) ||
                    Date.parse(b.created_at ?? '') - Date.parse(a.created_at ?? '') ||
                    0,
            );
        let next = 0;
        setOrder(ids.map((id) => (isPhoto(id) ? sorted[next++].id : id)));
        announce("De foto's staan op het nummer in hun bestandsnaam. Sla de volgorde nog op.");
    };

    const stopDragging = () => {
        setDragged(null);
        setTarget(null);
    };

    const handleSave = async () => {
        if (locked) return;
        setSaving(true);
        announce('Volgorde opslaan...');
        const list = LISTS[albumId];
        try {
            const { data, error } =
                list
                    ? await supabase.rpc(list.save, { p_ids: ids })
                    : await supabase.rpc('set_photo_order', { p_album_id: albumId, p_photo_ids: ids });
            if (error) throw error;
            if (data !== ids.length) {
                // Waarschijnlijk is er elders een foto verwijderd. Met een verse lijst lukt opnieuw opslaan wel.
                await onSaved();
                throw new Error(`niet alle ${list?.items ?? "foto's"} zijn bijgewerkt. Controleer de volgorde en sla opnieuw op`);
            }
            await onSaved();
            announce('Volgorde opgeslagen.');
            close();
        } catch (error) {
            const reason = error && typeof error === 'object' && 'message' in error ? error.message : 'onbekende fout';
            announce(`Opslaan mislukt: ${reason}.`, true);
        }
        setSaving(false);
    };

    if (!order && photos.length < 2) return null;

    return (
        <div className="space-y-4">
            {/* Blijft in beeld, zodat opslaan en meldingen ook bij veel foto's bereikbaar zijn */}
            <div className={order ? 'sticky top-0 z-10 bg-neutral-900 py-3 space-y-2' : 'space-y-2'}>
                {order ? (
                    <div
                        ref={panel}
                        role="group"
                        aria-label="Volgorde wijzigen"
                        tabIndex={-1}
                        className="flex flex-wrap gap-2 focus:outline-none"
                    >
                        {/* aria-disabled in plaats van disabled, anders raakt de focus kwijt tijdens het opslaan */}
                        <button type="button" aria-disabled={locked} onClick={handleSave} className={primaryButton}>
                            Volgorde opslaan
                        </button>
                        {sortable && (
                            <button type="button" aria-disabled={locked} onClick={handleSort} className={button}>
                                Sorteren op bestandsnaam
                            </button>
                        )}
                        <button
                            type="button"
                            aria-disabled={saving}
                            onClick={() => {
                                if (saving) return;
                                announce('');
                                close();
                            }}
                            className={button}
                        >
                            Annuleren
                        </button>
                    </div>
                ) : (
                    <button ref={openButton} type="button" disabled={disabled} onClick={open} className={button}>
                        Volgorde wijzigen
                    </button>
                )}
                <div role="status" className="text-xs">
                    {notice.text && (
                        <p key={notice.nr} className={notice.error ? 'text-red-300' : 'text-neutral-300'}>
                            {notice.text}
                        </p>
                    )}
                </div>
            </div>

            {order && (
                <ol className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
                    {ids.map((id, index) => {
                        const { thumb, resized, text } = byId.get(id)!;
                        const number = index + 1;
                        const moves = [
                            { label: 'Naar voren', to: index - 1, possible: index > 0 },
                            { label: 'Naar achteren', to: index + 1, possible: index < ids.length - 1 },
                            { label: 'Vooraan', to: 0, possible: index > 0 },
                        ];
                        return (
                            <li
                                key={id}
                                draggable={!locked}
                                onDragStart={(e) => {
                                    e.dataTransfer.effectAllowed = 'move';
                                    // Eigen type, zodat loslaten buiten de lijst niets opent
                                    e.dataTransfer.setData('application/x-photo-order', id);
                                    setDragged(id);
                                }}
                                onDragOver={(e) => {
                                    if (!dragged) return; // Bijvoorbeeld een bestand van de computer
                                    e.preventDefault();
                                    e.dataTransfer.dropEffect = 'move';
                                    if (target !== id) setTarget(id);
                                }}
                                onDrop={(e) => {
                                    if (!dragged) return;
                                    e.preventDefault();
                                    move(dragged, index);
                                    stopDragging();
                                }}
                                onDragEnd={stopDragging}
                                className={`scroll-mt-28 space-y-2 ${locked ? '' : 'cursor-grab'} ${dragged === id ? 'opacity-50' : ''}`}
                            >
                                <div
                                    className={`relative aspect-square rounded overflow-hidden bg-neutral-950 border ${
                                        target === id && dragged !== id ? 'border-white' : 'border-neutral-800'
                                    }`}
                                >
                                    {text !== undefined ? (
                                        <p className="h-full p-3 text-xs text-neutral-200 break-words overflow-hidden">
                                            {text}
                                        </p>
                                    ) : thumb ? (
                                        <Image
                                            src={thumb}
                                            unoptimized={resized}
                                            alt={`Foto ${number}`}
                                            fill
                                            sizes="(min-width: 768px) 160px, (min-width: 640px) 33vw, 50vw"
                                            draggable={false} // Anders sleep je de afbeelding in plaats van het vak
                                            className="object-cover"
                                        />
                                    ) : (
                                        <p className="p-3 text-xs text-neutral-500">Bestand niet gevonden</p>
                                    )}
                                </div>
                                <PlaceField
                                    number={number}
                                    label={`${text === undefined ? 'Foto' : 'Tekst'} ${number}: plaats`}
                                    locked={locked}
                                    onPlace={(field, place) =>
                                        handleMove(field, id, Math.min(Math.max(place, 1), ids.length) - 1)
                                    }
                                />
                                <div className="flex flex-wrap gap-1">
                                    {moves.map(({ label, to, possible }) => (
                                        <button
                                            key={label}
                                            type="button"
                                            aria-label={`${text === undefined ? 'Foto' : 'Tekst'} ${number}: ${label.toLowerCase()}`}
                                            aria-disabled={locked || !possible}
                                            onClick={(e) => handleMove(e.currentTarget, id, to)}
                                            className={button}
                                        >
                                            {label}
                                        </button>
                                    ))}
                                </div>
                            </li>
                        );
                    })}
                </ol>
            )}
        </div>
    );
}
