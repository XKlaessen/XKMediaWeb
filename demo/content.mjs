// De voorbeeldinhoud van de demo. Pas dit gerust aan en start de demo opnieuw.
import { createHash } from 'node:crypto';
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';

const DAY = 24 * 60 * 60 * 1000;
const FOLDER = join(import.meta.dirname, 'photos');
const ENOUGH = 24; // Met zoveel eigen foto's zijn er geen uitsneden nodig

// [titel, aantal foto's, nummer van de foto waarmee het album begint]
const PUBLIC_ALBUMS = [
    ['Paddenstoelen', 14, 2],
    ['Herfst in het bos', 18, 4],
    ['De stad bij nacht', 9, 5],
    ['Lentelicht', 12, 1],
    ['Hout en schors', 7, 3],
    ['Waterspiegelingen', 11, 10],
];
// [titel, aantal foto's, eerste foto, aantal favorieten, dagen tot de link verloopt]
const PRIVATE_ALBUMS = [
    ['Huwelijk Lotte en Bram', 32, 6, 6, 45],
    ['Familieshoot Peeters', 15, 11, 0, null],
    ['Bedrijfsfeest', 20, 15, 3, -5],
];
const PORTFOLIO_COUNT = 18;
const PORTFOLIO_STARS = [3, 9, 14]; // Nummers van de foto's die groot staan
// [aantal foto's dat ervoor komt, titel, tekst]
const PORTFOLIO_TEXTS = [
    [1, 'Mijn focus', 'Voorbeeldtekst. Vertel hier wat je het liefst fotografeert en waar je op let: het licht, de details of de sfeer van een plek. Twee of drie zinnen zijn genoeg.'],
    [6, 'Mijn werkwijze', 'Voorbeeldtekst. Leg hier uit hoe je te werk gaat, van het eerste idee tot de afgewerkte foto.'],
    [11, 'Samenwerken', 'Voorbeeldtekst. Vertel hier voor welke opdrachten mensen bij je terechtkunnen en wat ze mogen verwachten.'],
];

// [naam, omschrijving, tekst]
const REVIEWS = [
    ['Voorbeeldnaam A', 'Huwelijk', 'Voorbeeldreview. Hier komt een echte reactie van een klant, bijvoorbeeld over de sfeer op de dag zelf en het resultaat.'],
    ['Voorbeeldnaam B', 'Familieshoot', 'Voorbeeldreview. Een korte reactie van twee zinnen is genoeg.'],
    ['Voorbeeldnaam C', '', 'Voorbeeldreview zonder omschrijving onder de naam.'],
];
// [titel, prijs, tekst]
const SERVICES = [
    ['Portretshoot', 'vanaf € 000', 'Voorbeeldtekst. Vertel hier hoelang een shoot duurt, waar hij plaatsvindt en hoeveel foto\'s de klant krijgt.'],
    ['Huwelijk', 'prijs op aanvraag', 'Voorbeeldtekst. Leg hier uit welke momenten van de dag je vastlegt en wanneer de foto\'s klaar zijn.'],
    ['Bedrijfsfoto\'s', '', 'Voorbeeldtekst zonder prijs.'],
    ['Video als extra', '', 'Voorbeeldtekst. Een extra bij een pakket.', true],
];

// Vaste id's, zodat links na een herstart blijven werken
const uuid = (text) =>
    createHash('sha256').update(text).digest('hex').replace(/^(.{8})(.{4})(.{4})(.{4})(.{12}).*$/, '$1-$2-$3-$4-$5');

// Uitsneden als deel van de foto: links, boven, breedte, hoogte
const CROPS = [
    [0, 0, 1, 1],
    [0.05, 0, 0.5, 1],
    [0.1, 0.25, 0.85, 0.5],
    [0.45, 0.05, 0.5, 0.9],
    [0.15, 0.1, 0.7, 0.75],
];

async function loadPictures() {
    const files = readdirSync(FOLDER).filter((name) => /\.(jpe?g|png|webp|avif)$/i.test(name)).sort();
    if (files.length === 0) throw new Error('Zet eerst een paar foto\'s in de map demo/photos.');

    const crops = files.length >= ENOUGH ? CROPS.slice(0, 1) : CROPS;
    const perCrop = await Promise.all(
        crops.map((crop) =>
            Promise.all(
                files.map(async (name) => {
                    const path = join(FOLDER, name);
                    const { autoOrient } = await sharp(path).metadata();
                    const [left, top, width, height] = crop.map((part, i) =>
                        Math.round(part * (i % 2 ? autoOrient.height : autoOrient.width)),
                    );
                    return { path, area: { left, top, width, height } };
                }),
            ),
        ),
    );
    return perCrop.flat();
}

