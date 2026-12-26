import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  DEFAULT_CATALOG_CATEGORIES,
  DEFAULT_CATALOG_FAMILIES,
  DEFAULT_PROJECT_CATEGORIES,
  DEFAULT_SERVICE_CATEGORIES,
  loadPublishedSiteContent,
} from '@gmt/content';
import {
  buildCartLineKey,
  getEffectiveVariantView,
  getPublishedCatalog,
  getPublishedProjects,
  getPublishedServices,
  resolveQuoteCart,
  resolveSelectedServices,
  type CatalogCategoryNode,
  type CatalogFamilyItem,
  type CatalogItem,
  type ProductConfigurationValues,
  type ProductVariant,
  type ProjectCategoryItem,
  type ProjectItem,
  type QuoteCartItem,
  type QuoteDraftCartEntry,
  type QuoteDraftIssue,
  type QuoteDraftServiceEntry,
  type QuoteSelectedService,
  type QuoteSourceProjectRef,
  type ServiceCategoryItem,
  type ServiceItem,
  type ServiceTechnicalResponses,
  type SiteContent,
} from '@gmt/core';
import {
  clearQuoteDraftStorage,
  loadQuoteDraft,
  purgeLegacyPersonalData,
  saveQuoteDraft,
} from '@gmt/core/browser';

export interface SiteContextValue {
  content: SiteContent;
  serviceCategories: ServiceCategoryItem[];
  publishedServices: ServiceItem[];
  projectCategories: ProjectCategoryItem[];
  publishedProjects: ProjectItem[];
  catalogCategories: CatalogCategoryNode[];
  catalogFamilies: CatalogFamilyItem[];
  publishedCatalog: CatalogItem[];
  sourceProjectRef: QuoteSourceProjectRef | null;
  setSourceProjectRef: (ref: QuoteSourceProjectRef | null) => void;
  storageError: string | null;
  clearStorageError: () => void;
  selectedServiceIds: string[];
  selectedServiceItems: QuoteSelectedService[];
  cartItems: QuoteCartItem[];
  draftIssues: QuoteDraftIssue[];
  prefillNotes: string;
  quoteItemCount: number;
  serviceFilterCategory: string;
  setServiceFilterCategory: (categoryId: string) => void;
  serviceFilterSubcategory: string;
  setServiceFilterSubcategory: (subcategoryId: string) => void;
  serviceSearch: string;
  setServiceSearch: (query: string) => void;
  projectFilter: string;
  setProjectFilter: (category: string) => void;
  catalogCategory: string;
  setCatalogCategory: (category: string) => void;
  catalogSearch: string;
  setCatalogSearch: (query: string) => void;
  galleryCategory: string;
  setGalleryCategory: (category: string) => void;
  toast: string | null;
  showNotice: (message: string) => void;
  toggleService: (serviceId: string) => void;
  addServiceToQuote: (serviceId: string) => void;
  removeServiceFromQuote: (serviceId: string) => void;
  updateServiceResponses: (serviceId: string, responses: ServiceTechnicalResponses) => void;
  toggleCartItem: (item: CatalogItem) => void;
  addVariantToQuote: (item: CatalogItem, variant: ProductVariant) => void;
  addConfiguredToQuote: (
    item: CatalogItem,
    variant: ProductVariant | null,
    payload: {
      quantity: number;
      values: ProductConfigurationValues;
      selectedAccessoryIds: string[];
      selectedServiceIds: string[];
      estimatedUnitPrice: number | null;
      requiresEngineeringReview: boolean;
    }
  ) => void;
  updateCartQuantity: (catalogOrLineKey: string, delta: number) => void;
  removeCartItem: (catalogOrLineKey: string) => void;
  duplicateCartItem: (catalogOrLineKey: string) => void;
  acknowledgeDraftPrices: () => void;
  dismissDraftIssue: (issueId: string) => void;
  setPrefillNotes: (notes: string) => void;
  clearQuoteBuilder: () => void;
}

const SiteContext = createContext<SiteContextValue | null>(null);

