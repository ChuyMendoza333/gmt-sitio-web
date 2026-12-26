import { useEffect, useState, type FormEvent } from 'react';
import { RotateCcw } from 'lucide-react';
import type { CompanyInfo } from '@gmt/core';
import { useStudio } from '../context/StudioContext';

export function CompanySettingsPage() {
  const { content, updateContent, resetContent, showNotice } = useStudio();
  const [companyDraft, setCompanyDraft] = useState<CompanyInfo>(content.company);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    setCompanyDraft(content.company);
  }, [content.company]);

  const saveCompany = (e: FormEvent) => {
    e.preventDefault();
    const saved = updateContent({
      ...content,
      company: { ...companyDraft },
    });
    if (saved) {
      showNotice('Datos de empresa y SEO actualizados.');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-['Manrope'] text-2xl font-bold tracking-tight text-[#F1F5F9]">
          Empresa y SEO
        </h1>
        <p className="mt-1 text-sm text-[#94A3B8]">
          Configura la identidad corporativa, datos de contacto y metadatos SEO exportados al sitio público.
        </p>
      </div>

      <form
        onSubmit={saveCompany}
        className="space-y-5 rounded-lg border border-[#1E3249] bg-[#0D1B2A] p-6"
      >
        <h2 className="font-['Manrope'] text-lg font-semibold text-[#F1F5F9]">
          Identidad corporativa, contacto y SEO
        </h2>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-medium text-[#CBD5E1]">Razón social</label>
            <input
              type="text"
              value={companyDraft.legalName}
              onChange={(e) =>
                setCompanyDraft({ ...companyDraft, legalName: e.target.value })
              }
              className="mt-1 h-10 w-full rounded-md border border-[#26405D] bg-[#07111C] px-3 text-sm text-[#F1F5F9] placeholder:text-[#64748B]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#CBD5E1]">
              Nombre corto (barra superior)
            </label>
            <input
              type="text"
              value={companyDraft.shortName}
              onChange={(e) =>
                setCompanyDraft({ ...companyDraft, shortName: e.target.value })
              }
              className="mt-1 h-10 w-full rounded-md border border-[#26405D] bg-[#07111C] px-3 text-sm text-[#F1F5F9] placeholder:text-[#64748B]"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-[#CBD5E1]">
              Titular principal (Hero)
            </label>
            <input
              type="text"
              value={companyDraft.heroTitle}
              onChange={(e) =>
                setCompanyDraft({ ...companyDraft, heroTitle: e.target.value })
              }
              className="mt-1 h-10 w-full rounded-md border border-[#26405D] bg-[#07111C] px-3 text-sm text-[#F1F5F9] placeholder:text-[#64748B]"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-[#CBD5E1]">
              Subtítulo principal
            </label>
            <textarea
              rows={2}
              value={companyDraft.heroSubtitle}
              onChange={(e) =>
                setCompanyDraft({ ...companyDraft, heroSubtitle: e.target.value })
              }
              className="mt-1 w-full rounded-md border border-[#26405D] bg-[#07111C] p-3 text-sm text-[#F1F5F9] placeholder:text-[#64748B]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#CBD5E1]">
              Correo de contacto
            </label>
            <input
              type="email"
              value={companyDraft.email}
              onChange={(e) =>
                setCompanyDraft({ ...companyDraft, email: e.target.value })
              }
              className="mt-1 h-10 w-full rounded-md border border-[#26405D] bg-[#07111C] px-3 text-sm text-[#F1F5F9] placeholder:text-[#64748B]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#CBD5E1]">Teléfono</label>
            <input
              type="text"
              value={companyDraft.phone}
              onChange={(e) =>
                setCompanyDraft({ ...companyDraft, phone: e.target.value })
              }
              className="mt-1 h-10 w-full rounded-md border border-[#26405D] bg-[#07111C] px-3 text-sm text-[#F1F5F9] placeholder:text-[#64748B]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#CBD5E1]">Ciudad</label>
            <input
              type="text"
              value={companyDraft.city}
              onChange={(e) =>
                setCompanyDraft({ ...companyDraft, city: e.target.value })
              }
              className="mt-1 h-10 w-full rounded-md border border-[#26405D] bg-[#07111C] px-3 text-sm text-[#F1F5F9] placeholder:text-[#64748B]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#CBD5E1]">Horario</label>
            <input
              type="text"
              value={companyDraft.schedule}
              onChange={(e) =>
                setCompanyDraft({ ...companyDraft, schedule: e.target.value })
              }
              className="mt-1 h-10 w-full rounded-md border border-[#26405D] bg-[#07111C] px-3 text-sm text-[#F1F5F9] placeholder:text-[#64748B]"
            />
          </div>
          <div className="border-t border-[#1E3249] pt-4 sm:col-span-2">
            <label className="block text-xs font-medium text-[#CBD5E1]">
              Título SEO (&lt;title&gt;, recomendado 30–60 caracteres)
            </label>
            <input
              type="text"
              value={companyDraft.seoTitle}
              onChange={(e) =>
                setCompanyDraft({ ...companyDraft, seoTitle: e.target.value })
              }
              className="mt-1 h-10 w-full rounded-md border border-[#26405D] bg-[#07111C] px-3 text-sm text-[#F1F5F9] placeholder:text-[#64748B]"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-[#CBD5E1]">
              Descripción SEO (recomendado 120–160 caracteres)
            </label>
            <textarea
              rows={2}
              value={companyDraft.seoDescription}
              onChange={(e) =>
                setCompanyDraft({ ...companyDraft, seoDescription: e.target.value })
              }
              className="mt-1 w-full rounded-md border border-[#26405D] bg-[#07111C] p-3 text-sm text-[#F1F5F9] placeholder:text-[#64748B]"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <button
            type="button"
            onClick={() => setConfirmReset((v) => !v)}
            className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-md border border-[#1E3249] px-3.5 py-2 text-xs font-medium text-[#94A3B8] hover:border-[#7F1D1D] hover:text-[#F87171]"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Restaurar contenido inicial
          </button>
          <button
            type="submit"
            className="min-h-[40px] cursor-pointer rounded-md bg-[#0284C7] px-5 py-2 text-xs font-semibold text-white hover:bg-[#0369A1]"
          >
            Guardar cambios
          </button>
        </div>

        {confirmReset && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-[#7F1D1D] bg-[#450A0A]/60 p-4 text-xs text-[#FECACA]">
            <span>
              ¿Restaurar proyectos, catálogo, servicios, galería y empresa a los valores iniciales?
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="cursor-pointer rounded bg-[#0D1B2A] px-3 py-1 font-medium text-[#CBD5E1]"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => {
                  resetContent();
                  setConfirmReset(false);
                  showNotice('Contenido inicial restaurado.');
                }}
                className="cursor-pointer rounded bg-[#DC2626] px-3 py-1 font-semibold text-white"
              >
                Confirmar restauración
              </button>
            </div>
          </div>
        )}
      </form>
    </div>
  );
}
