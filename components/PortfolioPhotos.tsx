import PhotoGallery from '@/components/PhotoGallery';
import { loadPortfolio } from '@/lib/load-portfolio';

// De portfoliofoto's en teksten uit het dashboard, zonder de openingsfoto. Kan op elke pagina staan;
// zonder foto's toont dit niets, of wat er in empty staat.
export default async function PortfolioPhotos({ empty = null }: { empty?: React.ReactNode }) {
    const { photos, texts } = await loadPortfolio();
    return photos.length > 0 ? <PhotoGallery title="Portfolio" photos={photos} texts={texts} mosaic /> : empty;
}
