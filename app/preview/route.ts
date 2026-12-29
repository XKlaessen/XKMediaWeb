import { connection } from 'next/server';
import { previewResponse, withoutQuery } from '@/lib/album-metadata';

// Vast adres voor de voorbeeldfoto van de site zelf
export async function GET(request: Request) {
    await connection(); // Kies de foto bij elk verzoek, niet tijdens het bouwen
    return withoutQuery(request) ?? previewResponse();
}
