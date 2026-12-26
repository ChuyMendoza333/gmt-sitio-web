import { ServicesAdminManager } from '../components/services/ServicesAdminManager';
import { useStudio } from '../context/StudioContext';

export function ServicesStudioPage() {
  const { content, updateContent, showNotice } = useStudio();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-['Manrope'] text-2xl font-bold tracking-tight text-[#F1F5F9]">
          Servicios y campos técnicos
        </h1>
        <p className="mt-1 text-sm text-[#94A3B8]">
          Administra categorías, fichas técnicas de servicio, relaciones y formularios de consulta dinámica.
        </p>
      </div>
      <ServicesAdminManager
        content={content}
        onUpdateContent={updateContent}
        onNotify={showNotice}
      />
    </div>
  );
}
