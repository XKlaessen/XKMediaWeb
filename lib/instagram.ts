const NAME = /^[a-z0-9._]{1,30}$/i;

// Maakt van een gebruikersnaam, @naam of link naar een profiel altijd dezelfde veilige link.
// Al het andere, zoals een link naar een andere site, geeft null: dan toont de site niets.
export function instagramProfile(value: string) {
    const input = value.trim().replace(/^@/, '');
    const name = input.match(/^(?:https?:\/\/)?(?:www\.)?instagram\.com\/([^/?#]+)\/?(?:[?#].*)?$/i)?.[1] ?? input;
    return NAME.test(name) ? { name, url: `https://www.instagram.com/${name}/` } : null;
}
