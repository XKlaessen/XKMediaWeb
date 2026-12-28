import { previewResponse } from '@/lib/album-metadata';

// Vast adres voor de voorbeeldfoto van een openbaar album
export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
    const { slug } = await params;
    return previewResponse(slug);
}
