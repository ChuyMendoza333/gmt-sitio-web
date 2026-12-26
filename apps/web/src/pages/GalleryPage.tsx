import { Breadcrumbs } from '@gmt/ui';
import { GallerySection } from '../components/GallerySection';
import { useSite } from '../context/SiteContext';
import { usePageMeta } from '../hooks/usePageMeta';

export default function GalleryPage() {
  const { content, galleryCategory, setGalleryCategory } = useSite();

  usePageMeta(
    `Galería técnica | ${content.company.shortName}`,
    content.company.seoDescription
  );

  return (
    <main>
      <GallerySection
        items={content.gallery}
        showFilters
        selectedCategory={galleryCategory}
        onSelectCategory={setGalleryCategory}
        headingLevel="h1"
        headerSlot={
          <Breadcrumbs
            items={[
              { label: 'Inicio', to: '/' },
              { label: 'Galería' },
            ]}
          />
        }
      />
    </main>
  );
}
