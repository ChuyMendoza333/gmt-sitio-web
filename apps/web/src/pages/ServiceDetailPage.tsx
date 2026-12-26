import { findServiceBySlug } from '@gmt/core';
import { Breadcrumbs, ServiceSheetView } from '@gmt/ui';
import { ArrowLeft } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useSite } from '../context/SiteContext';
import { usePageMeta } from '../hooks/usePageMeta';
import NotFoundPage from './NotFoundPage';

export default function ServiceDetailPage() {
  const { slug = '' } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const {
    content,
    serviceCategories,
    publishedServices,
    publishedProjects,
    selectedServiceIds,
    selectedServiceItems,
    cartItems,
    addServiceToQuote,
    updateServiceResponses,
    toggleCartItem,
  } = useSite();

  const service = findServiceBySlug(publishedServices, slug);

  usePageMeta(
    service
      ? `${service.title} | ${content.company.shortName}`
      : `Servicio no encontrado | ${content.company.shortName}`,
    service ? service.summary : content.company.seoDescription
  );

  if (!service) {
    return <NotFoundPage />;
  }

  const isSelected = selectedServiceIds.includes(service.id);
  const currentResponses =
    selectedServiceItems.find((s) => s.serviceId === service.id)?.technicalResponses ?? {};
  const category = serviceCategories.find((c) => c.id === service.categoryId);

  const relatedServices = publishedServices
    .filter((s) => s.id !== service.id)
    .sort((a, b) => {
      const aSame = a.categoryId && a.categoryId === service.categoryId ? 0 : 1;
      const bSame = b.categoryId && b.categoryId === service.categoryId ? 0 : 1;
      return aSame - bSame;
    })
    .slice(0, 3);

  const handleAddAndQuote = () => {
    addServiceToQuote(service.id);
    navigate('/cotizador');
  };

  return (
    <main className="border-t border-[#1E3249] bg-[#0A1624] py-16 sm:py-24">
      <div className="mx-auto max-w-6xl px-5 sm:px-6 lg:px-8">
        <Breadcrumbs
          items={[
            { label: 'Inicio', to: '/' },
            { label: 'Servicios', to: '/servicios' },
            ...(category ? [{ label: category.name, to: '/servicios' }] : []),
            { label: service.title },
          ]}
        />

        <ServiceSheetView
          service={service}
          categories={serviceCategories}
          projects={publishedProjects}
          catalog={content.catalog}
          relatedServices={relatedServices}
          cartItems={cartItems}
          isSelected={isSelected}
          technicalResponses={currentResponses}
          onTechnicalResponsesChange={(next) => updateServiceResponses(service.id, next)}
          onAddAndQuote={handleAddAndQuote}
          onAddAndStay={() => addServiceToQuote(service.id)}
          onToggleCartItem={toggleCartItem}
        />

        <div className="mt-10">
          <Link
            to="/servicios"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#94A3B8] transition-colors hover:text-[#38BDF8]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Volver a todos los servicios
          </Link>
        </div>
      </div>
    </main>
  );
}
