import { redirect } from 'next/navigation';

// De openbare albums staan op de homepagina
export default function AlbumsPage() {
    redirect('/');
}
