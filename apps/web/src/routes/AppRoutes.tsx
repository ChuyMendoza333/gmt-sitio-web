import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router-dom';
import { PublicLayout } from '../layouts/PublicLayout';
import HomePage from '../pages/HomePage';

const ServicesPage = lazy(() => import('../pages/ServicesPage'));
const ServiceDetailPage = lazy(() => import('../pages/ServiceDetailPage'));
const ProjectsPage = lazy(() => import('../pages/ProjectsPage'));
const ProjectDetailPage = lazy(() => import('../pages/ProjectDetailPage'));
const CatalogPage = lazy(() => import('../pages/CatalogPage'));
const CatalogDetailPage = lazy(() => import('../pages/CatalogDetailPage'));
const GalleryPage = lazy(() => import('../pages/GalleryPage'));
const QuotePage = lazy(() => import('../pages/QuotePage'));
const AboutPage = lazy(() => import('../pages/AboutPage'));
const ContactPage = lazy(() => import('../pages/ContactPage'));
const NotFoundPage = lazy(() => import('../pages/NotFoundPage'));

function RouteLoadingFallback() {
  return (
    <div
      className="flex min-h-[50vh] items-center justify-center bg-[#07111C] px-5 py-20"
      role="status"
      aria-live="polite"
    >
      <p className="text-sm text-[#94A3B8]">Cargando sección...</p>
    </div>
  );
}

export function AppRoutes() {
  return (
    <Suspense fallback={<RouteLoadingFallback />}>
      <Routes>
        <Route element={<PublicLayout />}>
          <Route index element={<HomePage />} />
          <Route path="/servicios" element={<ServicesPage />} />
          <Route path="/servicios/:slug" element={<ServiceDetailPage />} />
          <Route path="/proyectos" element={<ProjectsPage />} />
          <Route path="/proyectos/:slug" element={<ProjectDetailPage />} />
          <Route path="/catalogo" element={<CatalogPage />} />
          <Route path="/catalogo/:slug" element={<CatalogDetailPage />} />
          <Route path="/galeria" element={<GalleryPage />} />
          <Route path="/cotizador" element={<QuotePage />} />
          <Route path="/nosotros" element={<AboutPage />} />
          <Route path="/contacto" element={<ContactPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </Suspense>
  );
}
