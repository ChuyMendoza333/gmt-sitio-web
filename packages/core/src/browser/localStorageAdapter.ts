import type { QuoteDraftRepository, StoragePort } from '../persistence/contracts';
import {
  clearQuoteDraftFromStorage,
  loadQuoteDraftFromStorage,
  saveQuoteDraftToStorage,
} from '../quoteDraftPure';
import type {
  CatalogItem,
  PersistenceResult,
  QuoteDraftCartEntry,
  QuoteDraftServiceEntry,
  ServiceItem,
} from '../types/site';

export const LEGACY_QUOTES_STORAGE_KEY = 'gmt_quote_requests_v1';

export function getBrowserStoragePort(): StoragePort {
  if (typeof window === 'undefined' || !window.localStorage) {
    throw new Error('localStorage no disponible en este entorno.');
  }
  return window.localStorage;
}

export function purgeLegacyPersonalData(): void {
  try {
    getBrowserStoragePort().removeItem(LEGACY_QUOTES_STORAGE_KEY);
  } catch {
    // Ignorar si localStorage no está disponible
  }
}

export function loadQuoteDraft(services: ServiceItem[], catalog: CatalogItem[]) {
  try {
    return loadQuoteDraftFromStorage(getBrowserStoragePort(), services, catalog);
  } catch {
    return {
      selectedServices: [],
      cartItems: [],
      issues: [
        {
          id: 'draft-parse-error',
          kind: 'draft_invalid' as const,
          message:
            'No se pudo recuperar el borrador del cotizador desde el almacenamiento local del navegador.',
        },
      ],
      storageError: 'El almacenamiento local no está disponible o contiene datos corruptos.',
      migratedFromLegacy: false,
    };
  }
}

export function saveQuoteDraft(
  selectedServices: QuoteDraftServiceEntry[],
  cartItems: QuoteDraftCartEntry[]
): PersistenceResult {
  try {
    return saveQuoteDraftToStorage(getBrowserStoragePort(), selectedServices, cartItems);
  } catch {
    return {
      ok: false,
      error:
        'No se pudo guardar el borrador del cotizador en este navegador (espacio lleno o almacenamiento bloqueado).',
    };
  }
}

export function clearQuoteDraftStorage(): PersistenceResult {
  try {
    return clearQuoteDraftFromStorage(getBrowserStoragePort());
  } catch {
    return {
      ok: false,
      error: 'No se pudo limpiar el borrador almacenado en este navegador.',
    };
  }
}

export function createLocalStorageQuoteDraftRepository(): QuoteDraftRepository {
  return {
    load: (services, catalog) => loadQuoteDraft(services, catalog),
    save: (selectedServices, cartItems) => saveQuoteDraft(selectedServices, cartItems),
    clear: () => clearQuoteDraftStorage(),
    purgeLegacyPersonalData,
  };
}
