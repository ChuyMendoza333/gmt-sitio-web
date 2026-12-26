import {
  IMG_CAD,
  IMG_CNC,
  IMG_CONVEYOR,
  IMG_CUSTOM_ASSEMBLY,
  IMG_HERO,
  IMG_PLC,
} from '@gmt/content';
import { CatalogAdminManager } from '../components/catalog/CatalogAdminManager';
import { useStudio } from '../context/StudioContext';

const PRESET_IMAGES = [
  { label: 'Celda robótica', url: IMG_HERO },
  { label: 'Estación de ensamble', url: IMG_CUSTOM_ASSEMBLY },
  { label: 'Maquinado CNC', url: IMG_CNC },
  { label: 'Tablero PLC', url: IMG_PLC },
  { label: 'Banda transportadora', url: IMG_CONVEYOR },
  { label: 'Estudio CAD 3D', url: IMG_CAD },
];

export function CatalogStudioPage() {
  const { content, updateContent, showNotice } = useStudio();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-['Manrope'] text-2xl font-bold tracking-tight text-[#F1F5F9]">
          Catálogo industrial, variantes y configurador
        </h1>
        <p className="mt-1 text-sm text-[#94A3B8]">
          Gestiona productos estándar, variantes por atributos, configuradores declarativos y taxonomías multinivel.
        </p>
      </div>
      <CatalogAdminManager
        content={content}
        presetImages={PRESET_IMAGES}
        onUpdateContent={updateContent}
        onNotify={showNotice}
      />
    </div>
  );
}
