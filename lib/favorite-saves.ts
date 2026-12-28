// Favorieten waarvan het opslaan nog loopt. Zo telt de laatste klik op een hartje mee
// als de klant meteen daarna doorgeeft klaar te zijn.
const saving = new Set<Promise<void>>();

export function trackFavoriteSave(save: Promise<void>) {
    saving.add(save);
    const done = () => {
        saving.delete(save);
    };
    save.then(done, done);
}

export const favoritesSaved = () => Promise.allSettled(saving);
