import { findCatalogBySlug } from '@gmt/core';
import { Breadcrumbs, ProductDetailView } from '@gmt/ui';
import { useParams } from 'react-router-dom';
import { useSite } from '../context/SiteContext';
import { usePageMeta } from '../hooks/usePageMeta';
import NotFoundPage from './NotFoundPage';

export default function CatalogDetailPage() {
  const { slug = '' } = useParams<{ slug: string }>();
  const {
    content,
    publishedCatalog,
    catalogCategories,
    catalogFamilies,
    publishedServices,
    publishedProjects,
    projectCategories,
    cartItems,
    toggleCartItem,
    updateCartQuantity,
    addVariantToQuote,
    addConfiguredToQuote,
  } = useSite();

  const item = findCatalogBySlug(publishedCatalog, slug);

  usePageMeta(
    item
      ? `${item.name} (${item.sku}) | ${content.company.shortName}`
      : `Equipo no encontrado | ${content.company.shortName}`,
    item ? item.description : content.company.seoDescription
  );

  if (!item) {
    return <NotFoundPage />;
  }

  return (
    <main className="border-t border-[#1E3249] bg-[#0A1624] py-16 sm:py-24">
      <div className="mx-auto max-w-6xl px-5 sm:px-6 lg:px-8">
        <Breadcrumbs
          items={[
            { label: 'Inicio', to: '/' },
            { label: 'Catálogo', to: '/catalogo' },
            { label: item.name },
          ]}
        />

        <ProductDetailView
          item={item}
          catalog={publishedCatalog}
          catalogCategories={catalogCategories}
          catalogFamilies={catalogFamilies}
          services={publishedServices}
          projects={publishedProjects}
          projectCategories={projectCategories}
          cartItems={cartItems}
          onToggleCartItem={toggleCartItem}
          onUpdateCartQuantity={updateCartQuantity}
          onAddVariantToQuote={addVariantToQuote}
          onAddConfiguredToQuote={addConfiguredToQuote}
        />
      </div>
    </main>
  );
}
