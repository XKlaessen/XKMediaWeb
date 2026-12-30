'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { CONTACT_DETAILS, withDetails, type ContactDetails } from '@/lib/contact-details';

const inputClass =
    'w-full bg-neutral-950 border border-neutral-500 rounded-lg px-4 py-2.5 text-white scheme-dark focus:outline-none focus:border-white focus:ring-1 focus:ring-white';

type Status = 'idle' | 'opened' | 'sending' | 'sent' | 'invalid' | 'busy' | 'failed';

const statusText: Record<Status, string> = {
    idle: '',
    opened: 'Je e-mailprogramma zou nu moeten openen. Verstuur het bericht daar. Gebeurt er niets? Mail dan naar het adres hieronder.',
    sending: 'Je bericht wordt verstuurd...',
    sent: 'Je bericht is verstuurd.',
    invalid: 'Je bericht is niet verstuurd. Controleer je naam en e-mailadres, of mail naar het adres hieronder.',
    busy: 'Je bericht is niet verstuurd, want er kwamen net te veel berichten binnen. Mail naar het adres hieronder.',
    failed: 'Je bericht is niet verstuurd. Probeer het later opnieuw of mail naar het adres hieronder.',
};

interface ContactFormProps {
    email: string;
    canSend: boolean;
    privacyLink: boolean; // Pas als de privacypagina af is
    packages: string[]; // Om uit te kiezen; zonder pakketten valt dat veld weg
    extras: string[]; // Alleen te kiezen bij een pakket
    chosenPackage?: string; // Via de knop bij een pakket
}

