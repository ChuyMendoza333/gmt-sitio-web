import type { QuoteClientContact } from '@gmt/core';

export const QUOTE_SECTORS = [
  'Automotriz y autopartes',
  'Metalmecánica',
  'Alimentos y bebidas',
  'Electrónica industrial',
  'Plásticos y empaque',
  'Farmacéutico / laboratorio',
  'Otro sector industrial',
];

export const QUOTE_URGENCIES = [
  'Estándar (6–10 semanas)',
  'Prioritaria (3–5 semanas)',
  'Planeación trimestral',
];

interface QuoteContactFormProps {
  value: QuoteClientContact;
  onChange: (next: QuoteClientContact) => void;
}

export function QuoteContactForm({ value, onChange }: QuoteContactFormProps) {
  const inputClass =
    'mt-1.5 h-10 w-full rounded-md border border-[#26405D] bg-[#07111C] px-3 text-sm text-[#F1F5F9] placeholder:text-[#64748B] focus:border-[#38BDF8]';

  return (
    <div className="space-y-4">
      <p className="rounded-md border border-[#1E3249] bg-[#07111C] p-3 text-xs leading-relaxed text-[#94A3B8]">
        Privacidad: estos datos de contacto se mantienen únicamente en memoria durante esta sesión para incluirlos en tu documento exportado. <strong className="text-[#CBD5E1]">No se almacenan en localStorage</strong> ni se envían automáticamente a ningún servidor.
      </p>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="qw-name" className="block text-xs font-medium text-[#CBD5E1]">
            Nombre completo
          </label>
          <input
            id="qw-name"
            type="text"
            value={value.clientName}
            onChange={(e) => onChange({ ...value, clientName: e.target.value })}
            placeholder="Ej. Ing. Carlos Mendoza"
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="qw-company" className="block text-xs font-medium text-[#CBD5E1]">
            Empresa o planta
          </label>
          <input
            id="qw-company"
            type="text"
            value={value.company}
            onChange={(e) => onChange({ ...value, company: e.target.value })}
            placeholder="Razón social o planta"
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="qw-email" className="block text-xs font-medium text-[#CBD5E1]">
            Correo electrónico
          </label>
          <input
            id="qw-email"
            type="email"
            value={value.email}
            onChange={(e) => onChange({ ...value, email: e.target.value })}
            placeholder="nombre@empresa.com"
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="qw-phone" className="block text-xs font-medium text-[#CBD5E1]">
            Teléfono / WhatsApp
          </label>
          <input
            id="qw-phone"
            type="tel"
            value={value.phone}
            onChange={(e) => onChange({ ...value, phone: e.target.value })}
            placeholder="+52 55 1234 5678"
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="qw-sector" className="block text-xs font-medium text-[#CBD5E1]">
            Sector industrial
          </label>
          <select
            id="qw-sector"
            value={value.sector}
            onChange={(e) => onChange({ ...value, sector: e.target.value })}
            className={inputClass}
          >
            {QUOTE_SECTORS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="qw-urgency" className="block text-xs font-medium text-[#CBD5E1]">
            Horizonte deseado
          </label>
          <select
            id="qw-urgency"
            value={value.urgency}
            onChange={(e) => onChange({ ...value, urgency: e.target.value })}
            className={inputClass}
          >
            {QUOTE_URGENCIES.map((u) => (
              <option key={u} value={u}>
                {u}
              </option>
            ))}
          </select>
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="qw-ref" className="block text-xs font-medium text-[#CBD5E1]">
            Referencia de proyecto (opcional)
          </label>
          <input
            id="qw-ref"
            type="text"
            value={value.projectReference ?? ''}
            onChange={(e) => onChange({ ...value, projectReference: e.target.value })}
            placeholder="Ej. Línea 2 de ensamble"
            className={inputClass}
          />
        </div>
      </div>
    </div>
  );
}
