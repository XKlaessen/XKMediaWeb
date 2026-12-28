'use client';

import { useState } from 'react';
import { byFileNumber, EXTENSIONS, fileNumber, uploadPhoto } from '@/lib/upload';

interface PhotoUploadProps {
    albumId: string;
    onUploaded: () => Promise<void>;
}

export default function PhotoUpload({ albumId, onUploaded }: PhotoUploadProps) {
    const [progress, setProgress] = useState('');
    const [result, setResult] = useState('');
    const [errors, setErrors] = useState<string[]>([]);

    const handleFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const input = e.target;
        const files = Array.from(input.files ?? []);
        if (files.length === 0) return;

        setResult('');
        setErrors([]);
        const failed: string[] = [];

        // De nieuwste foto staat vooraan. Begin dus met het laatste bestand, dan staat nummer 1 straks eerst.
        files.sort(
            (a, b) =>
                byFileNumber(fileNumber(b.name), fileNumber(a.name)) ||
                b.name.localeCompare(a.name, 'nl', { numeric: true }),
        );

        // Een voor een, zodat grote foto's de verbinding niet overbelasten
        for (const [index, file] of files.entries()) {
            setProgress(`Uploaden ${index + 1} van ${files.length}...`);
            try {
                await uploadPhoto(albumId, file);
            } catch (error) {
                const reason = error && typeof error === 'object' && 'message' in error ? error.message : 'onbekende fout';
                failed.push(`${file.name}: uploaden mislukt, ${reason}`);
            }
        }

        input.value = ''; // Zo kun je hetzelfde bestand opnieuw kiezen
        setProgress('');
        setResult(`${files.length - failed.length} van ${files.length} foto's toegevoegd.`);
        setErrors(failed);
        await onUploaded();
    };

    return (
        <div className="text-xs">
            <label
                className={`inline-block bg-white text-neutral-950 font-semibold px-3 py-1.5 rounded transition-colors focus-within:ring-2 focus-within:ring-neutral-400 ${
                    progress ? 'opacity-50' : 'hover:bg-neutral-200 cursor-pointer'
                }`}
            >
                {progress || "Foto's toevoegen"}
                <input
                    type="file"
                    multiple
                    accept={Object.keys(EXTENSIONS).join(',')}
                    onChange={handleFiles}
                    disabled={progress !== ''}
                    className="sr-only"
                />
            </label>
            <div role="status">
                {result && <p className="mt-2 text-neutral-300">{result}</p>}
                {errors.map((error) => (
                    <p key={error} className="mt-1 text-red-300 break-all">{error}</p>
                ))}
            </div>
        </div>
    );
}
