import { Breadcrumbs } from '@gmt/ui';
import { CatalogSection } from '../components/CatalogSection';
import { useSite } from '../context/SiteContext';
import { usePageMeta } from '../hooks/usePageMeta';

export default function CatalogPage() {
  const {
    content,
    publishedCatalog,
    catalogCategories,
    catalogFamilies,
    cartItems,
    toggleCartItem,
    catalogCategory,
    setCatalogCategory,
    catalogSearch,
    setCatalogSearch,
  } = useSite();

  usePageMeta(
    `Catálogo de equipos y módulos | ${content.company.shortName}`,
    content.company.seoDescription
  );

  return (
    <main>
      <CatalogSection
        items={publishedCatalog}
        catalogCategories={catalogCategories}
        catalogFamilies={catalogFamilies}
        cartItems={cartItems}
        onToggleCartItem={toggleCartItem}
        showControls
        selectedCategory={catalogCategory}
        onSelectCategory={setCatalogCategory}
        searchQuery={catalogSearch}
        onSearchChange={setCatalogSearch}
        headingLevel="h1"
        headerSlot={
          <Breadcrumbs
            items={[
              { label: 'Inicio', to: '/' },
              { label: 'Catálogo' },
            ]}
          />
        }
      />
    </main>
  );
}
