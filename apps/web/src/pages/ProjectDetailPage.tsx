import { findProjectBySlug, resolveProjectCategoryName } from '@gmt/core';
import { Breadcrumbs, ProjectCaseStudyView } from '@gmt/ui';
import { ArrowLeft } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useSite } from '../context/SiteContext';
import { usePageMeta } from '../hooks/usePageMeta';
import NotFoundPage from './NotFoundPage';

export default function ProjectDetailPage() {
  const { slug = '' } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const {
    content,
    projectCategories,
    publishedProjects,
    publishedServices,
    cartItems,
    addServiceToQuote,
    toggleCartItem,
    setPrefillNotes,
    setSourceProjectRef,
    showNotice,
  } = useSite();

  const project = findProjectBySlug(publishedProjects, slug);

  usePageMeta(
    project
      ? `${project.title} | ${content.company.shortName}`
      : `Proyecto no encontrado | ${content.company.shortName}`,
    project ? project.summary : content.company.seoDescription
  );

  if (!project) {
    return <NotFoundPage />;
  }

  const categoryName = resolveProjectCategoryName(project, projectCategories);

  const handleRequestSimilar = () => {
    const relatedPublishedIds = (project.relatedServiceIds ?? []).filter((id) =>
      publishedServices.some((s) => s.id === id)
    );
    for (const serviceId of relatedPublishedIds) {
      addServiceToQuote(serviceId);
    }
    setSourceProjectRef({
      projectId: project.id,
      projectSlug: project.slug,
      projectTitle: project.title,
    });
    setPrefillNotes(
      `Solicitud de proyecto similar a "${project.title}" (${categoryName}). Referencia de origen: /proyectos/${project.slug}. Requiero evaluación de alcance, tiempos y especificaciones (sin precio automático de referencia).`
    );
    if (relatedPublishedIds.length > 0) {
      showNotice(
        `Se agregaron ${relatedPublishedIds.length} servicio(s) relacionado(s) al cotizador con referencia del proyecto.`
      );
    }
    navigate('/cotizador');
  };

  return (
    <main className="border-t border-[#1E3249] bg-[#07111C] py-16 sm:py-24">
      <div className="mx-auto max-w-6xl px-5 sm:px-6 lg:px-8">
        <Breadcrumbs
          items={[
            { label: 'Inicio', to: '/' },
            { label: 'Proyectos', to: '/proyectos' },
            { label: project.title },
          ]}
        />

        <ProjectCaseStudyView
          project={project}
          categories={projectCategories}
          services={publishedServices}
          catalog={content.catalog}
          allProjects={publishedProjects}
          cartItems={cartItems}
          onToggleCartItem={toggleCartItem}
          onRequestSimilar={handleRequestSimilar}
        />

        <div className="mt-12 border-t border-[#1E3249] pt-8">
          <Link
            to="/proyectos"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#94A3B8] transition-colors hover:text-[#38BDF8]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Volver al portafolio de proyectos
          </Link>
        </div>
      </div>
    </main>
  );
}
