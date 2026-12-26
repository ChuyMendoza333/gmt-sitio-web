import type {
  ProjectCategoryItem,
  ProjectLifecycleStatus,
  ProjectMediaCategory,
  ProjectMediaType,
  ProjectTimelineStage,
  ProjectTimelineStatus,
} from '@gmt/core';

export { getProjectMediaBasePath } from '@gmt/core';

export const DEFAULT_PROJECT_CATEGORIES: ProjectCategoryItem[] = [
  { id: 'cat-prj-maquinaria', name: 'Diseño y fabricación de maquinaria', slug: 'diseno-y-fabricacion-de-maquinaria', order: 1 },
  { id: 'cat-prj-automatizacion', name: 'Automatización industrial', slug: 'automatizacion-industrial', order: 2 },
  { id: 'cat-prj-robotica', name: 'Robótica y mecatrónica', slug: 'robotica-y-mecatronica', order: 3 },
  { id: 'cat-prj-retrofit-cnc', name: 'Retrofit CNC', slug: 'retrofit-cnc', order: 4 },
  { id: 'cat-prj-tableros', name: 'Tableros eléctricos', slug: 'tableros-electricos', order: 5 },
  { id: 'cat-prj-embebidos', name: 'Sistemas embebidos', slug: 'sistemas-embebidos', order: 6 },
  { id: 'cat-prj-electronica', name: 'Electrónica industrial', slug: 'electronica-industrial', order: 7 },
  { id: 'cat-prj-software', name: 'Software industrial', slug: 'software-industrial', order: 8 },
  { id: 'cat-prj-iot', name: 'IoT y telemetría', slug: 'iot-y-telemetria', order: 9 },
  { id: 'cat-prj-mecanico', name: 'Diseño mecánico', slug: 'diseno-mecanico', order: 10 },
  { id: 'cat-prj-prototipado', name: 'Prototipado y manufactura', slug: 'prototipado-y-manufactura', order: 11 },
  { id: 'cat-prj-integracion', name: 'Integración de sistemas', slug: 'integracion-de-sistemas', order: 12 },
];

export const PROJECT_LIFECYCLE_STATUSES: ProjectLifecycleStatus[] = [
  'Conceptual',
  'En desarrollo',
  'En validación',
  'Completado',
  'En operación',
  'Pausado',
];

export const PROJECT_MEDIA_TYPE_LABELS: Record<ProjectMediaType, string> = {
  photo: 'Fotografía',
  cad_render: 'Render CAD',
  electrical_diagram: 'Diagrama eléctrico',
  architecture_diagram: 'Diagrama de arquitectura',
  software_screenshot: 'Captura de software',
  video: 'Video',
  pdf_document: 'Documentación PDF',
  technical_file: 'Archivo técnico descargable',
};

export const PROJECT_MEDIA_TYPES = Object.keys(
  PROJECT_MEDIA_TYPE_LABELS
) as ProjectMediaType[];

export const PROJECT_MEDIA_CATEGORIES: ProjectMediaCategory[] = [
  'Diseño',
  'Desarrollo',
  'Manufactura',
  'Ensamble',
  'Integración',
  'Instalación',
  'Pruebas',
  'Producto terminado',
];

export const PROJECT_TIMELINE_STAGES: ProjectTimelineStage[] = [
  'Diagnóstico',
  'Levantamiento de requerimientos',
  'Diseño conceptual',
  'Ingeniería de detalle',
  'Prototipado',
  'Fabricación',
  'Integración',
  'Pruebas',
  'Implementación',
  'Validación',
];

export const PROJECT_TIMELINE_STATUS_LABELS: Record<ProjectTimelineStatus, string> = {
  pending: 'Pendiente',
  in_progress: 'En progreso',
  completed: 'Completada',
};

export const PROJECT_SPEC_GROUP_PRESETS: string[] = [
  'Características mecánicas',
  'Características eléctricas',
  'Sistemas de control',
  'Hardware',
  'Software',
  'Firmware',
  'Protocolos de comunicación',
  'Materiales',
  'Manufactura',
  'Condiciones de operación',
];
