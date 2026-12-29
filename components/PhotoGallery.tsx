'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import FavoriteButton from '@/components/FavoriteButton';
import SelectionBar from '@/components/SelectionBar';
import { trackFavoriteSave } from '@/lib/favorite-saves';
import { mosaic } from '@/lib/mosaic';
import { supabaseForAlbumKey } from '@/lib/supabase';

export interface GalleryPhoto {
    id: string;
    src: string;
    thumb: string;
    resized: boolean;
    downloadHref?: string; // Alleen bij privéalbums
    ratio?: number; // Breedte gedeeld door hoogte; zonder ratio is de foto in het overzicht vierkant bijgesneden
    description?: string; // Voor zoekmachines en schermlezers; mag leeg zijn
    featured?: boolean; // Blikvanger: staat groot in de mosaic-indeling
}

export interface GalleryText {
    id: string;
    title: string; // Mag leeg zijn
    body: string;
    after: number; // Aantal foto's dat ervoor komt
}

interface PhotoGalleryProps {
    title: string;
    photos: GalleryPhoto[];
    favorites?: { albumKey: string; photoIds: string[] }; // Alleen bij privéalbums
    downloadName?: string; // Laat de bezoeker foto's selecteren om samen te downloaden; alleen bij privéalbums
    narrow?: boolean; // Voor een smalle pagina: lagere rijen, zodat er twee liggende foto's naast elkaar passen
    texts?: GalleryText[]; // Tekst tussen de foto's
    mosaic?: boolean; // Op grote schermen een indeling met blikvangers, zie lib/mosaic.ts
}

// De foto's vullen samen rijen over de volle breedte, elk in hun eigen vorm. --row is de
// hoogte waar een rij naar streeft: groter betekent minder foto's naast elkaar. gap is de tussenruimte.
// Het lege vak achteraan voorkomt dat een onvolledige laatste rij op grote schermen wordt uitgerekt.
const rowsClass =
    'flex flex-wrap items-center gap-4 md:gap-6 [--row:11rem] sm:[--row:12rem] sm:after:content-[""] sm:after:grow-[100000]';
// In de mosaic-indeling verdeelt lib/mosaic.ts vanaf lg de plaats. Op kleinere schermen gelden de rijen hierboven
// en vallen de blokken weg (contents). --gap moet gelijk zijn aan de tussenruimte.
const mosaicClass = 'lg:justify-center lg:after:hidden lg:[--gap:1.5rem]';
const blockClass = 'contents lg:flex lg:gap-(--gap) lg:basis-full';
// Een tekst neemt de plaats in van een liggende foto; op een telefoon de volle breedte
const textClass = 'basis-full sm:basis-[max(17rem,calc(1.3*var(--row)))] grow-[130] min-w-0 py-4 sm:px-4 space-y-3';

const SWIPE_DISTANCE = 50;

// Rond voor een teken zoals een hartje of pijl, recht voor een knop met tekst
const buttonClass = 'bg-neutral-900/80 border border-neutral-700 text-white hover:bg-neutral-800 transition-colors';
const controlClass = `rounded-full ${buttonClass}`;
const textButtonClass = `${buttonClass} inline-flex min-h-11 items-center gap-2 px-4 text-sm`;

// Bewaart één keuze. Geeft false als dat niet lukt.
async function saveFavorite(client: ReturnType<typeof supabaseForAlbumKey>, photoId: string, favorite: boolean) {
    if (favorite) {
        const { error } = await client.from('photo_favorites').insert({ photo_id: photoId });
        // 23505: iemand anders met dezelfde link koos deze foto al
        return !error || error.code === '23505';
    }

    const { data, error } = await client
        .from('photo_favorites')
        .delete()
        .eq('photo_id', photoId)
        .select('photo_id');
    if (error) return false;
    if (data.length > 0) return true;

    // Niets verwijderd geeft geen fout. Dat is goed als iemand anders de favoriet al weghaalde,
    // maar niet als de klantenlink intussen niet meer werkt.
    const { data: photo } = await client
        .from('photos')
        .select('id, albums!inner(id)')
        .eq('id', photoId)
        .eq('albums.is_public', false)
        .maybeSingle();
    return photo !== null;
}

