import { ArrowRight } from 'lucide-react';
import { IMG_HERO } from '@gmt/content';
import type { CompanyInfo } from '@gmt/core';
import { ResilientImage, Reveal } from '@gmt/ui';

interface HeroSectionProps {
  company: CompanyInfo;
  projectCount: number;
  catalogCount: number;
  serviceCount: number;
  onRequestQuote: () => void;
  onExploreProjects: () => void;
}

export function HeroSection({
  company,
  projectCount,
  catalogCount,
  serviceCount,
  onRequestQuote,
  onExploreProjects,
}: HeroSectionProps) {
  return (
    <section
      id="inicio"
      className="relative overflow-hidden bg-[#07111C] pb-16 pt-12 sm:pb-24 sm:pt-16"
    >
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <div className="hero-blueprint-grid absolute -inset-12 opacity-90" />
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 75% 55% at 50% 0%, rgba(2, 132, 199, 0.16), transparent 70%), linear-gradient(to bottom, transparent 40%, #07111C 98%)',
          }}
        />
      </div>

      <div className="relative mx-auto max-w-6xl px-5 sm:px-6 lg:px-8">
        <div className="max-w-3xl">
          <p className="animate-fade-up text-xs font-medium text-[#94A3B8]">
            {company.legalName}
            <span className="mx-2 text-[#334155]" aria-hidden="true">
              ·
            </span>
            {company.city}
          </p>

          <h1 className="animate-fade-up animate-delay-1 mt-5 font-['Manrope'] text-[clamp(2.15rem,4.2vw,3.6rem)] font-bold leading-[1.08] tracking-[-0.02em] text-[#F8FAFC]">
            {company.heroTitle}
          </h1>

          <p className="animate-fade-up animate-delay-2 mt-6 max-w-2xl text-[16px] leading-[1.68] text-[#CBD5E1] sm:text-[17px]">
            {company.heroSubtitle}
          </p>

          <div className="animate-fade-up animate-delay-3 mt-8 flex flex-wrap items-center gap-5">
            <button
              type="button"
              onClick={onRequestQuote}
              className="group inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-md bg-[#0284C7] px-6 py-2.5 text-sm font-semibold text-white transition-all duration-200 hover:-translate-y-px hover:bg-[#0369A1] whitespace-nowrap shrink-0"
            >
              Solicitar cotización
              <ArrowRight
                className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </button>

            <button
              type="button"
              onClick={onExploreProjects}
              className="inline-flex min-h-[44px] cursor-pointer items-center border-b border-[#475569] px-1 py-1 text-sm font-medium text-[#E2E8F0] transition-colors hover:border-[#38BDF8] hover:text-[#38BDF8] whitespace-nowrap shrink-0"
            >
              Explorar proyectos recientes
            </button>
          </div>
        </div>

        <div className="animate-fade-up animate-delay-4 mt-12 overflow-hidden rounded-lg border border-[#1E3249] bg-[#0D1B2A] shadow-2xl shadow-black/40">
          <div className="relative overflow-hidden">
            <ResilientImage
              src={IMG_HERO}
              alt="Celda robótica y estación automatizada desarrollada por General de Maquinaria Tecnoindustrial"
              fallbackTitle="Celda de automatización industrial"
              loading="eager"
              className="animate-slow-zoom aspect-[16/9] w-full object-cover"
            />
            <div
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#07111C]/45 via-transparent to-transparent"
              aria-hidden="true"
            />
          </div>
        </div>

        <Reveal className="mt-10 grid grid-cols-2 gap-6 border-t border-[#1E3249] pt-8 md:grid-cols-4 md:gap-8">
          <div>
            <p className="font-['IBM_Plex_Mono'] text-2xl font-medium text-[#38BDF8] tabular-nums">
              {String(serviceCount).padStart(2, '0')}
            </p>
            <p className="mt-1 text-sm font-medium text-[#F1F5F9]">Líneas de ingeniería</p>
            <p className="mt-0.5 text-xs text-[#94A3B8]">Mecánica, control e IoT</p>
          </div>
          <div>
            <p className="font-['IBM_Plex_Mono'] text-2xl font-medium text-[#38BDF8] tabular-nums">
              {String(projectCount).padStart(2, '0')}
            </p>
            <p className="mt-1 text-sm font-medium text-[#F1F5F9]">Proyectos documentados</p>
            <p className="mt-0.5 text-xs text-[#94A3B8]">Integración en planta</p>
          </div>
          <div>
            <p className="font-['IBM_Plex_Mono'] text-2xl font-medium text-[#38BDF8] tabular-nums">
              {String(catalogCount).padStart(2, '0')}
            </p>
            <p className="mt-1 text-sm font-medium text-[#F1F5F9]">Equipos en catálogo</p>
            <p className="mt-0.5 text-xs text-[#94A3B8]">Configurables bajo requerimiento</p>
          </div>
          <div>
            <p className="font-['IBM_Plex_Mono'] text-2xl font-medium text-[#38BDF8] tabular-nums">
              FAT / SAT
            </p>
            <p className="mt-1 text-sm font-medium text-[#F1F5F9]">Validación técnica</p>
            <p className="mt-0.5 text-xs text-[#94A3B8]">Pruebas previas y en sitio</p>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
