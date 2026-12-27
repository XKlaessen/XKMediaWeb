'use client';

import { useState } from 'react';
import { supabase } from '@/lib/supabase-browser';

// Alleen formaten die browsers kunnen tonen (dus geen HEIC of RAW)
const EXTENSIONS: Record<string, string> = {
    'image/jpeg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp',
    'image/avif': 'avif',
};

interface PhotoUploadProps {
    albumId: string;
    onUploaded: () => Promise<void>;
}

// Zet het bestand in de privébucket en koppelt het daarna aan het album.
// Geeft een foutmelding terug, of null als het gelukt is.
async function uploadPhoto(albumId: string, file: File): Promise<string | null> {
    const extension = EXTENSIONS[file.type];
    if (!extension) return 'bestandstype niet ondersteund (gebruik JPG, PNG, WebP of AVIF)';

    // Een unieke naam voorkomt dat foto's met dezelfde bestandsnaam botsen
    const path = `${albumId}/${crypto.randomUUID()}.${extension}`;

    const { error: uploadError } = await supabase.storage
        .from('client-albums')
        .upload(path, file, { contentType: file.type });
    if (uploadError) return uploadError.message;

    const { error: rowError } = await supabase
        .from('photos')
        .insert({ album_id: albumId, image_url: path });
    return rowError ? rowError.message : null;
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

        // Een voor een, zodat grote foto's de verbinding niet overbelasten
        for (const [index, file] of files.entries()) {
            setProgress(`Uploaden ${index + 1} van ${files.length}...`);
            try {
                const error = await uploadPhoto(albumId, file);
                if (error) failed.push(`${file.name}: ${error}`);
            } catch {
                failed.push(`${file.name}: uploaden mislukt`);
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
