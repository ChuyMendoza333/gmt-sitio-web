import { Breadcrumbs, Reveal } from '@gmt/ui';
import { ArrowRight, Clock, Mail, MapPin, Phone } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useSite } from '../context/SiteContext';
import { usePageMeta } from '../hooks/usePageMeta';

export default function ContactPage() {
  const { content, quoteItemCount } = useSite();
  const { company } = content;

  usePageMeta(
    `Contacto | ${company.shortName}`,
    company.seoDescription
  );

  return (
    <main className="border-t border-[#1E3249] bg-[#0A1624] py-16 sm:py-24">
      <div className="mx-auto max-w-6xl px-5 sm:px-6 lg:px-8">
        <Breadcrumbs
          items={[
            { label: 'Inicio', to: '/' },
            { label: 'Contacto' },
          ]}
        />

        <Reveal className="max-w-2xl">
          <h1 className="font-['Manrope'] text-[clamp(1.85rem,3.4vw,2.65rem)] font-bold leading-tight tracking-[-0.02em] text-[#F8FAFC]">
            Contacto
          </h1>
          <p className="mt-3 text-[15px] leading-relaxed text-[#CBD5E1]">
            Comunícate directamente con {company.legalName} o prepara el alcance de tu proyecto en el cotizador.
          </p>
        </Reveal>

        <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <Reveal className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:col-span-7">
            <div className="rounded-lg border border-[#1E3249] bg-[#0D1B2A] p-6">
              <Mail className="h-5 w-5 text-[#38BDF8]" aria-hidden="true" />
              <p className="mt-4 text-xs font-medium text-[#94A3B8]">Correo electrónico</p>
              <a
                href={`mailto:${company.email}`}
                className="mt-1 block break-all text-sm font-medium text-[#F1F5F9] transition-colors hover:text-[#38BDF8]"
              >
                {company.email}
              </a>
            </div>

            <div className="rounded-lg border border-[#1E3249] bg-[#0D1B2A] p-6">
              <Phone className="h-5 w-5 text-[#38BDF8]" aria-hidden="true" />
              <p className="mt-4 text-xs font-medium text-[#94A3B8]">WhatsApp</p>
              <a
                href={`https://wa.me/${company.whatsapp.replace(/\D/g, '')}`}
                className="mt-1 block text-sm font-medium text-[#F1F5F9] transition-colors hover:text-[#38BDF8]"
              >
                {company.whatsapp}
              </a>
            </div>

            <div className="rounded-lg border border-[#1E3249] bg-[#0D1B2A] p-6">
              <MapPin className="h-5 w-5 text-[#38BDF8]" aria-hidden="true" />
              <p className="mt-4 text-xs font-medium text-[#94A3B8]">Ubicación</p>
              <p className="mt-1 text-sm font-medium text-[#F1F5F9]">{company.city}</p>
              <p className="text-xs text-[#94A3B8]">{company.country}</p>
            </div>

            <div className="rounded-lg border border-[#1E3249] bg-[#0D1B2A] p-6">
              <Clock className="h-5 w-5 text-[#38BDF8]" aria-hidden="true" />
              <p className="mt-4 text-xs font-medium text-[#94A3B8]">Horario de atención</p>
              <p className="mt-1 text-sm font-medium text-[#F1F5F9]">{company.schedule}</p>
            </div>
          </Reveal>

          <Reveal delayMs={80} className="lg:col-span-5">
            <aside className="flex h-full flex-col justify-between rounded-lg border border-[#1E3249] bg-[#0D1B2A] p-6 sm:p-8">
              <div>
                <h2 className="font-['Manrope'] text-lg font-semibold text-[#F8FAFC]">
                  Preparar borrador de cotización
                </h2>
                <p className="mt-2.5 text-sm leading-relaxed text-[#CBD5E1]">
                  Reúne servicios y módulos del catálogo en un solo resumen técnico imprimible guardado localmente en tu navegador.
                </p>
                {quoteItemCount > 0 && (
                  <p className="mt-4 rounded-md border border-[#1E3249] bg-[#07111C] px-3.5 py-2.5 text-xs text-[#CBD5E1]">
                    Tienes <span className="font-['IBM_Plex_Mono'] font-semibold text-[#38BDF8] tabular-nums">{quoteItemCount}</span>{' '}
                    elemento(s) en tu borrador actual.
                  </p>
                )}
              </div>

              <div className="mt-6">
                <Link
                  to="/cotizador"
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-md bg-[#0284C7] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0369A1]"
                >
                  Ir al cotizador
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </aside>
          </Reveal>
        </div>
      </div>
    </main>
  );
}
