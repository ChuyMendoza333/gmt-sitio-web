import { ProjectsAdminManager } from '../components/projects/ProjectsAdminManager';
import { useStudio } from '../context/StudioContext';

export function ProjectsStudioPage() {
  const { content, updateContent, showNotice } = useStudio();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-['Manrope'] text-2xl font-bold tracking-tight text-[#F1F5F9]">
          Proyectos y casos de estudio
        </h1>
        <p className="mt-1 text-sm text-[#94A3B8]">
          Edita casos de estudio técnicos, grupos de especificaciones, multimedia y cronologías de ejecución.
        </p>
      </div>
      <ProjectsAdminManager
        content={content}
        onUpdateContent={updateContent}
        onNotify={showNotice}
      />
    </div>
  );
}
