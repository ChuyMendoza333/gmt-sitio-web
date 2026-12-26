import { Navigate, Route, Routes } from 'react-router-dom';
import { StudioLayout } from '../layouts/StudioLayout';
import { BackupsMigrationPage } from '../pages/BackupsMigrationPage';
import { CatalogStudioPage } from '../pages/CatalogStudioPage';
import { CompanySettingsPage } from '../pages/CompanySettingsPage';
import { DashboardPage } from '../pages/DashboardPage';
import { EditorialPublishPage } from '../pages/EditorialPublishPage';
import { GalleryStudioPage } from '../pages/GalleryStudioPage';
import { ProjectsStudioPage } from '../pages/ProjectsStudioPage';
import { QuotesStudioPage } from '../pages/QuotesStudioPage';
import { ServicesStudioPage } from '../pages/ServicesStudioPage';

export function StudioRoutes() {
  return (
    <Routes>
      <Route element={<StudioLayout />}>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/servicios" element={<ServicesStudioPage />} />
        <Route path="/proyectos" element={<ProjectsStudioPage />} />
        <Route path="/catalogo" element={<CatalogStudioPage />} />
        <Route path="/galeria" element={<GalleryStudioPage />} />
        <Route path="/cotizaciones" element={<QuotesStudioPage />} />
        <Route path="/empresa" element={<CompanySettingsPage />} />
        <Route path="/publicacion" element={<EditorialPublishPage />} />
        <Route path="/respaldos" element={<BackupsMigrationPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
