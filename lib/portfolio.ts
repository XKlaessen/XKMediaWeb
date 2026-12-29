// De foto's van het portfolio en van Over mij staan los van albums, elk in een eigen tabel. In de opslag
// en in de gedeelde onderdelen (uploaden, volgorde) neemt deze naam de plaats in van een album-id.
export const PORTFOLIO = 'portfolio';
export const ABOUT = 'about';

export const SITE_PHOTOS = { [PORTFOLIO]: 'portfolio_photos', [ABOUT]: 'about_photos' } as const;
export type SitePhotoFolder = keyof typeof SITE_PHOTOS;

export const isSitePhotoFolder = (name: unknown): name is SitePhotoFolder =>
    typeof name === 'string' && Object.hasOwn(SITE_PHOTOS, name);

interface Placed {
    position: number | null; // null = nog niet geordend; die staan vooraan, nieuwste eerst
    created_at: string;
}

// De foto waarmee de homepagina opent: de gekozen foto, en anders de eerste liggende (een grote eerst).
// Verwacht de foto's in volgorde.
export function openingPhoto<T extends { id: string; width: number | null; height: number | null; featured: boolean }>(
    photos: T[],
    chosenId: string,
): T | undefined {
    const wide = photos.filter(({ width, height }) => width && height && width > height);
    return photos.find(({ id }) => id === chosenId) ?? wide.find(({ featured }) => featured) ?? wide[0];
}

// Foto's en teksten staan in aparte tabellen, maar delen één volgorde
export const inPortfolioOrder = <T extends Placed>(items: T[]): T[] =>
    [...items].sort(
        (a, b) => (a.position ?? 0) - (b.position ?? 0) || Date.parse(b.created_at) - Date.parse(a.created_at),
    );
