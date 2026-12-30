// De niet-verplichte velden van het contactformulier, met de langste toegelaten waarde
export const CONTACT_DETAILS = {
    service: { label: 'Pakket', maxLength: 200 },
    extras: { label: 'Extra', maxLength: 1000 },
    date: { label: 'Datum', maxLength: 10 }, // jjjj-mm-dd, zoals een datumveld het geeft
    place: { label: 'Plaats', maxLength: 150 },
} as const;

export type ContactDetails = Record<keyof typeof CONTACT_DETAILS, string>;

const KEYS = Object.keys(CONTACT_DETAILS) as (keyof ContactDetails)[];

// Leest de velden uit een aanvraag. Een ontbrekend veld is leeg; null als er iets niet klopt.
export function readDetails(body: Record<string, unknown>): ContactDetails | null {
    const details = { service: '', extras: '', date: '', place: '' };
    for (const key of KEYS) {
        const value = body[key] ?? '';
        if (typeof value !== 'string' || value.length > CONTACT_DETAILS[key].maxLength) return null;
        details[key] = value.replace(/\s+/g, ' ').trim();
    }
    if (!details.service) details.extras = ''; // Een extra kan alleen bij een pakket
    return details.date && !/^\d{4}-\d{2}-\d{2}$/.test(details.date) ? null : details;
}

// Zet de ingevulde velden boven het bericht, elk op een eigen regel
export function withDetails(message: string, details: ContactDetails): string {
    const lines = KEYS.filter((key) => details[key]).map((key) => {
        const value = key === 'date' ? details.date.split('-').reverse().join('/') : details[key];
        return `${CONTACT_DETAILS[key].label}: ${value}`;
    });
    return lines.length > 0 ? `${lines.join('\n')}\n\n${message}` : message;
}
