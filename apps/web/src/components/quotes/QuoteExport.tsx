import { Copy, Download, Mail, MessageSquare, Printer } from 'lucide-react';
import {
  buildMailtoUrl,
  buildPlainTextRequestSummary,
  buildWhatsAppMessage,
  buildWhatsAppUrl,
  type CompanyInfo,
  type TechnicalRequestDocument,
} from '@gmt/core';
import { downloadTextFile } from '@gmt/core/browser';

interface QuoteExportProps {
  requestDoc: TechnicalRequestDocument;
  company: CompanyInfo;
  onNotify?: (message: string) => void;
  onResetBuilder?: () => void;
}

export function QuoteExport({
  requestDoc,
  company,
  onNotify,
  onResetBuilder,
}: QuoteExportProps) {
  const plainText = buildPlainTextRequestSummary(requestDoc, company);
  const waMessage = buildWhatsAppMessage(requestDoc, company.shortName);
  const waUrl = buildWhatsAppUrl(company.whatsapp, waMessage);
  const mailUrl = buildMailtoUrl(
    company.email,
    `Solicitud técnica ${requestDoc.requestReference}`,
    waMessage
  );

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(plainText);
      onNotify?.('Resumen de la solicitud técnica copiado al portapapeles.');
    } catch {
      downloadTextFile(`${requestDoc.requestReference}.txt`, plainText);
      onNotify?.('No se pudo copiar; se descargó el resumen en texto.');
    }
  };

  const handleDownloadTxt = () => {
    downloadTextFile(`${requestDoc.requestReference}.txt`, plainText);
    onNotify?.('Resumen legible descargado (.txt). No fue enviado automáticamente a GMT.');
  };

  const handleDownloadJson = () => {
    downloadTextFile(
      `${requestDoc.requestReference}.json`,
      JSON.stringify(requestDoc, null, 2),
      'application/json;charset=utf-8'
    );
    onNotify?.('Solicitud técnica exportada (.json). Puedes compartirla manualmente con GMT.');
  };

  return (
    <div className="space-y-5">
      <div className="rounded-md border border-[#1E3249] bg-[#07111C] p-4">
        <p className="font-['IBM_Plex_Mono'] text-xs font-semibold text-[#38BDF8]">
          Referencia local de solicitud: {requestDoc.requestReference}
        </p>
        <p className="mt-1.5 text-xs leading-relaxed text-[#CBD5E1]">
          Este archivo corresponde a una <strong className="text-[#F8FAFC]">solicitud técnica</strong> generada por ti. No constituye una cotización formal ni confirma que GMT la haya recibido.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <button
          type="button"
          onClick={handleDownloadJson}
          className="inline-flex min-h-[42px] cursor-pointer items-center justify-center gap-2 rounded-md bg-[#0284C7] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#0369A1]"
        >
          <Download className="h-4 w-4" aria-hidden="true" />
          Exportar solicitud (.json)
        </button>

        <button
          type="button"
          onClick={handleDownloadTxt}
          className="inline-flex min-h-[42px] cursor-pointer items-center justify-center gap-2 rounded-md border border-[#2A425E] bg-[#07111C] px-4 py-2 text-xs font-medium text-[#F1F5F9] transition-colors hover:border-[#38BDF8]"
        >
          <Download className="h-4 w-4" aria-hidden="true" />
          Descargar resumen (.txt)
        </button>

        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex min-h-[42px] cursor-pointer items-center justify-center gap-2 rounded-md border border-[#2A425E] bg-[#07111C] px-4 py-2 text-xs font-medium text-[#F1F5F9] transition-colors hover:border-[#38BDF8]"
        >
          <Copy className="h-4 w-4" aria-hidden="true" />
          Copiar resumen
        </button>

        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex min-h-[42px] cursor-pointer items-center justify-center gap-2 rounded-md border border-[#2A425E] bg-[#07111C] px-4 py-2 text-xs font-medium text-[#F1F5F9] transition-colors hover:border-[#38BDF8]"
        >
          <Printer className="h-4 w-4" aria-hidden="true" />
          Imprimir resumen
        </button>
      </div>

      <div className="space-y-2 border-t border-[#1E3249] pt-4">
        <p className="text-xs font-semibold text-[#F8FAFC]">
          Canales de contacto configurados
        </p>
        <p className="text-[11px] leading-relaxed text-[#94A3B8]">
          El mensaje de WhatsApp incluye solo un resumen compacto sin datos personales ni configuraciones extensas en la URL. Abrir WhatsApp o tu cliente de correo <strong className="text-[#CBD5E1]">no confirma que GMT haya recibido la solicitud</strong>; adjunta manualmente el archivo descargado.
        </p>
        <div className="flex flex-wrap gap-2 pt-1">
          {waUrl ? (
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[38px] items-center gap-2 rounded-md border border-[#2A425E] bg-[#07111C] px-3.5 py-2 text-xs font-medium text-[#F1F5F9] transition-colors hover:border-[#38BDF8]"
            >
              <MessageSquare className="h-4 w-4 text-[#38BDF8]" aria-hidden="true" />
              Abrir WhatsApp con resumen
            </a>
          ) : (
            <span className="text-[11px] text-[#94A3B8]">
              WhatsApp no configurado en los datos de empresa.
            </span>
          )}

          {mailUrl ? (
            <a
              href={mailUrl}
              className="inline-flex min-h-[38px] items-center gap-2 rounded-md border border-[#2A425E] bg-[#07111C] px-3.5 py-2 text-xs font-medium text-[#F1F5F9] transition-colors hover:border-[#38BDF8]"
            >
              <Mail className="h-4 w-4 text-[#38BDF8]" aria-hidden="true" />
              Preparar correo a {company.email}
            </a>
          ) : (
            <span className="text-[11px] text-[#94A3B8]">
              Correo no configurado en los datos de empresa.
            </span>
          )}
        </div>
      </div>

      {onResetBuilder && (
        <div className="border-t border-[#1E3249] pt-4 text-right">
          <button
            type="button"
            onClick={onResetBuilder}
            className="cursor-pointer text-xs font-medium text-[#94A3B8] hover:text-[#F87171]"
          >
            Limpiar borrador actual
          </button>
        </div>
      )}
    </div>
  );
}
