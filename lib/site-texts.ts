// De teksten van de site die in het dashboard te wijzigen zijn, met hun standaardtekst. Zolang een
// tekst niet is gewijzigd, geldt value. Een nieuwe tekst toevoegen: zet hem hier en gebruik de key op
// de pagina. Een key bestaat uit kleine letters en _.
interface TextField {
    key: string;
    label: string;
    value: string;
    maxLength: number; // hoogstens 5000, de grens in de database
    multiline?: boolean;
    optional?: boolean; // mag leeg zijn; dan toont de site hier niets
}

interface TextGroup {
    id: string;
    title: string;
    note?: string;
    fields: readonly TextField[];
}

export const TEXT_GROUPS = [
    {
        id: 'home',
        title: 'Titels en teksten',
        fields: [
            { key: 'home_title', label: 'Titel', value: 'Verhalen vastgelegd\nin beeld.', maxLength: 150, multiline: true },
            {
                key: 'home_intro',
                label: 'Tekst onder de titel',
                value: 'Welkom op mijn portfolio. Een selectie van mijn beste openbare werk op het gebied van landschap, urban en portretfotografie.',
                maxLength: 1000,
                multiline: true,
                optional: true,
            },
            { key: 'button_albums', label: 'Knop naar de albums', value: 'Bekijk de albums', maxLength: 40 },
            { key: 'albums_title', label: 'Titel boven de albums', value: 'Albums', maxLength: 100 },
            { key: 'all_albums', label: 'Knop naar en titel van de pagina met alle albums', value: 'Alle albums', maxLength: 40 },
            {
                key: 'picks_title',
                label: "Titel boven de willekeurige foto's",
                value: 'Meer uit mijn albums',
                maxLength: 100,
                optional: true,
            },
            {
                key: 'next_step',
                label: 'Zin boven de contactknop, onderaan de homepagina en openbare albums',
                value: 'Plan je een feest of event?',
                maxLength: 100,
                optional: true,
            },
            { key: 'home_tab', label: 'Titel in het browsertabblad en in Google', value: 'XKMedia | Fotografie', maxLength: 100 },
            {
                key: 'home_description',
                label: 'Omschrijving voor Google',
                value: 'Portfolio van XKMedia: landschap, urban en portretfotografie.',
                maxLength: 300,
                multiline: true,
            },
        ],
    },
    {
        // Geen tekst maar een keuze op de beheerpagina Homepagina, dus zonder eigen invulveld
        id: 'home_choices',
        title: 'Keuzes voor de homepagina',
        fields: [{ key: 'home_photo', label: 'Id van de openingsfoto', value: '', maxLength: 36, optional: true }],
    },
    {
        id: 'about',
        title: 'Tekst',
        fields: [
            { key: 'about_title', label: 'Titel', value: 'Over mij', maxLength: 100 },
            {
                key: 'about_text',
                label: 'Tekst (een lege regel begint een nieuwe alinea)',
                value: "Welkom bij XKMedia. Ik fotografeer landschappen, urban scènes en portretten. In mijn portfolio vind je een selectie van mijn openbare werk.\n\nHeb je een shoot laten doen? Dan bekijk je jouw foto's in een eigen privéalbum, via de persoonlijke link die je van mij krijgt.",
                maxLength: 5000,
                multiline: true,
                optional: true,
            },
            {
                key: 'about_description',
                label: 'Omschrijving voor Google',
                value: 'XKMedia fotografeert landschappen, urban scènes en portretten.',
                maxLength: 300,
                multiline: true,
            },
        ],
    },
    {
        id: 'services',
        title: 'Titel en tekst van de pagina',
        fields: [
            { key: 'services_title', label: 'Titel', value: 'Diensten', maxLength: 100 },
            { key: 'services_intro', label: 'Tekst onder de titel (mag leeg blijven). Wat na een lege regel komt, staat onder de diensten', value: '', maxLength: 1000, multiline: true, optional: true },
            { key: 'button_service', label: 'Knop bij elke dienst', value: 'Vraag dit aan', maxLength: 40 },
            {
                key: 'services_description',
                label: 'Omschrijving voor Google',
                value: 'Diensten van XKMedia: wat je kunt boeken en hoe een shoot verloopt.',
                maxLength: 300,
                multiline: true,
            },
        ],
    },
    {
        id: 'reviews',
        title: 'Titel van het onderdeel',
        fields: [{ key: 'reviews_title', label: 'Titel boven de reviews', value: 'Reviews', maxLength: 100 }],
    },
    {
        id: 'contact',
        title: 'Contact',
        fields: [
            { key: 'contact_title', label: 'Titel', value: 'Contact', maxLength: 100 },
            {
                key: 'contact_intro',
                label: 'Tekst onder de titel',
                value: 'Heb je een vraag over een shoot of wil je samenwerken? Stuur gerust een bericht!',
                maxLength: 1000,
                multiline: true,
                optional: true,
            },
            {
                key: 'contact_description',
                label: 'Omschrijving voor Google',
                value: 'Stel je vraag over een shoot of een samenwerking aan XKMedia.',
                maxLength: 300,
                multiline: true,
            },
        ],
    },
    {
        id: 'menu',
        title: 'Menu, knoppen en voettekst',
        fields: [
            { key: 'menu_portfolio', label: 'Menu: portfolio', value: 'Portfolio', maxLength: 20 },
            { key: 'menu_services', label: 'Menu: diensten', value: 'Diensten', maxLength: 20 },
            { key: 'menu_about', label: 'Menu: over mij', value: 'Over mij', maxLength: 20 },
            { key: 'menu_contact', label: 'Menu: contact', value: 'Contact', maxLength: 20 },
            { key: 'button_contact', label: 'Knop naar het contactformulier', value: 'Neem contact op', maxLength: 40 },
            { key: 'button_portfolio', label: 'Knop naar het portfolio', value: 'Bekijk het portfolio', maxLength: 40 },
            { key: 'instagram', label: 'Instagram: je gebruikersnaam of de link naar je profiel', value: '', maxLength: 200, optional: true },
            {
                key: 'footer_text',
                label: 'Voettekst, na het jaartal',
                value: 'XKMedia. Alle rechten voorbehouden.',
                maxLength: 200,
            },
        ],
    },
    {
        id: 'albums',
        title: 'Albumpagina’s',
        fields: [
            { key: 'album_public', label: 'Onder de titel van een openbaar album', value: 'Openbaar portfolio album', maxLength: 100, optional: true },
            { key: 'album_private', label: 'Onder de titel van een privéalbum', value: 'Exclusief klantenalbum', maxLength: 100, optional: true },
            {
                key: 'favorites_intro',
                label: 'Uitleg bij het kiezen van favorieten',
                value: "Met de hartjes laat je weten welke foto's je favoriet zijn. Geef onder de foto's door wanneer je klaar bent.",
                maxLength: 500,
                multiline: true,
                optional: true,
            },
        ],
    },
    {
        id: 'privacy',
        title: 'Gegevens op de privacypagina',
        note: 'Wat je hier invult, is openbaar. Pas als alles is ingevuld wat nodig is, verschijnt er een link naar de privacypagina op de site.',
        fields: [
            { key: 'privacy_datum', label: 'Datum van de laatste wijziging', value: '', maxLength: 300, optional: true },
            { key: 'privacy_naam', label: 'Naam of bedrijfsnaam', value: '', maxLength: 300, optional: true },
            { key: 'privacy_adres', label: 'Adres', value: '', maxLength: 300, optional: true },
            { key: 'privacy_ondernemingsnummer', label: 'Ondernemingsnummer (laat leeg als je er nog geen hebt)', value: '', maxLength: 300, optional: true },
            { key: 'privacy_mailbox', label: 'Aanbieder van de mailbox', value: '', maxLength: 300, optional: true },
            { key: 'privacy_regio_supabase', label: 'Regio van Supabase', value: '', maxLength: 300, optional: true },
            { key: 'privacy_regio_netlify', label: 'Regio van Netlify', value: '', maxLength: 300, optional: true },
            { key: 'privacy_regio_resend', label: 'Regio van Resend (pas nodig als de website zelf e-mail verstuurt)', value: '', maxLength: 300, optional: true },
            { key: 'privacy_doorgifte', label: 'Afspraken over doorgifte buiten de EU', value: '', maxLength: 1000, multiline: true, optional: true },
            { key: 'privacy_toestemming', label: 'Hoe je toestemming vraagt en bewaart (een hele zin)', value: '', maxLength: 1000, multiline: true, optional: true },
            { key: 'privacy_termijn_berichten', label: 'Bewaartijd van berichten', value: '', maxLength: 300, optional: true },
            { key: 'privacy_termijn_albums', label: 'Bewaartijd van privéalbums', value: '', maxLength: 300, optional: true },
            { key: 'privacy_termijn_openbaar', label: 'Bewaartijd van openbare foto’s en reviews', value: '', maxLength: 300, optional: true },
            { key: 'privacy_termijn_logboeken', label: 'Bewaartijd van technische logboeken', value: '', maxLength: 300, optional: true },
        ],
    },
] as const satisfies readonly TextGroup[];

export type TextKey = (typeof TEXT_GROUPS)[number]['fields'][number]['key'];
export type SiteTexts = Record<TextKey, string>;

const FIELDS: readonly TextField[] = TEXT_GROUPS.flatMap((group): readonly TextField[] => group.fields);

// Vult de opgeslagen teksten aan met de standaardteksten
export function withDefaults(rows: { key: string; value: string }[] | null): SiteTexts {
    const saved = new Map(rows?.map(({ key, value }) => [key, value]));
    return Object.fromEntries(FIELDS.map(({ key, value }) => [key, saved.get(key) ?? value])) as SiteTexts;
}
