import { GMT_LOGO_URL } from '@gmt/content';
import { getServiceSlug } from '@gmt/core';
import { Breadcrumbs, Reveal } from '@gmt/ui';
import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useSite } from '../context/SiteContext';
import { usePageMeta } from '../hooks/usePageMeta';

export default function AboutPage() {
  const { content, publishedServices } = useSite();
  const { company, projects, catalog } = content;
  const services = publishedServices;

  usePageMeta(
    `Nosotros | ${company.shortName}`,
    company.seoDescription
  );

  return (
    <main className="border-t border-[#1E3249] bg-[#07111C] py-16 sm:py-24">
      <div className="mx-auto max-w-6xl px-5 sm:px-6 lg:px-8">
        <Breadcrumbs
          items={[
            { label: 'Inicio', to: '/' },
            { label: 'Nosotros' },
          ]}
        />

        <Reveal className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start">
          <div className="lg:col-span-8">
            <p className="text-xs font-medium text-[#38BDF8]">
              {company.city}
              {company.country ? ` · ${company.country}` : ''}
            </p>
            <h1 className="mt-2 font-['Manrope'] text-[clamp(1.85rem,3.4vw,2.75rem)] font-bold leading-tight tracking-[-0.02em] text-[#F8FAFC]">
              {company.legalName}
            </h1>
            <p className="mt-4 max-w-2xl text-[16px] leading-[1.7] text-[#CBD5E1]">
              {company.tagline}
            </p>
            <p className="mt-4 max-w-2xl text-[15px] leading-[1.7] text-[#94A3B8]">
              {company.heroSubtitle}
            </p>

            <div className="mt-8 flex flex-wrap gap-4">
              <Link
                to="/proyectos"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-md bg-[#0284C7] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0369A1]"
              >
                Ver proyectos documentados
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                to="/contacto"
                className="inline-flex min-h-[44px] items-center rounded-md border border-[#2A425E] bg-[#0D1B2A] px-5 py-2.5 text-sm font-medium text-[#F1F5F9] transition-colors hover:border-[#38BDF8] hover:text-[#38BDF8]"
              >
                Datos de contacto
              </Link>
            </div>
          </div>

          <div className="flex items-center justify-center rounded-lg border border-[#1E3249] bg-[#0D1B2A] p-8 lg:col-span-4">
            <img
              src={GMT_LOGO_URL}
              alt={company.legalName}
              className="h-36 w-36 object-contain brightness-0 invert sm:h-44 sm:w-44"
            />
          </div>
        </Reveal>

        <Reveal className="mt-14 grid grid-cols-2 gap-6 border-t border-b border-[#1E3249] py-8 md:grid-cols-4">
          <div>
            <p className="font-['IBM_Plex_Mono'] text-2xl font-medium text-[#38BDF8] tabular-nums">
              {String(services.length).padStart(2, '0')}
            </p>
            <p className="mt-1 text-sm font-medium text-[#F1F5F9]">Servicios</p>
          </div>
          <div>
            <p className="font-['IBM_Plex_Mono'] text-2xl font-medium text-[#38BDF8] tabular-nums">
              {String(projects.length).padStart(2, '0')}
            </p>
            <p className="mt-1 text-sm font-medium text-[#F1F5F9]">Proyectos</p>
          </div>
          <div>
            <p className="font-['IBM_Plex_Mono'] text-2xl font-medium text-[#38BDF8] tabular-nums">
              {String(catalog.length).padStart(2, '0')}
            </p>
            <p className="mt-1 text-sm font-medium text-[#F1F5F9]">Equipos en catálogo</p>
          </div>
          <div>
            <p className="font-['IBM_Plex_Mono'] text-lg font-medium text-[#38BDF8]">
              {company.shortName}
            </p>
            <p className="mt-1 text-sm font-medium text-[#F1F5F9]">{company.schedule}</p>
          </div>
        </Reveal>

        <section className="mt-14">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 className="font-['Manrope'] text-2xl font-bold tracking-[-0.02em] text-[#F8FAFC]">
              Especialidades de ingeniería
            </h2>
            <Link
              to="/servicios"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#38BDF8] hover:text-[#7DD3FC]"
            >
              Ver todos los servicios
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
            {services.map((service) => (
              <Link
                key={service.id}
                to={`/servicios/${getServiceSlug(service)}`}
                className="card-interactive rounded-lg border border-[#1E3249] bg-[#0D1B2A] p-6 transition-colors hover:border-[#38BDF8]"
              >
                <p className="font-['IBM_Plex_Mono'] text-xs text-[#38BDF8] tabular-nums">
                  {service.index}.
                </p>
                <h3 className="mt-1.5 font-['Manrope'] text-lg font-semibold text-[#F1F5F9]">
                  {service.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#CBD5E1]">
                  {service.summary}
                </p>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
