import type { FileExportPort } from '../persistence/contracts';
import type { QuoteRequest } from '../types/site';

export function downloadTextFile(
  filename: string,
  content: string,
  mime = 'text/plain;charset=utf-8'
): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function downloadJsonFile(filename: string, data: unknown): void {
  downloadTextFile(
    filename,
    JSON.stringify(data, null, 2),
    'application/json;charset=utf-8'
  );
}

export async function saveJsonToLocalFile(
  filename: string,
  data: unknown
): Promise<'saved' | 'downloaded' | 'cancelled'> {
  const jsonText = JSON.stringify(data, null, 2);
  const pickerWindow = window as unknown as {
    showSaveFilePicker?: (options?: {
      suggestedName?: string;
      types?: { description: string; accept: Record<string, string[]> }[];
    }) => Promise<{
      createWritable: () => Promise<{
        write: (content: string) => Promise<void>;
        close: () => Promise<void>;
      }>;
    }>;
  };

  if (typeof pickerWindow.showSaveFilePicker === 'function') {
    try {
      const handle = await pickerWindow.showSaveFilePicker({
        suggestedName: filename,
        types: [
          {
            description: 'Archivo de contenido JSON',
            accept: { 'application/json': ['.json'] },
          },
        ],
      });
      const writable = await handle.createWritable();
      await writable.write(jsonText);
      await writable.close();
      return 'saved';
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return 'cancelled';
      }
      downloadJsonFile(filename, data);
      return 'downloaded';
    }
  }

  downloadJsonFile(filename, data);
  return 'downloaded';
}

export function readImageFileAsDataUrl(file: File, maxBytes = 1_500_000): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('El archivo debe ser una imagen (.jpg, .png o .webp).'));
      return;
    }
    if (file.size > maxBytes) {
      reject(
        new Error(
          'La imagen supera 1.5 MB. Para producción, cópiala en public/images/ y escribe su ruta (/images/nombre.jpg).'
        )
      );
      return;
    }
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('No se pudo leer la imagen seleccionada.'));
    reader.readAsDataURL(file);
  });
}

export function downloadQuotesCsv(quotes: QuoteRequest[]): void {
  const headers = [
    'Folio',
    'Fecha',
    'Estado',
    'Nombre',
    'Empresa',
    'Correo',
    'Teléfono',
    'Sector',
    'Urgencia',
    'Servicios (IDs)',
    'Servicios',
    'Equipos de catálogo',
    'Estimado MXN',
    'Partidas bajo cotización',
    'Notas',
  ];

  const escapeCsv = (value: string | number | boolean) => {
    const str = String(value ?? '');
    if (/[",\n\r]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows = quotes.map((q) => [
    q.folio,
    new Date(q.createdAt).toLocaleString('es-MX'),
    q.status,
    q.clientName,
    q.company,
    q.email,
    q.phone,
    q.sector,
    q.urgency,
    q.selectedServiceIds.join('; '),
    q.selectedServices.join('; '),
    q.cartItems.map((i) => `${i.sku} x${i.quantity}`).join('; '),
    q.estimatedTotalMXN,
    q.hasCustomPricingItems ? 'Sí' : 'No',
    q.notes,
  ]);

  const csvContent =
    '\uFEFF' + [headers, ...rows].map((row) => row.map(escapeCsv).join(',')).join('\r\n');
  downloadTextFile(
    `cotizaciones-gmt-${new Date().toISOString().slice(0, 10)}.csv`,
    csvContent,
    'text/csv;charset=utf-8'
  );
}

export function createBrowserFileExportPort(): FileExportPort {
  return {
    downloadTextFile,
    downloadJsonFile,
    saveJsonToLocalFile,
    readImageFileAsDataUrl,
    downloadQuotesCsv,
  };
}
