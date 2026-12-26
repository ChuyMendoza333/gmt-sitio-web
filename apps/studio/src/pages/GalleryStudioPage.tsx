import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Plus, Upload } from 'lucide-react';
import { IMG_HERO } from '@gmt/content';
import {
  createId,
  type GalleryCategory,
  type GalleryItem,
} from '@gmt/core';
import { readImageFileAsDataUrl } from '@gmt/core/browser';
import { ResilientImage } from '@gmt/ui';
import { useStudio } from '../context/StudioContext';

const GALLERY_CATEGORIES: GalleryCategory[] = [
  'Planta y ensamble',
  'Diseño CAD',
  'Control eléctrico',
  'Manufactura',
];

export function GalleryStudioPage() {
  const { content, updateContent, showNotice } = useStudio();
  const [editingGallery, setEditingGallery] = useState<GalleryItem | null>(null);
  const galleryImgInputRef = useRef<HTMLInputElement | null>(null);

  const handleLocalImagePick = async (
    event: ChangeEvent<HTMLInputElement>,
    onApply: (dataUrl: string) => void
  ) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    try {
      const dataUrl = await readImageFileAsDataUrl(file);
      onApply(dataUrl);
      showNotice('Imagen cargada. Para producción también puedes copiarla en apps/web/public/images/.');
    } catch (err) {
      showNotice(err instanceof Error ? err.message : 'No se pudo cargar la imagen.');
    }
  };

  const saveGalleryItem = (e: FormEvent) => {
    e.preventDefault();
    if (!editingGallery || !editingGallery.title.trim()) return;
    const exists = content.gallery.some((g) => g.id === editingGallery.id);
    const cleaned: GalleryItem = {
      ...editingGallery,
      title: editingGallery.title.trim(),
    };
    const saved = updateContent({
      ...content,
      gallery: exists
        ? content.gallery.map((g) => (g.id === cleaned.id ? cleaned : g))
        : [cleaned, ...content.gallery],
    });
    if (!saved) return;
    setEditingGallery(null);
    showNotice(exists ? 'Elemento de galería actualizado.' : 'Imagen agregada a la galería.');
  };

  const deleteGalleryItem = (id: string) => {
    const saved = updateContent({
      ...content,
      gallery: content.gallery.filter((g) => g.id !== id),
    });
    if (saved) {
      showNotice('Elemento eliminado de la galería.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-['Manrope'] text-2xl font-bold tracking-tight text-[#F1F5F9]">
            Galería técnica
          </h1>
          <p className="mt-1 text-sm text-[#94A3B8]">
            Administra el portafolio fotográfico y capturas de ingeniería mostradas en la galería pública.
          </p>
        </div>
        {!editingGallery && (
          <button
            type="button"
            onClick={() =>
              setEditingGallery({
                id: createId('gal'),
                title: '',
                category: 'Planta y ensamble',
                caption: '',
                year: String(new Date().getFullYear()),
                imageUrl: IMG_HERO,
              })
            }
            className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-md bg-[#0284C7] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0369A1]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Agregar imagen
          </button>
        )}
      </div>

      {editingGallery ? (
        <form
          onSubmit={saveGalleryItem}
          className="space-y-4 rounded-lg border border-[#1E3249] bg-[#0D1B2A] p-6"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-[#CBD5E1]">Título *</label>
              <input
                type="text"
                required
                value={editingGallery.title}
                onChange={(e) =>
                  setEditingGallery({ ...editingGallery, title: e.target.value })
                }
                className="mt-1 h-10 w-full rounded-md border border-[#26405D] bg-[#07111C] px-3 text-sm text-[#F1F5F9] placeholder:text-[#64748B]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#CBD5E1]">Categoría</label>
              <select
                value={editingGallery.category}
                onChange={(e) =>
                  setEditingGallery({
                    ...editingGallery,
                    category: e.target.value as GalleryCategory,
                  })
                }
                className="mt-1 h-10 w-full rounded-md border border-[#26405D] bg-[#07111C] px-3 text-sm text-[#F1F5F9]"
              >
                {GALLERY_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#CBD5E1]">
                Pie de foto técnico
              </label>
              <input
                type="text"
                value={editingGallery.caption}
                onChange={(e) =>
                  setEditingGallery({ ...editingGallery, caption: e.target.value })
                }
                className="mt-1 h-10 w-full rounded-md border border-[#26405D] bg-[#07111C] px-3 text-sm text-[#F1F5F9] placeholder:text-[#64748B]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#CBD5E1]">Año</label>
              <input
                type="text"
                value={editingGallery.year}
                onChange={(e) =>
                  setEditingGallery({ ...editingGallery, year: e.target.value })
                }
                className="mt-1 h-10 w-full rounded-md border border-[#26405D] bg-[#07111C] px-3 text-sm text-[#F1F5F9] placeholder:text-[#64748B]"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#CBD5E1]">
                Imagen (ruta /images/foto.jpg, URL o archivo local)
              </label>
              <div className="mt-1 flex flex-col gap-2 sm:flex-row">
                <input
                  type="text"
                  value={editingGallery.imageUrl}
                  onChange={(e) =>
                    setEditingGallery({ ...editingGallery, imageUrl: e.target.value })
                  }
                  placeholder="/images/galeria-01.jpg"
                  className="h-10 flex-1 rounded-md border border-[#26405D] bg-[#07111C] px-3 text-sm text-[#F1F5F9] placeholder:text-[#64748B]"
                />
                <input
                  ref={galleryImgInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) =>
                    void handleLocalImagePick(e, (dataUrl) =>
                      setEditingGallery({ ...editingGallery, imageUrl: dataUrl })
                    )
                  }
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => galleryImgInputRef.current?.click()}
                  className="inline-flex h-10 shrink-0 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-md border border-[#26405D] bg-[#0D1B2A] px-3 text-xs font-medium text-[#F8FAFC] hover:bg-[#112236]"
                >
                  <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                  Subir foto
                </button>
              </div>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setEditingGallery(null)}
              className="min-h-[40px] cursor-pointer rounded-md border border-[#26405D] px-4 py-2 text-xs font-medium text-[#CBD5E1] hover:bg-[#112236]"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="min-h-[40px] cursor-pointer rounded-md bg-[#0284C7] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0369A1]"
            >
              Guardar imagen
            </button>
          </div>
        </form>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {content.gallery.map((g) => (
            <div
              key={g.id}
              className="overflow-hidden rounded-lg border border-[#1E3249] bg-[#0D1B2A]"
            >
              <ResilientImage
                src={g.imageUrl}
                alt={g.title}
                fallbackTitle={g.title}
                className="aspect-[4/3] w-full object-cover"
              />
              <div className="p-4">
                <p className="text-sm font-medium text-[#F1F5F9]">{g.title}</p>
                <p className="mt-0.5 text-xs text-[#94A3B8]">
                  {g.category} · {g.year}
                </p>
                <div className="mt-3 flex gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingGallery(g)}
                    className="cursor-pointer rounded border border-[#26405D] px-2.5 py-1 text-xs font-medium text-[#F1F5F9] hover:bg-[#112236]"
                  >
                    Editar
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteGalleryItem(g.id)}
                    className="cursor-pointer rounded border border-[#1E3249] px-2.5 py-1 text-xs text-[#94A3B8] hover:border-[#7F1D1D] hover:text-[#F87171]"
                  >
                    Eliminar
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