// Met canSend verstuurt de website het bericht zelf. Zonder die instelling opent het
// formulier het e-mailprogramma van de bezoeker, die het bericht dan zelf verstuurt.
export default function ContactForm({ email, canSend, privacyLink, packages, extras, chosenPackage = '' }: ContactFormProps) {
    const [name, setName] = useState('');
    const [sender, setSender] = useState('');
    const [message, setMessage] = useState('');
    const [details, setDetails] = useState<ContactDetails>({ service: chosenPackage, extras: '', date: '', place: '' });
    const [chosenExtras, setChosenExtras] = useState<string[]>([]);
    const [website, setWebsite] = useState('');
    const [status, setStatus] = useState<Status>('idle');
    const openedAt = useRef(0);
    const sending = status === 'sending';
    const allDetails = { ...details, extras: details.service ? chosenExtras.join(', ') : '' };

    useEffect(() => {
        openedAt.current = performance.now();
    }, []);

    const openMailProgram = () => {
        const subject = encodeURIComponent(`Bericht via de website van ${name.trim()}`);
        const body = encodeURIComponent(`${withDetails(message.trim(), allDetails)}\n\n${name.trim()}`.replace(/\r?\n/g, '\r\n'));
        window.location.href = `mailto:${email}?subject=${subject}&body=${body}`;
        setStatus('opened');
    };

    const send = async () => {
        setStatus('sending');
        const elapsed = performance.now() - openedAt.current;
        try {
            const response = await fetch('/contact/send', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name, email: sender, message, ...allDetails, website, elapsed }),
            });
            if (response.ok) setMessage('');
            if (response.ok) setStatus('sent');
            else setStatus(response.status === 422 ? 'invalid' : response.status === 429 ? 'busy' : 'failed');
        } catch {
            setStatus('failed');
        }
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (sending) return;
        if (canSend) send();
        else openMailProgram();
    };

    return (
        <form onSubmit={handleSubmit} className="bg-neutral-900 border border-neutral-800 p-6 sm:p-8 rounded-xl space-y-4">
            <div>
                <label htmlFor="name" className="block text-sm text-neutral-300 mb-2">Jouw naam</label>
                <input
                    id="name"
                    type="text"
                    autoComplete="name"
                    placeholder="Jan Jansen"
                    maxLength={canSend ? 100 : undefined}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className={inputClass}
                    required
                />
            </div>
            {canSend && (
                <div>
                    <label htmlFor="email" className="block text-sm text-neutral-300 mb-2">Jouw e-mailadres</label>
                    <input
                        id="email"
                        type="email"
                        autoComplete="email"
                        maxLength={254}
                        value={sender}
                        onChange={(e) => setSender(e.target.value)}
                        className={inputClass}
                        required
                    />
                </div>
            )}
            {packages.length > 0 && (
                <div>
                    <label htmlFor="service" className="block text-sm text-neutral-300 mb-2">Pakket (niet verplicht)</label>
                    <select
                        id="service"
                        value={details.service}
                        onChange={(e) => setDetails({ ...details, service: e.target.value })}
                        className={inputClass}
                    >
                        <option value="">Weet ik nog niet</option>
                        {packages.map((title) => (
                            <option key={title}>{title}</option>
                        ))}
                    </select>
                </div>
            )}
            {details.service && extras.length > 0 && (
                <fieldset>
                    <legend className="text-sm text-neutral-300 mb-1">Extra bij je pakket (niet verplicht)</legend>
                    {extras.map((title) => (
                        <label key={title} className="flex items-center gap-3 py-2 text-white">
                            <input
                                type="checkbox"
                                checked={chosenExtras.includes(title)}
                                onChange={(e) =>
                                    setChosenExtras(
                                        e.target.checked ? [...chosenExtras, title] : chosenExtras.filter((other) => other !== title),
                                    )
                                }
                                className="w-5 h-5 shrink-0 scheme-dark"
                            />
                            <span className="min-w-0 break-words">{title}</span>
                        </label>
                    ))}
                </fieldset>
            )}
            <div className="grid gap-4 sm:grid-cols-2">
                <div className="min-w-0">
                    <label htmlFor="date" className="block text-sm text-neutral-300 mb-2">Datum (niet verplicht)</label>
                    <input
                        id="date"
                        type="date"
                        value={details.date}
                        max="9999-12-31"
                        onChange={(e) => setDetails({ ...details, date: e.target.value })}
                        className={`${inputClass} min-h-11`}
                    />
                </div>
                <div className="min-w-0">
                    <label htmlFor="place" className="block text-sm text-neutral-300 mb-2">Plaats (niet verplicht)</label>
                    <input
                        id="place"
                        type="text"
                        maxLength={CONTACT_DETAILS.place.maxLength}
                        value={details.place}
                        onChange={(e) => setDetails({ ...details, place: e.target.value })}
                        className={inputClass}
                    />
                </div>
            </div>
            <div>
                <label htmlFor="message" className="block text-sm text-neutral-300 mb-2">Jouw bericht</label>
                <textarea
                    id="message"
                    rows={6}
                    maxLength={1500}
                    value={message}
                    readOnly={sending}
                    onChange={(e) => setMessage(e.target.value)}
                    className={inputClass}
                    required
                />
            </div>
            {/* Lokveld tegen spam: onzichtbaar voor bezoekers, dus alleen robots vullen het in */}
            {canSend && (
                <div aria-hidden="true" className="absolute -left-[9999px]">
                    <label htmlFor="website">Website</label>
                    <input
                        id="website"
                        type="text"
                        name="website"
                        tabIndex={-1}
                        autoComplete="off"
                        value={website}
                        onChange={(e) => setWebsite(e.target.value)}
                    />
                </div>
            )}
            {/* Een nieuw tabblad, zodat een half getypt bericht niet verloren gaat */}
            {privacyLink && (
                <p className="text-sm text-neutral-400">
                    <Link href="/privacy" target="_blank" className="text-white underline underline-offset-4">
                        Wat gebeurt er met je gegevens? (nieuw tabblad)
                    </Link>
                </p>
            )}
            <button
                type="submit"
                disabled={sending}
                className="btn w-full py-3 disabled:opacity-50"
            >
                {canSend ? 'Versturen' : 'Open in e-mail'}
            </button>
            <p role="status" className="text-sm text-neutral-400">
                {!canSend && status === 'idle'
                    ? 'Je bericht wordt klaargezet in je eigen e-mailprogramma.'
                    : statusText[status]}
            </p>
        </form>
    );
}
