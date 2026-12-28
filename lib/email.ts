// Berichten van het contactformulier versturen via Resend. De sleutel blijft op de server.
import 'server-only';

export const CONTACT_EMAIL = 'contact@xkmedia.be';

const TIMEOUT_MS = 8000;

export const canSendEmail = () => Boolean(process.env.RESEND_API_KEY && process.env.CONTACT_FROM);

// Regeleinden en stuurtekens horen niet in een onderwerp of ander kopveld
export const singleLine = (value: string) =>
    value.replace(/[\u0000-\u001f\u007f-\u009f\u2028\u2029]+/g, ' ').trim();

// Geeft terug of het gelukt is. In het logboek komt alleen de oorzaak, nooit het bericht of een adres.
export async function sendContactMessage(message: { name: string; email: string; text: string }) {
    const name = singleLine(message.name);
    const email = singleLine(message.email);
    try {
        const response = await fetch('https://api.resend.com/emails', {
            method: 'POST',
            headers: {
                Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
                'Content-Type': 'application/json',
                // Resend weigert aanvragen zonder User-Agent
                'User-Agent': 'contact-form/1.0',
            },
            body: JSON.stringify({
                from: process.env.CONTACT_FROM,
                to: [CONTACT_EMAIL],
                // Het adres van de bezoeker mag niet in from: dat domein is niet van ons
                reply_to: email,
                subject: `Bericht via de website van ${name}`,
                text: `${message.text}\n\n${name}\n${email}`,
            }),
            signal: AbortSignal.timeout(TIMEOUT_MS),
        });
        if (!response.ok) console.error(`Contactformulier: Resend antwoordde met status ${response.status}`);
        return response.ok;
    } catch (error) {
        console.error(`Contactformulier: Resend niet bereikt (${error instanceof Error ? error.name : 'onbekend'})`);
        return false;
    }
}
