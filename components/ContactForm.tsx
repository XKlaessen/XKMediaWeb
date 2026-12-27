'use client';

import { useState } from 'react';

const inputClass =
    'w-full bg-neutral-950 border border-neutral-800 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-neutral-600';

// Opent het e-mailprogramma van de bezoeker met een ingevuld bericht.
// De bezoeker verstuurt het zelf, dus er is geen aparte e-maildienst nodig.
export default function ContactForm({ email }: { email: string }) {
    const [name, setName] = useState('');
    const [message, setMessage] = useState('');
    const [opened, setOpened] = useState(false);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        const subject = encodeURIComponent(`Bericht via de website van ${name.trim()}`);
        const body = encodeURIComponent(`${message.trim()}\n\n${name.trim()}`.replace(/\r?\n/g, '\r\n'));
        window.location.href = `mailto:${email}?subject=${subject}&body=${body}`;
        setOpened(true);
    };

    return (
        <form onSubmit={handleSubmit} className="bg-neutral-900 border border-neutral-800 p-8 rounded-2xl space-y-4">
            <div>
                <label htmlFor="name" className="block text-sm text-neutral-400 mb-2">Jouw naam</label>
                <input
                    id="name"
                    type="text"
                    autoComplete="name"
                    placeholder="Jan Jansen"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className={inputClass}
                    required
                />
            </div>
            <div>
                <label htmlFor="message" className="block text-sm text-neutral-400 mb-2">Jouw bericht</label>
                <textarea
                    id="message"
                    rows={6}
                    maxLength={1500}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    className={inputClass}
                    required
                />
            </div>
            <button
                type="submit"
                className="w-full py-3 bg-white text-neutral-950 font-semibold rounded-lg hover:bg-neutral-200 transition-colors"
            >
                Open in e-mail
            </button>
            <p role="status" className="text-sm text-neutral-400">
                {opened
                    ? 'Je e-mailprogramma zou nu moeten openen. Verstuur het bericht daar. Gebeurt er niets? Mail dan naar het adres hieronder.'
                    : 'Je bericht wordt klaargezet in je eigen e-mailprogramma.'}
            </p>
        </form>
    );
}