export function SiteProvider({ children }: { children: ReactNode }) {
  const initialContentRef = useRef<SiteContent | null>(null);
  if (initialContentRef.current === null) {
    purgeLegacyPersonalData();
    initialContentRef.current = loadPublishedSiteContent();
  }

  const content = initialContentRef.current;

  const initialDraftRef = useRef<ReturnType<typeof loadQuoteDraft> | null>(null);
  if (initialDraftRef.current === null) {
    initialDraftRef.current = loadQuoteDraft(content.services, content.catalog);
  }

  const [storageError, setStorageError] = useState<string | null>(
    initialDraftRef.current.storageError
  );

  const [serviceEntries, setServiceEntries] = useState<QuoteDraftServiceEntry[]>(
    initialDraftRef.current.selectedServices
  );
  const [cartEntries, setCartEntries] = useState<QuoteDraftCartEntry[]>(
    initialDraftRef.current.cartItems
  );
  const [draftIssues, setDraftIssues] = useState<QuoteDraftIssue[]>(
    initialDraftRef.current.issues
  );
  const [prefillNotes, setPrefillNotes] = useState<string>('');
  const [sourceProjectRef, setSourceProjectRef] = useState<QuoteSourceProjectRef | null>(null);

  const [serviceFilterCategory, setServiceFilterCategory] = useState<string>('Todas');
  const [serviceFilterSubcategory, setServiceFilterSubcategory] = useState<string>('Todas');
  const [serviceSearch, setServiceSearch] = useState<string>('');
  const [projectFilter, setProjectFilter] = useState<string>('Todos');
  const [catalogCategory, setCatalogCategory] = useState<string>('Todo');
  const [catalogSearch, setCatalogSearch] = useState<string>('');
  const [galleryCategory, setGalleryCategory] = useState<string>('Todas');

  const [toast, setToast] = useState<string | null>(null);
  const isFirstDraftRender = useRef(true);

  const showNotice = useCallback((message: string) => {
    setToast(message);
  }, []);

  const clearStorageError = useCallback(() => {
    setStorageError(null);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3800);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    if (isFirstDraftRender.current) {
      isFirstDraftRender.current = false;
      return;
    }
    const res = saveQuoteDraft(serviceEntries, cartEntries);
    if (!res.ok) {
      setStorageError(res.error);
      showNotice(res.error);
    }
  }, [serviceEntries, cartEntries, showNotice]);

  const toggleService = useCallback(
    (serviceId: string) => {
      const service = content.services.find((s) => s.id === serviceId);
      setServiceEntries((prev) => {
        const exists = prev.some((entry) => entry.serviceId === serviceId);
        if (exists) {
          return prev.filter((entry) => entry.serviceId !== serviceId);
        }
        return [
          ...prev,
          {
            serviceId,
            priceSnapshotMXN: service?.indicativeRateMXN,
            titleSnapshot: service?.title,
            technicalResponses: {},
          },
        ];
      });
    },
    [content.services]
  );

  const addServiceToQuote = useCallback(
    (serviceId: string) => {
      const service = content.services.find((s) => s.id === serviceId);
      if (!service) return;
      setServiceEntries((prev) => {
        if (prev.some((entry) => entry.serviceId === serviceId)) {
          return prev;
        }
        return [
          ...prev,
          {
            serviceId: service.id,
            priceSnapshotMXN: service.indicativeRateMXN,
            titleSnapshot: service.title,
            technicalResponses: {},
          },
        ];
      });
      showNotice(`Servicio agregado al borrador: ${service.title}`);
    },
    [content.services, showNotice]
  );

  const removeServiceFromQuote = useCallback((serviceId: string) => {
    setServiceEntries((prev) => prev.filter((entry) => entry.serviceId !== serviceId));
    setDraftIssues((prev) => prev.filter((issue) => issue.itemId !== serviceId));
  }, []);

  const updateServiceResponses = useCallback(
    (serviceId: string, responses: ServiceTechnicalResponses) => {
      const service = content.services.find((s) => s.id === serviceId);
      setServiceEntries((prev) => {
        const exists = prev.some((entry) => entry.serviceId === serviceId);
        if (!exists) {
          if (!service) return prev;
          return [
            ...prev,
            {
              serviceId,
              priceSnapshotMXN: service.indicativeRateMXN,
              titleSnapshot: service.title,
              technicalResponses: responses,
            },
          ];
        }
        return prev.map((entry) =>
          entry.serviceId === serviceId
            ? { ...entry, technicalResponses: responses }
            : entry
        );
      });
    },
    [content.services]
  );

  const toggleCartItem = useCallback(
    (item: CatalogItem) => {
      const lineKey = item.id;
      setCartEntries((prev) => {
        const exists = prev.some((c) => (c.lineKey ?? c.catalogId) === lineKey);
        if (exists) {
          showNotice(`Se quitó ${item.sku} del cotizador.`);
          return prev.filter((c) => (c.lineKey ?? c.catalogId) !== lineKey);
        }
        if (!item.available) {
          showNotice(`"${item.name}" no está disponible actualmente.`);
          return prev;
        }
        showNotice(`Se agregó ${item.sku} al cotizador.`);
        return [
          ...prev,
          {
            catalogId: item.id,
            lineKey,
            quantity: 1,
            priceSnapshotMXN: item.basePriceMXN,
            nameSnapshot: item.name,
            skuSnapshot: item.sku,
          },
        ];
      });
    },
    [showNotice]
  );

  const addVariantToQuote = useCallback(
    (item: CatalogItem, variant: ProductVariant) => {
      const eff = getEffectiveVariantView(item, variant);
      if (!eff.available) {
        showNotice(`La variante "${variant.name}" no está disponible actualmente.`);
        return;
      }
      const lineKey = buildCartLineKey(item.id, variant.id);
      setCartEntries((prev) => {
        const existing = prev.find((c) => (c.lineKey ?? c.catalogId) === lineKey);
        if (existing) {
          return prev.map((c) =>
            (c.lineKey ?? c.catalogId) === lineKey
              ? { ...c, quantity: c.quantity + 1 }
              : c
          );
        }
        return [
          ...prev,
          {
            catalogId: item.id,
            variantId: variant.id,
            lineKey,
            quantity: 1,
            priceSnapshotMXN: eff.priceMXN,
            nameSnapshot: item.name,
            skuSnapshot: eff.sku,
            variantLabelSnapshot: variant.name,
          },
        ];
      });
      showNotice(`Se agregó ${eff.sku} (${variant.name}) al cotizador.`);
    },
    [showNotice]
  );

  const addConfiguredToQuote = useCallback(
    (
      item: CatalogItem,
      variant: ProductVariant | null,
      payload: {
        quantity: number;
        values: ProductConfigurationValues;
        selectedAccessoryIds: string[];
        selectedServiceIds: string[];
        estimatedUnitPrice: number | null;
        requiresEngineeringReview: boolean;
      }
    ) => {
      const eff = variant ? getEffectiveVariantView(item, variant) : null;
      const lineKey = buildCartLineKey(item.id, variant?.id, payload.values);
      setCartEntries((prev) => {
        const existing = prev.find((c) => (c.lineKey ?? c.catalogId) === lineKey);
        if (existing) {
          return prev.map((c) =>
            (c.lineKey ?? c.catalogId) === lineKey
              ? { ...c, quantity: c.quantity + payload.quantity }
              : c
          );
        }
        return [
          ...prev,
          {
            catalogId: item.id,
            variantId: variant?.id,
            lineKey,
            quantity: payload.quantity,
            priceSnapshotMXN: payload.estimatedUnitPrice,
            nameSnapshot: item.name,
            skuSnapshot: eff?.sku ?? item.sku,
            variantLabelSnapshot: variant?.name,
            configurationValues: payload.values,
            selectedAccessoryIds: payload.selectedAccessoryIds,
            requiresEngineeringReview: payload.requiresEngineeringReview,
          },
        ];
      });
      if (payload.selectedServiceIds.length > 0) {
        setServiceEntries((prev) => {
          const next = [...prev];
          for (const sid of payload.selectedServiceIds) {
            if (next.some((s) => s.serviceId === sid)) continue;
            const srv = content.services.find((s) => s.id === sid);
            if (!srv) continue;
            next.push({
              serviceId: srv.id,
              priceSnapshotMXN: srv.indicativeRateMXN,
              titleSnapshot: srv.title,
              technicalResponses: {},
            });
          }
          return next;
        });
      }
      showNotice(
        payload.requiresEngineeringReview
          ? `Configuración de ${item.sku} agregada (sujeta a revisión de ingeniería).`
          : `Configuración de ${item.sku} agregada al cotizador.`
      );
    },
    [content.services, showNotice]
  );

  const updateCartQuantity = useCallback((catalogOrLineKey: string, delta: number) => {
    setCartEntries((prev) =>
      prev
        .map((item) =>
          (item.lineKey ?? item.catalogId) === catalogOrLineKey || item.catalogId === catalogOrLineKey
            ? { ...item, quantity: item.quantity + delta }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  }, []);

  const removeCartItem = useCallback((catalogOrLineKey: string) => {
    setCartEntries((prev) =>
      prev.filter(
        (item) =>
          (item.lineKey ?? item.catalogId) !== catalogOrLineKey &&
          item.catalogId !== catalogOrLineKey
      )
    );
    setDraftIssues((prev) => prev.filter((issue) => issue.itemId !== catalogOrLineKey));
  }, []);

  const duplicateCartItem = useCallback(
    (catalogOrLineKey: string) => {
      setCartEntries((prev) => {
        const source = prev.find(
          (item) =>
            (item.lineKey ?? item.catalogId) === catalogOrLineKey ||
            item.catalogId === catalogOrLineKey
        );
        if (!source) return prev;
        const copyKey = `${source.lineKey ?? source.catalogId}|copy:${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
        return [
          ...prev,
          {
            ...source,
            lineKey: copyKey,
            configurationValues: source.configurationValues
              ? { ...source.configurationValues }
              : undefined,
            selectedAccessoryIds: source.selectedAccessoryIds
              ? [...source.selectedAccessoryIds]
              : undefined,
          },
        ];
      });
      showNotice('Partida duplicada para ajustar una configuración alternativa.');
    },
    [showNotice]
  );

  const acknowledgeDraftPrices = useCallback(() => {
    setServiceEntries((prev) =>
      prev.map((entry) => {
        const current = content.services.find((s) => s.id === entry.serviceId);
        if (!current) return entry;
        return {
          ...entry,
          priceSnapshotMXN: current.indicativeRateMXN,
          titleSnapshot: current.title,
        };
      })
    );
    setCartEntries((prev) =>
      prev.map((entry) => {
        const current = content.catalog.find((c) => c.id === entry.catalogId);
        if (!current) return entry;
        return {
          ...entry,
          priceSnapshotMXN: current.basePriceMXN,
          nameSnapshot: current.name,
          skuSnapshot: current.sku,
        };
      })
    );
    setDraftIssues((prev) =>
      prev.filter(
        (issue) =>
          issue.kind !== 'service_price_changed' &&
          issue.kind !== 'product_price_changed' &&
          issue.kind !== 'draft_migrated'
      )
    );
    showNotice('Precios y referencias del borrador actualizados al catálogo vigente.');
  }, [content.services, content.catalog, showNotice]);

  const dismissDraftIssue = useCallback((issueId: string) => {
    setDraftIssues((prev) => prev.filter((issue) => issue.id !== issueId));
  }, []);

  const clearQuoteBuilder = useCallback(() => {
    setServiceEntries([]);
    setCartEntries([]);
    setDraftIssues([]);
    setPrefillNotes('');
    setSourceProjectRef(null);
    const res = clearQuoteDraftStorage();
    if (!res.ok) {
      setStorageError(res.error);
      showNotice(res.error);
    }
  }, [showNotice]);

  const serviceCategories = useMemo(
    () =>
      [...(content.serviceCategories ?? DEFAULT_SERVICE_CATEGORIES)].sort(
        (a, b) => a.order - b.order
      ),
    [content.serviceCategories]
  );

  const publishedServices = useMemo(
    () => getPublishedServices(content.services),
    [content.services]
  );

  const projectCategories = useMemo(
    () =>
      [...(content.projectCategories ?? DEFAULT_PROJECT_CATEGORIES)].sort(
        (a, b) => a.order - b.order
      ),
    [content.projectCategories]
  );

  const publishedProjects = useMemo(
    () => getPublishedProjects(content.projects),
    [content.projects]
  );

  const catalogCategories = useMemo(
    () =>
      [...(content.catalogCategories ?? DEFAULT_CATALOG_CATEGORIES)].sort(
        (a, b) => a.order - b.order
      ),
    [content.catalogCategories]
  );

  const catalogFamilies = useMemo(
    () =>
      [...(content.catalogFamilies ?? DEFAULT_CATALOG_FAMILIES)].sort(
        (a, b) => a.order - b.order
      ),
    [content.catalogFamilies]
  );

  const publishedCatalog = useMemo(
    () => getPublishedCatalog(content.catalog),
    [content.catalog]
  );

  const selectedServiceItems = useMemo(
    () => resolveSelectedServices(serviceEntries, content.services),
    [serviceEntries, content.services]
  );

  const selectedServiceIds = useMemo(
    () => serviceEntries.map((entry) => entry.serviceId),
    [serviceEntries]
  );

  const cartItems = useMemo(
    () => resolveQuoteCart(cartEntries, content.catalog),
    [cartEntries, content.catalog]
  );

  const quoteItemCount = useMemo(
    () => serviceEntries.length + cartEntries.reduce((s, i) => s + i.quantity, 0),
    [serviceEntries.length, cartEntries]
  );

  const value = useMemo<SiteContextValue>(
    () => ({
      content,
      serviceCategories,
      publishedServices,
      projectCategories,
      publishedProjects,
      catalogCategories,
      catalogFamilies,
      publishedCatalog,
      sourceProjectRef,
      setSourceProjectRef,
      storageError,
      clearStorageError,
      selectedServiceIds,
      selectedServiceItems,
      cartItems,
      draftIssues,
      prefillNotes,
      quoteItemCount,
      serviceFilterCategory,
      setServiceFilterCategory,
      serviceFilterSubcategory,
      setServiceFilterSubcategory,
      serviceSearch,
      setServiceSearch,
      projectFilter,
      setProjectFilter,
      catalogCategory,
      setCatalogCategory,
      catalogSearch,
      setCatalogSearch,
      galleryCategory,
      setGalleryCategory,
      toast,
      showNotice,
      toggleService,
      addServiceToQuote,
      removeServiceFromQuote,
      updateServiceResponses,
      toggleCartItem,
      addVariantToQuote,
      addConfiguredToQuote,
      updateCartQuantity,
      removeCartItem,
      duplicateCartItem,
      acknowledgeDraftPrices,
      dismissDraftIssue,
      setPrefillNotes,
      clearQuoteBuilder,
    }),
    [
      content,
      serviceCategories,
      publishedServices,
      projectCategories,
      publishedProjects,
      catalogCategories,
      catalogFamilies,
      publishedCatalog,
      sourceProjectRef,
      storageError,
      clearStorageError,
      selectedServiceIds,
      selectedServiceItems,
      cartItems,
      draftIssues,
      prefillNotes,
      quoteItemCount,
      serviceFilterCategory,
      serviceFilterSubcategory,
      serviceSearch,
      projectFilter,
      catalogCategory,
      catalogSearch,
      galleryCategory,
      toast,
      showNotice,
      toggleService,
      addServiceToQuote,
      removeServiceFromQuote,
      updateServiceResponses,
      toggleCartItem,
      addVariantToQuote,
      addConfiguredToQuote,
      updateCartQuantity,
      removeCartItem,
      duplicateCartItem,
      acknowledgeDraftPrices,
      dismissDraftIssue,
      clearQuoteBuilder,
    ]
  );

  return <SiteContext.Provider value={value}>{children}</SiteContext.Provider>;
}

export function useSite(): SiteContextValue {
  const ctx = useContext(SiteContext);
  if (!ctx) {
    throw new Error('useSite debe utilizarse dentro de SiteProvider.');
  }
  return ctx;
}
