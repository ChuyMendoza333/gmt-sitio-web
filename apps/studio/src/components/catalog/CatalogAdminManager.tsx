import { useState } from 'react';
import {
  Archive,
  Copy,
  Download,
  Eye,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { PRODUCT_MODALITY_LABELS } from '@gmt/content';
import {
  buildCatalogMediaManifest,
  createId,
  formatMXN,
  getProductModality,
  resolveCatalogCategoryName,
  slugify,
  type CatalogCategoryNode,
  type CatalogFamilyItem,
  type CatalogItem,
  type SiteContent,
} from '@gmt/core';
import { saveJsonToLocalFile } from '@gmt/core/browser';
import { ProductEditor } from './ProductEditor';
import { ProductPreview } from './ProductPreview';

interface CatalogAdminManagerProps {
  content: SiteContent;
  presetImages: Array<{ label: string; url: string }>;
  onUpdateContent: (next: SiteContent) => boolean | void;
  onNotify: (message: string) => void;
}

export function CatalogAdminManager({
  content,
  presetImages,
  onUpdateContent,
  onNotify,
}: CatalogAdminManagerProps) {
  const [subTab, setSubTab] = useState<'productos' | 'taxonomia'>('productos');
  const [editing, setEditing] = useState<CatalogItem | null>(null);
  const [previewItem, setPreviewItem] = useState<CatalogItem | null>(null);
  const [search, setSearch] = useState('');

  const [newCatName, setNewCatName] = useState('');
  const [newCatParent, setNewCatParent] = useState<string>('');
  const [newFamName, setNewFamName] = useState('');

  const categories = content.catalogCategories ?? [];
  const families = content.catalogFamilies ?? [];

  const handleCreate = () => {
    const id = createId('cat');
    setEditing({
      id,
      slug: '',
      sku: `GMT-${String(content.catalog.length + 1).padStart(3, '0')}`,
      name: '',
      category: categories[0]?.name ?? 'Tableros de control',
      categoryId: categories[0]?.id,
      modality: 'standard',
      publicationStatus: 'draft',
      commercialStatus: 'available',
      displayOrder: content.catalog.length + 1,
      description: '',
      specs: [],
      leadTimeWeeks: 4,
      basePriceMXN: null,
      currency: 'MXN',
      taxInclusion: 'excluded',
      unit: 'pieza',
      imageUrl: presetImages[0]?.url ?? '',
      available: true,
    });
  };

  const handleSave = (item: CatalogItem) => {
    const exists = content.catalog.some((c) => c.id === item.id);
    const saved = onUpdateContent({
      ...content,
      catalog: exists
        ? content.catalog.map((c) => (c.id === item.id ? item : c))
        : [item, ...content.catalog],
    });
    if (saved === false) return;
    setEditing(null);
    onNotify(exists ? 'Producto actualizado.' : 'Producto agregado al catálogo.');
  };

  const handleDuplicate = (item: CatalogItem) => {
    const newId = createId('cat');
    const copy: CatalogItem = {
      ...item,
      id: newId,
      sku: `${item.sku}-COP`,
      name: `${item.name} (copia)`,
      slug: `${item.slug}-copia-${newId.slice(-4)}`,
      publicationStatus: 'draft',
      displayOrder: content.catalog.length + 1,
    };
    const saved = onUpdateContent({ ...content, catalog: [copy, ...content.catalog] });
    if (saved === false) return;
    onNotify('Producto duplicado en borrador.');
  };

  const handleArchiveToggle = (item: CatalogItem) => {
    const nextStatus = item.publicationStatus === 'archived' ? 'published' : 'archived';
    const saved = onUpdateContent({
      ...content,
      catalog: content.catalog.map((c) =>
        c.id === item.id ? { ...c, publicationStatus: nextStatus } : c
      ),
    });
    if (saved === false) return;
    onNotify(nextStatus === 'archived' ? 'Producto archivado.' : 'Producto restaurado.');
  };

  const handleDelete = (item: CatalogItem) => {
    const saved = onUpdateContent({
      ...content,
      catalog: content.catalog.filter((c) => c.id !== item.id),
    });
    if (saved === false) return;
    onNotify('Producto eliminado del borrador local.');
  };

  const handleExportMediaManifest = async () => {
    const manifest = buildCatalogMediaManifest(content.catalog);
    const result = await saveJsonToLocalFile('catalog-media-manifest.json', manifest);
    if (result === 'saved' || result === 'downloaded') {
      onNotify('Manifiesto de medios del catálogo exportado.');
    }
  };

  const addCategory = () => {
    const name = newCatName.trim();
    if (!name) return;
    const node: CatalogCategoryNode = {
      id: createId('cat-prod'),
      name,
      slug: slugify(name),
      parentId: newCatParent || null,
      order: categories.length + 1,
    };
    onUpdateContent({ ...content, catalogCategories: [...categories, node] });
    setNewCatName('');
    setNewCatParent('');
    onNotify('Categoría agregada.');
  };

  const addFamily = () => {
    const name = newFamName.trim();
    if (!name) return;
    const fam: CatalogFamilyItem = {
      id: createId('fam-prod'),
      name,
      slug: slugify(name),
      order: families.length + 1,
    };
    onUpdateContent({ ...content, catalogFamilies: [...families, fam] });
    setNewFamName('');
    onNotify('Familia agregada.');
  };

  if (editing) {
    return (
      <>
        <ProductEditor
          initialItem={editing}
          content={content}
          presetImages={presetImages}
          onSave={handleSave}
          onCancel={() => setEditing(null)}
          onPreview={(item) => setPreviewItem(item)}
        />
        {previewItem && (
          <ProductPreview
            item={previewItem}
            content={content}
            onClose={() => setPreviewItem(null)}
          />
        )}
      </>
    );
  }

  const filtered = content.catalog.filter((c) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      c.name.toLowerCase().includes(q) ||
      c.sku.toLowerCase().includes(q) ||
      resolveCatalogCategoryName(c, categories).toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-1 rounded-lg border border-[#1E3249] bg-[#07111C] p-1">
          <button
            type="button"
            onClick={() => setSubTab('productos')}
            className={`cursor-pointer rounded-md px-3 py-1.5 text-xs font-medium ${
              subTab === 'productos' ? 'bg-[#0284C7] text-white' : 'text-[#94A3B8]'
            }`}
          >
            Productos ({content.catalog.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('taxonomia')}
            className={`cursor-pointer rounded-md px-3 py-1.5 text-xs font-medium ${
              subTab === 'taxonomia' ? 'bg-[#0284C7] text-white' : 'text-[#94A3B8]'
            }`}
          >
            Categorías y familias ({categories.length})
          </button>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleExportMediaManifest}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[#2A425E] px-3 py-1.5 text-xs font-medium text-[#CBD5E1] hover:border-[#38BDF8]"
          >
            <Download className="h-3.5 w-3.5" /> Manifiesto multimedia
          </button>
          {subTab === 'productos' && (
            <button
              type="button"
              onClick={handleCreate}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-[#0284C7] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0369A1]"
            >
              <Plus className="h-3.5 w-3.5" /> Nuevo producto
            </button>
          )}
        </div>
      </div>

      {subTab === 'productos' ? (
        <div className="space-y-4">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por nombre, SKU o categoría…"
            className="w-full max-w-sm rounded-md border border-[#1E3249] bg-[#07111C] px-3 py-2 text-xs text-[#F1F5F9]"
          />

          <div className="divide-y divide-[#1E3249] rounded-lg border border-[#1E3249] bg-[#07111C]">
            {filtered.map((item) => (
              <div
                key={item.id}
                className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <p className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-['IBM_Plex_Mono'] font-semibold text-[#38BDF8]">
                      {item.sku}
                    </span>
                    <span className="text-[#94A3B8]">
                      {PRODUCT_MODALITY_LABELS[getProductModality(item)]}
                    </span>
                    <span className="rounded border border-[#1E3249] px-1.5 py-0.5 text-[10px] text-[#CBD5E1]">
                      {item.publicationStatus ?? 'published'}
                    </span>
                    {(item.variants?.length ?? 0) > 0 && (
                      <span className="text-[10px] text-[#94A3B8]">
                        {item.variants!.length} variante(s)
                      </span>
                    )}
                    {item.configuration && (
                      <span className="text-[10px] text-sky-300">Configurador activo</span>
                    )}
                  </p>
                  <p className="mt-1 font-['Manrope'] text-sm font-semibold text-[#F1F5F9]">
                    {item.name}
                  </p>
                  <p className="text-xs text-[#94A3B8]">
                    {resolveCatalogCategoryName(item, categories)} ·{' '}
                    {item.basePriceMXN !== null ? formatMXN(item.basePriceMXN) : 'Solicitar cotización'}
                  </p>
                </div>

                <div className="flex shrink-0 flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => setPreviewItem(item)}
                    className="cursor-pointer rounded border border-[#1E3249] p-1.5 text-[#CBD5E1] hover:border-[#38BDF8]"
                    title="Vista previa"
                  >
                    <Eye className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditing(item)}
                    className="cursor-pointer rounded border border-[#1E3249] p-1.5 text-[#CBD5E1] hover:border-[#38BDF8]"
                    title="Editar"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDuplicate(item)}
                    className="cursor-pointer rounded border border-[#1E3249] p-1.5 text-[#CBD5E1] hover:border-[#38BDF8]"
                    title="Duplicar"
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleArchiveToggle(item)}
                    className="cursor-pointer rounded border border-[#1E3249] p-1.5 text-[#CBD5E1] hover:border-[#38BDF8]"
                    title={item.publicationStatus === 'archived' ? 'Restaurar' : 'Archivar'}
                  >
                    {item.publicationStatus === 'archived' ? (
                      <RotateCcw className="h-3.5 w-3.5" />
                    ) : (
                      <Archive className="h-3.5 w-3.5" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(item)}
                    className="cursor-pointer rounded border border-rose-500/30 p-1.5 text-rose-300 hover:bg-rose-500/10"
                    title="Eliminar"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <div className="space-y-4 rounded-lg border border-[#1E3249] bg-[#07111C] p-5">
            <h3 className="font-['Manrope'] text-sm font-semibold text-[#F8FAFC]">
              Categorías multinivel
            </h3>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                type="text"
                value={newCatName}
                onChange={(e) => setNewCatName(e.target.value)}
                placeholder="Nombre de categoría"
                className="flex-1 rounded border border-[#1E3249] bg-[#0D1B2A] px-3 py-1.5 text-xs text-[#F1F5F9]"
              />
              <select
                value={newCatParent}
                onChange={(e) => setNewCatParent(e.target.value)}
                className="rounded border border-[#1E3249] bg-[#0D1B2A] px-2.5 py-1.5 text-xs text-[#F1F5F9]"
              >
                <option value="">Nivel raíz</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    Hija de: {c.name}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={addCategory}
                className="cursor-pointer rounded bg-[#0284C7] px-3 py-1.5 text-xs font-semibold text-white"
              >
                Agregar
              </button>
            </div>
            <ul className="divide-y divide-[#1E3249] text-xs">
              {categories.map((c) => (
                <li key={c.id} className="flex items-center justify-between py-2 text-[#CBD5E1]">
                  <span>
                    {c.parentId ? '↳ ' : ''}
                    {c.name}{' '}
                    <span className="font-['IBM_Plex_Mono'] text-[10px] text-[#64748B]">
                      /{c.slug}
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateContent({
                        ...content,
                        catalogCategories: categories.filter((x) => x.id !== c.id),
                      })
                    }
                    className="cursor-pointer text-rose-300"
                  >
                    Quitar
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-4 rounded-lg border border-[#1E3249] bg-[#07111C] p-5">
            <h3 className="font-['Manrope'] text-sm font-semibold text-[#F8FAFC]">
              Familias de producto
            </h3>
            <div className="flex gap-2">
              <input
                type="text"
                value={newFamName}
                onChange={(e) => setNewFamName(e.target.value)}
                placeholder="Nueva familia"
                className="flex-1 rounded border border-[#1E3249] bg-[#0D1B2A] px-3 py-1.5 text-xs text-[#F1F5F9]"
              />
              <button
                type="button"
                onClick={addFamily}
                className="cursor-pointer rounded bg-[#0284C7] px-3 py-1.5 text-xs font-semibold text-white"
              >
                Agregar
              </button>
            </div>
            {families.length === 0 ? (
              <p className="text-xs text-[#94A3B8]">
                Aún no se han registrado familias de producto.
              </p>
            ) : (
              <ul className="divide-y divide-[#1E3249] text-xs">
                {families.map((f) => (
                  <li key={f.id} className="flex items-center justify-between py-2 text-[#CBD5E1]">
                    <span>
                      {f.name}{' '}
                      <span className="font-['IBM_Plex_Mono'] text-[10px] text-[#64748B]">
                        /{f.slug}
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateContent({
                          ...content,
                          catalogFamilies: families.filter((x) => x.id !== f.id),
                        })
                      }
                      className="cursor-pointer text-rose-300"
                    >
                      Quitar
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      {previewItem && (
        <ProductPreview
          item={previewItem}
          content={content}
          onClose={() => setPreviewItem(null)}
        />
      )}
    </div>
  );
}
