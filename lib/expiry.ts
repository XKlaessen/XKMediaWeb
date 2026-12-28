// Verloopdatums van klantenlinks. Een dag is een tekst als '2027-01-31' en geldt altijd in Belgische tijd,
// welke tijdzone de computer ook gebruikt.
const HOUR = 60 * 60 * 1000;

// Zweeds noteert datums als jjjj-mm-dd
const belgianDay = new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Europe/Brussels',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
});
const longDate = new Intl.DateTimeFormat('nl-BE', { timeZone: 'UTC', dateStyle: 'long' });

const utcMidnight = (day: string) => Date.parse(`${day}T00:00:00Z`);

export const dayInBelgium = (time: number) => belgianDay.format(time);

export const addDays = (day: string, count: number) =>
    new Date(utcMidnight(day) + count * 24 * HOUR).toISOString().slice(0, 10);

export const formatDay = (day: string) => longDate.format(utcMidnight(day));

// Het moment waarop deze dag voorbij is: middernacht aan het begin van de volgende dag
export function endOfDay(day: string): string {
    const next = addDays(day, 1);
    // Belgische middernacht valt 2 uur (zomertijd) of 1 uur (wintertijd) voor die in UTC.
    // In de winter is het 2 uur ervoor nog de vorige dag.
    const summer = utcMidnight(next) - 2 * HOUR;
    return new Date(dayInBelgium(summer) === next ? summer : summer + HOUR).toISOString();
}

// De laatste dag waarop de link werkt. Het verloopmoment zelf hoort daar niet meer bij.
export const lastDay = (expiresAt: string) => dayInBelgium(Date.parse(expiresAt) - 1);
