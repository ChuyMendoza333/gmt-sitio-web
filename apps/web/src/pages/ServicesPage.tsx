import { Breadcrumbs } from '@gmt/ui';
import { useNavigate } from 'react-router-dom';
import { ServicesSection } from '../components/ServicesSection';
import { useSite } from '../context/SiteContext';
import { usePageMeta } from '../hooks/usePageMeta';

export default function ServicesPage() {
  const navigate = useNavigate();
  const {
    content,
    serviceCategories,
    publishedServices,
    selectedServiceIds,
    serviceFilterCategory,
    setServiceFilterCategory,
    serviceFilterSubcategory,
    setServiceFilterSubcategory,
    serviceSearch,
    setServiceSearch,
    addServiceToQuote,
  } = useSite();

  usePageMeta(
    `Servicios de ingeniería | ${content.company.shortName}`,
    content.company.seoDescription
  );

  const handleQuoteService = (serviceId: string) => {
    addServiceToQuote(serviceId);
    navigate('/cotizador');
  };

  return (
    <main>
      <ServicesSection
        services={publishedServices}
        categories={serviceCategories}
        selectedServiceIds={selectedServiceIds}
        onQuoteService={handleQuoteService}
        showFilters
        selectedCategoryId={serviceFilterCategory}
        onSelectCategoryId={setServiceFilterCategory}
        selectedSubcategoryId={serviceFilterSubcategory}
        onSelectSubcategoryId={setServiceFilterSubcategory}
        searchQuery={serviceSearch}
        onSearchChange={setServiceSearch}
        headingLevel="h1"
        headerSlot={
          <Breadcrumbs
            items={[
              { label: 'Inicio', to: '/' },
              { label: 'Servicios' },
            ]}
          />
        }
      />
    </main>
  );
}
