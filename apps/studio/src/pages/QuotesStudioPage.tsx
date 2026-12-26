import { QuoteAdminManager } from '../components/quotes/QuoteAdminManager';
import { useStudio } from '../context/StudioContext';

export function QuotesStudioPage() {
  const { content, showNotice } = useStudio();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-['Manrope'] text-2xl font-bold tracking-tight text-[#F1F5F9]">
          Gestión comercial de cotizaciones
        </h1>
        <p className="mt-1 text-sm text-[#94A3B8]">
          Importa solicitudes técnicas recibidas en formato JSON, autoriza precios y emite revisiones formales congeladas.
        </p>
      </div>
      <QuoteAdminManager content={content} onNotify={showNotice} />
    </div>
  );
}
