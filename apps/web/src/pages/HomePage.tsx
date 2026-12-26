import { useNavigate } from 'react-router-dom';
import { CatalogSection } from '../components/CatalogSection';
import { GallerySection } from '../components/GallerySection';
import { HeroSection } from '../components/HeroSection';
import { ProjectsSection } from '../components/ProjectsSection';
import { ServicesSection } from '../components/ServicesSection';
import { useSite } from '../context/SiteContext';
import { usePageMeta } from '../hooks/usePageMeta';

export default function HomePage() {
  const navigate = useNavigate();
  const {
    content,
    publishedServices,
    publishedProjects,
    publishedCatalog,
    selectedServiceIds,
    cartItems,
    addServiceToQuote,
    toggleCartItem,
  } = useSite();

  usePageMeta(content.company.seoTitle, content.company.seoDescription);

  const handleQuoteService = (serviceId: string) => {
    addServiceToQuote(serviceId);
    navigate('/cotizador');
  };

  return (
    <main>
      <HeroSection
        company={content.company}
        projectCount={publishedProjects.length}
        catalogCount={publishedCatalog.length}
        serviceCount={publishedServices.length}
        onRequestQuote={() => navigate('/cotizador')}
        onExploreProjects={() => navigate('/proyectos')}
      />

      <ServicesSection
        services={publishedServices}
        selectedServiceIds={selectedServiceIds}
        onQuoteService={handleQuoteService}
        maxItems={3}
        footerLink={{ to: '/servicios', label: 'Ver todos los servicios' }}
      />

      <ProjectsSection
        projects={publishedProjects}
        maxItems={2}
        showFilters={false}
        footerLink={{ to: '/proyectos', label: 'Ver portafolio completo' }}
      />

      <CatalogSection
        items={publishedCatalog}
        cartItems={cartItems}
        onToggleCartItem={toggleCartItem}
        maxItems={3}
        showControls={false}
        footerLink={{ to: '/catalogo', label: 'Explorar catálogo completo' }}
      />

      <GallerySection
        items={content.gallery}
        maxItems={3}
        showFilters={false}
        footerLink={{ to: '/galeria', label: 'Ver galería completa' }}
      />
    </main>
  );
}