export async function createContent() {
    const pictures = await loadPictures();
    const pictureByKey = new Map();
    const tables = { albums: [], photos: [], photo_favorites: [], portfolio_photos: [], portfolio_texts: [], services: [], reviews: [], about_photos: [], site_texts: [] };
    const now = Date.now();
    const at = (time) => new Date(time).toISOString();

    const addPhoto = (folder, seed, index) => {
        const picture = pictures[index % pictures.length];
        const storage_key = `${folder}/${uuid(`${seed}-${index}`)}.jpg`;
        pictureByKey.set(storage_key, picture);
        return { storage_key, picture };
    };

    const addAlbum = ([title, count, first, favorites = 0, days = null], number, is_public) => {
        const id = uuid(title);
        tables.albums.push({
            id,
            title,
            slug: title.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
            access_key: uuid(`sleutel ${title}`),
            is_public,
            intro_text: is_public && number === 0 ? 'Voorbeeldtekst. Een korte inleiding bij dit album.' : '',
            favorites_enabled: favorites > 0,
            welcome_text: number === PUBLIC_ALBUMS.length ? 'Voorbeeldtekst. Bedankt voor de fijne dag!\nVeel plezier met de foto\'s.' : '',
            last_viewed_at: null,
            favorites_done_at: null,
            expires_at: days === null ? null : at(now + days * DAY),
            created_at: at(now - number * DAY),
        });
        for (let i = 0; i < count; i++) {
            const { storage_key, picture } = addPhoto(id, title, first - 1 + i);
            const photo = uuid(`foto ${title} ${i}`);
            tables.photos.push({
                id: photo,
                album_id: id,
                image_url: null,
                storage_key,
                width: picture.area.width,
                height: picture.area.height,
                description: '',
                file_number: i + 1,
                is_cover: false,
                position: i + 1,
                created_at: at(now - i * 1000),
            });
            if (i % 4 === 1 && i < favorites * 4) tables.photo_favorites.push({ photo_id: photo, created_at: at(now) });
        }
    };
    PUBLIC_ALBUMS.forEach((album, i) => addAlbum(album, i, true));
    PRIVATE_ALBUMS.forEach((album, i) => addAlbum(album, i + PUBLIC_ALBUMS.length, false));

    for (let i = 0; i < PORTFOLIO_COUNT; i++) {
        const { storage_key, picture } = addPhoto('portfolio', 'portfolio', i);
        tables.portfolio_photos.push({
            id: uuid(`portfolio ${i}`),
            featured: PORTFOLIO_STARS.includes(i + 1),
            storage_key,
            position: i + 1 + PORTFOLIO_TEXTS.filter(([after]) => after <= i).length,
            created_at: at(now - i * 1000),
            width: picture.area.width,
            height: picture.area.height,
            description: '',
        });
    }
    PORTFOLIO_TEXTS.forEach(([after, title, body], i) =>
        tables.portfolio_texts.push({
            id: uuid(`tekst ${title}`),
            title,
            body,
            position: after + i + 1,
            created_at: at(now),
        }),
    );
    for (let i = 0; i < 2; i++) {
        const { storage_key, picture } = addPhoto('about', 'over mij', i);
        tables.about_photos.push({
            id: uuid(`over mij ${i}`),
            storage_key,
            position: i + 1,
            created_at: at(now - i * 1000),
            width: picture.area.width,
            height: picture.area.height,
            description: '',
        });
    }
    REVIEWS.forEach(([author, detail, body], i) =>
        tables.reviews.push({ id: uuid(`review ${author}`), author, detail, body, position: i + 1, created_at: at(now) }),
    );
    SERVICES.forEach(([title, price, body, is_extra = false], i) =>
        tables.services.push({ id: uuid(`dienst ${title}`), title, price, body, is_extra, position: i + 1, created_at: at(now) }),
    );
    return { tables, pictureByKey };
}
