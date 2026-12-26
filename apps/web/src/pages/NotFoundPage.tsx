import { ArrowLeft, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useSite } from '../context/SiteContext';
import { usePageMeta } from '../hooks/usePageMeta';

export default function NotFoundPage() {
  const { content } = useSite();

  usePageMeta(
    `Página no encontrada (404) | ${content.company.shortName}`,
    content.company.seoDescription,
    { robots: 'noindex, nofollow' }
  );

  return (
    <main className="flex min-h-[65vh] items-center justify-center border-t border-[#1E3249] bg-[#07111C] px-5 py-24 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-lg text-center">
        <p className="font-['IBM_Plex_Mono'] text-sm font-semibold text-[#38BDF8] tabular-nums">
          Error 404
        </p>
        <h1 className="mt-3 font-['Manrope'] text-[clamp(1.85rem,4vw,2.75rem)] font-bold tracking-[-0.02em] text-[#F8FAFC]">
          Ruta no encontrada
        </h1>
        <p className="mt-4 text-[15px] leading-relaxed text-[#CBD5E1]">
          La dirección solicitada no está disponible o el elemento fue actualizado. Puedes regresar al inicio o ir directamente al cotizador.
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
          <Link
            to="/"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-md bg-[#0284C7] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0369A1]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Volver al inicio
          </Link>
          <Link
            to="/cotizador"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-md border border-[#2A425E] bg-[#0D1B2A] px-5 py-2.5 text-sm font-medium text-[#F1F5F9] transition-colors hover:border-[#38BDF8] hover:text-[#38BDF8]"
          >
            Ir al cotizador
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </main>
  );
}
