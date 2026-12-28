// Toont een tijdstip uit de database in Belgische tijd, welke tijdzone de computer ook gebruikt
const moment = new Intl.DateTimeFormat('nl-BE', {
    timeZone: 'Europe/Brussels',
    dateStyle: 'long',
    timeStyle: 'short',
});

export const formatMoment = (time: string) => moment.format(Date.parse(time));
