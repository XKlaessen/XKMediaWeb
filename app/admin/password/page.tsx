'use client';

import { useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase-browser';

const MIN_LENGTH = 12;

// proxy.ts laat alleen ingelogde gebruikers op deze pagina toe
export default function PasswordPage() {
    const [password, setPassword] = useState('');
    const [confirmation, setConfirmation] = useState('');
    const [error, setError] = useState('');
    const [saving, setSaving] = useState(false);
    const [done, setDone] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');

        if (password !== confirmation) {
            setError('De wachtwoorden zijn niet gelijk.');
            return;
        }

        setSaving(true);
        const { error } = await supabase.auth.updateUser({ password });
        setSaving(false);

        if (error) {
            setError(error.message);
        } else {
            setPassword('');
            setConfirmation('');
            setDone(true);
        }
    };

    const inputClass =
        'w-full bg-neutral-950 border border-neutral-800 rounded px-3 py-2 text-white focus:outline-none focus:border-neutral-600';

    return (
        <div className="min-h-screen bg-neutral-950 flex items-center justify-center text-white px-4">
            <form onSubmit={handleSubmit} className="bg-neutral-900 p-8 rounded-xl border border-neutral-800 w-full max-w-md">
                <h1 className="text-2xl font-bold mb-6 text-center">Wachtwoord wijzigen</h1>

                <div role="status">
                    {error && <p className="bg-red-950/50 border border-red-800 text-red-200 p-3 rounded mb-4 text-sm">{error}</p>}
                    {done && <p className="bg-neutral-950 border border-neutral-700 p-3 rounded mb-4 text-sm">Je wachtwoord is gewijzigd.</p>}
                </div>

                <div className="mb-4">
                    <label htmlFor="password" className="block text-sm text-neutral-400 mb-2">
                        Nieuw wachtwoord (minstens {MIN_LENGTH} tekens)
                    </label>
                    <input
                        id="password"
                        type="password"
                        autoComplete="new-password"
                        minLength={MIN_LENGTH}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className={inputClass}
                        required
                    />
                </div>

                <div className="mb-6">
                    <label htmlFor="confirmation" className="block text-sm text-neutral-400 mb-2">
                        Herhaal nieuw wachtwoord
                    </label>
                    <input
                        id="confirmation"
                        type="password"
                        autoComplete="new-password"
                        value={confirmation}
                        onChange={(e) => setConfirmation(e.target.value)}
                        className={inputClass}
                        required
                    />
                </div>

                <button
                    type="submit"
                    disabled={saving}
                    className="w-full bg-white text-neutral-950 font-semibold py-2 rounded hover:bg-neutral-200 transition-colors disabled:opacity-50"
                >
                    {saving ? 'Bezig...' : 'Wachtwoord opslaan'}
                </button>

                <Link href="/admin/dashboard" className="block mt-4 text-center text-sm text-neutral-400 hover:text-white transition-colors">
                    Terug naar dashboard
                </Link>
            </form>
        </div>
    );
}