export default function PhotoGallery({ title, photos: allPhotos, favorites, downloadName, narrow = false, texts = [], mosaic: useMosaic = false }: PhotoGalleryProps) {
    const [favoriteIds, setFavoriteIds] = useState(() => new Set(favorites?.photoIds));
    // De foto's die favoriet waren toen het filter aanging; null = alles tonen. Wie een favoriet
    // weghaalt, houdt de foto in beeld, zodat er niets verspringt en je je kunt bedenken.
    const [filter, setFilter] = useState<Set<string> | null>(null);
    const [message, setMessage] = useState('');
    const [selection, setSelection] = useState<Set<string> | null>(null); // null = niet aan het selecteren
    const selectButton = useRef<HTMLButtonElement>(null);
    // Laatste keuze per foto waarvan het opslaan nog loopt
    const pending = useRef(new Map<string, boolean>());
    const [current, setCurrent] = useState<number | null>(null);
    const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
    const dialog = useRef<HTMLDialogElement>(null);
    const touchStart = useRef<{ x: number; y: number } | null>(null);
    // Het nummer hoort bij het hele album en blijft dus gelijk als het filter aanstaat
    const numbered = allPhotos.map((item, index) => ({ ...item, number: index + 1, ratio: item.ratio ?? 1 }));
    const photos = filter ? numbered.filter((item) => filter.has(item.id)) : numbered;
    const favoriteCount = allPhotos.filter((item) => favoriteIds.has(item.id)).length;
    // Alleen wat in beeld is telt mee, zodat je met het filter aan geen verborgen foto's downloadt
    const selected = photos.flatMap(({ id, number, downloadHref }) =>
        downloadHref && selection?.has(id) ? [{ href: downloadHref, number }] : [],
    );
    const isOpen = current !== null;
    const photo = isOpen ? photos[current] : null;

    // Een echte <dialog> houdt de toetsenbordfocus binnen het venster en sluit met Escape
    useEffect(() => {
        if (!isOpen) return;
        if (!dialog.current?.open) dialog.current?.showModal();
        const overflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        return () => {
            document.body.style.overflow = overflow;
        };
    }, [isOpen]);

    const markFavorite = (id: string, favorite: boolean) =>
        setFavoriteIds((ids) => {
            const next = new Set(ids);
            if (favorite) next.add(id);
            else next.delete(id);
            return next;
        });

    // Toont de keuze meteen. Per foto loopt er één verzoek tegelijk; wie snel klikt, past alleen
    // de laatste keuze aan, zodat scherm en database altijd op hetzelfde uitkomen.
    const toggleFavorite = async ({ id, number }: { id: string; number: number }) => {
        if (!favorites) return;
        const favorite = !favoriteIds.has(id);
        setMessage('');
        markFavorite(id, favorite);

        const isSaving = pending.current.has(id);
        pending.current.set(id, favorite);
        if (isSaving) return;

        const client = supabaseForAlbumKey(favorites.albumKey);
        let saved = !favorite;
        while (pending.current.get(id) !== saved) {
            const wanted = !saved;
            if (!(await saveFavorite(client, id, wanted))) {
                if (pending.current.get(id) !== saved) {
                    markFavorite(id, saved);
                    setMessage(`De favoriet voor foto ${number} is niet opgeslagen. Probeer het opnieuw.`);
                }
                break;
            }
            saved = wanted;
        }
        pending.current.delete(id);
    };

    const toggleSelected = (id: string) =>
        setSelection((ids) => {
            const next = new Set(ids);
            if (!next.delete(id)) next.add(id);
            return next;
        });

    const show = (index: number) => {
        setState('loading');
        setCurrent(index);
    };

    const step = (amount: number) => {
        if (current === null || photos.length < 2) return;
        show((current + amount + photos.length) % photos.length);
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'ArrowLeft') step(-1);
        if (e.key === 'ArrowRight') step(1);
    };

    const handleTouchStart = (e: React.TouchEvent) => {
        // Met twee vingers zoomt de bezoeker in; dat is geen veegbeweging
        touchStart.current =
            e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null;
    };

    const handleTouchEnd = (e: React.TouchEvent) => {
        const start = touchStart.current;
        touchStart.current = null;
        if (!start) return;
        const dx = e.changedTouches[0].clientX - start.x;
        const dy = e.changedTouches[0].clientY - start.y;
        if (Math.abs(dx) > SWIPE_DISTANCE && Math.abs(dx) > Math.abs(dy)) step(dx > 0 ? -1 : 1);
    };

    // wide: hoe het item vanaf lg in zijn blok past (de CSS-waarde van flex); alleen in de mosaic-indeling
    const renderText = ({ id, title: heading, body }: GalleryText, wide?: string) => (
        <div
            key={id}
            role="listitem"
            style={{ '--wide': wide } as React.CSSProperties}
            className={`${textClass} ${wide ? 'lg:[flex:var(--wide)] lg:flex lg:flex-col lg:justify-center' : ''}`}
        >
            {heading && <h2 className="text-2xl text-white">{heading}</h2>}
            <p className="text-lg text-neutral-200 leading-relaxed whitespace-pre-line">{body}</p>
        </div>
    );

    const renderPhoto = (item: (typeof photos)[number], index: number, wide?: string) => {
        const large = useMosaic && item.featured;
        const isSelected = selection?.has(item.id);
        // Maal 100, want met een totaal onder 1 vult een staande foto alleen de rij niet
        const flow =
            large && item.ratio >= 1 ? '1 1 100%' : `${item.ratio * 100} 1 calc(${item.ratio} * var(--row))`;
        return (
            <div
                key={item.id}
                role="listitem"
                className={`relative [flex:var(--flow)] ${wide ? 'lg:min-w-0 lg:[flex:var(--wide)]' : ''}`}
                style={{ '--flow': flow, '--wide': wide } as React.CSSProperties}
            >
                <button
                    type="button"
                    onClick={() => (selection ? toggleSelected(item.id) : show(index))}
                    aria-pressed={selection ? isSelected : undefined}
                    // Dit label vervangt voor schermlezers de alt-tekst, dus de beschrijving hoort er ook in
                    aria-label={`${selection ? `Selecteer foto ${item.number}` : `Bekijk foto ${item.number} van ${allPhotos.length} op volledig scherm`}${item.description ? `: ${item.description}` : ''}`}
                    style={{ aspectRatio: item.ratio }}
                    className={`frame frame-hover group relative block w-full rounded-xl overflow-hidden bg-neutral-900 border border-neutral-800 shadow-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white ${selection ? 'cursor-pointer' : 'cursor-zoom-in'} ${isSelected ? 'ring-4 ring-white' : ''}`}
                >
                    <Image
                        src={large ? item.src : item.thumb}
                        unoptimized={item.resized}
                        alt={item.description ?? ''}
                        fill
                        sizes={
                            large
                                ? '(min-width: 1280px) 850px, 100vw'
                                : '(min-width: 1280px) 620px, (min-width: 640px) 50vw, 100vw'
                        }
                        className="object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    {selection && (
                        <span
                            aria-hidden="true"
                            className={`absolute left-3 top-3 z-2 flex size-8 items-center justify-center border-2 border-white text-lg font-bold ${isSelected ? 'bg-white text-neutral-950' : 'bg-black/50'}`}
                        >
                            {isSelected && '✓'}
                        </span>
                    )}
                </button>
                {/* Tijdens het selecteren geen hartje: op een smalle foto passen beide niet */}
                {favorites && !selection && (
                    <FavoriteButton
                        number={item.number}
                        active={favoriteIds.has(item.id)}
                        onToggle={() => trackFavoriteSave(toggleFavorite(item))}
                        className={`${controlClass} absolute right-3 top-3 w-11 h-11 text-xl`}
                    />
                )}
            </div>
        );
    };

    // Foto's en teksten in één lijst, in volgorde
    const textsAfter = (count: number) =>
        texts
            .filter(({ after }) => after === count)
            .map((text) => ({
                size: { text: `${text.title}\n${text.body}` },
                render: (wide?: string) => renderText(text, wide),
            }));
    const items = [
        ...textsAfter(0),
        ...photos.flatMap((item, index) => [
            {
                size: { ratio: item.ratio, featured: item.featured },
                render: (wide?: string) => renderPhoto(item, index, wide),
            },
            ...textsAfter(index + 1),
        ]),
    ];

    const renderMosaic = () =>
        mosaic(items.map(({ size }) => size)).map((block) => {
            if (block.type === 'row') {
                return (
                    <div
                        key={block.start}
                        className={`${blockClass} lg:items-center lg:max-w-(--width)`}
                        style={{ '--width': `${block.width * 100}%` } as React.CSSProperties}
                    >
                        {block.ratios.map((ratio, i) => items[block.start + i].render(`${ratio * 100} 1 0%`))}
                    </div>
                );
            }
            const part = items.slice(block.start, block.start + block.count);
            const star = (block.side === 'left' ? part.shift() : part.pop())!.render('1 1 0%');
            return (
                <div key={block.start} className={blockClass}>
                    {block.side === 'left' && star}
                    <div
                        className="contents lg:flex lg:flex-none lg:flex-col lg:justify-center lg:gap-(--gap) lg:w-(--stack)"
                        style={{ '--stack': block.stack } as React.CSSProperties}
                    >
                        {/* Een tekst vult wat er in de kolom overblijft */}
                        {part.map((item) => item.render('text' in item.size ? '1 0 auto' : '0 0 auto'))}
                    </div>
                    {block.side === 'right' && star}
                </div>
            );
        });

    return (
        <>
            {(favorites || downloadName) && (
                <div className="mb-6 flex flex-wrap gap-3">
                    {favorites && (
                        <button
                            type="button"
                            aria-pressed={filter !== null}
                            disabled={!filter && favoriteCount === 0}
                            onClick={() => setFilter(filter ? null : new Set(favoriteIds))}
                            className={`${textButtonClass} aria-pressed:bg-neutral-700 disabled:opacity-50`}
                        >
                            Alleen favorieten ({favoriteCount})
                        </button>
                    )}
                    {downloadName && (
                        <button
                            ref={selectButton}
                            type="button"
                            aria-pressed={selection !== null}
                            onClick={() => setSelection(selection ? null : new Set())}
                            className={`${textButtonClass} aria-pressed:bg-neutral-700`}
                        >
                            Foto&apos;s selecteren
                        </button>
                    )}
                </div>
            )}

            {/* Geen <ul>: daarin mogen de blokken van de mosaic-indeling niet staan */}
            <div
                role="list"
                className={`${rowsClass} ${narrow ? 'lg:[--row:14rem]' : 'lg:[--row:18rem]'} ${useMosaic ? mosaicClass : ''}`}
            >
                {useMosaic ? renderMosaic() : items.map((item) => item.render())}
            </div>

            {/* Vast in beeld, want de klant kan ver naar beneden zijn gescrold */}
            {favorites && (
                <div role="status" className="fixed inset-x-4 bottom-32 sm:bottom-20 z-10 flex justify-center pointer-events-none">
                    {!isOpen && message && (
                        <p className="rounded bg-neutral-900 border border-neutral-700 px-4 py-2 text-sm">{message}</p>
                    )}
                </div>
            )}

            {downloadName && selection && (
                <>
                    {/* Ruimte, zodat de balk de laatste foto's niet bedekt */}
                    <div aria-hidden="true" className="h-28" />
                    <SelectionBar
                        name={downloadName}
                        selected={selected}
                        total={photos.length}
                        onAll={() => setSelection(new Set(photos.map(({ id }) => id)))}
                        onNone={() => setSelection(new Set())}
                        onClose={() => {
                            setSelection(null);
                            selectButton.current?.focus({ preventScroll: true });
                        }}
                    />
                </>
            )}

            {photo && current !== null && (
                <dialog
                    ref={dialog}
                    aria-label={`${title}, foto ${photo.number} van ${allPhotos.length}`}
                    onClose={() => setCurrent(null)}
                    onKeyDown={handleKeyDown}
                    className="fixed inset-0 m-0 w-screen h-dvh max-w-none max-h-none bg-black text-white"
                >
                    <div className="flex flex-col h-full">
                        <div className="flex items-center justify-between gap-4 p-4">
                            <p className="shrink-0 text-sm text-neutral-300">
                                {photo.number} / {allPhotos.length}
                            </p>
                            <div className="flex flex-wrap items-center justify-end gap-2">
                                {photo.downloadHref && (
                                    <a href={photo.downloadHref} className={textButtonClass}>
                                        Download origineel
                                    </a>
                                )}
                                {favorites && (
                                    <FavoriteButton
                                        number={photo.number}
                                        active={favoriteIds.has(photo.id)}
                                        onToggle={() => trackFavoriteSave(toggleFavorite(photo))}
                                        className={textButtonClass}
                                    >
                                        Favoriet
                                    </FavoriteButton>
                                )}
                                <button
                                    type="button"
                                    onClick={() => dialog.current?.close()} // Geeft de focus terug aan de foto
                                    className={textButtonClass}
                                >
                                    Sluiten
                                </button>
                            </div>
                        </div>

                        {/* Een melding buiten het venster is niet te zien of te horen zolang het open is */}
                        {favorites && (
                            <p role="status" className="px-4 text-center text-sm text-neutral-300">
                                {message}
                            </p>
                        )}

                        <div
                            className="relative flex-1 min-h-0"
                            onTouchStart={handleTouchStart}
                            onTouchEnd={handleTouchEnd}
                        >
                            {state !== 'ready' && (
                                <p role="status" className="absolute inset-0 flex items-center justify-center px-6 text-center text-sm text-neutral-400">
                                    {state === 'loading'
                                        ? 'Foto laden...'
                                        : 'Deze foto kon niet worden geladen. Vernieuw de pagina en probeer het opnieuw.'}
                                </p>
                            )}
                            <Image
                                key={photo.id}
                                src={photo.src}
                                unoptimized={photo.resized}
                                alt={photo.description || `${title}, foto ${photo.number}`}
                                fill
                                sizes="100vw"
                                loading="eager"
                                onLoad={() => setState('ready')}
                                onError={() => setState('error')}
                                className={`object-contain ${state === 'ready' ? '' : 'opacity-0'}`}
                            />
                            {photos.length > 1 && (
                                <>
                                    <button
                                        type="button"
                                        onClick={() => step(-1)}
                                        aria-label="Vorige foto"
                                        className={`${controlClass} absolute left-3 top-1/2 -translate-y-1/2 w-11 h-11 text-xl`}
                                    >
                                        &#8249;
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => step(1)}
                                        aria-label="Volgende foto"
                                        className={`${controlClass} absolute right-3 top-1/2 -translate-y-1/2 w-11 h-11 text-xl`}
                                    >
                                        &#8250;
                                    </button>
                                </>
                            )}
                        </div>
                    </div>
                </dialog>
            )}
        </>
    );
}
