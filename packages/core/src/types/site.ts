export type ProjectCategory =
  | 'Automatización'
  | 'Maquinaria a la medida'
  | 'Manufactura CNC'
  | 'Retrofit y control'
  | 'IoT y telemetría';

export type ProjectPublicationStatus = 'published' | 'draft' | 'archived';

export type ProjectLifecycleStatus =
  | 'Conceptual'
  | 'En desarrollo'
  | 'En validación'
  | 'Completado'
  | 'En operación'
  | 'Pausado';

export interface ProjectCategoryItem {
  id: string;
  name: string;
  slug: string;
  description?: string;
  order: number;
}

export interface ProjectSpecParameter {
  id: string;
  name: string;
  value: string;
  unit?: string;
  description?: string;
  order: number;
}

export interface ProjectSpecGroup {
  id: string;
  name: string;
  description?: string;
  order: number;
  parameters: ProjectSpecParameter[];
}

export type ProjectMediaType =
  | 'photo'
  | 'cad_render'
  | 'electrical_diagram'
  | 'architecture_diagram'
  | 'software_screenshot'
  | 'video'
  | 'pdf_document'
  | 'technical_file';

export type ProjectMediaCategory =
  | 'Diseño'
  | 'Desarrollo'
  | 'Manufactura'
  | 'Ensamble'
  | 'Integración'
  | 'Instalación'
  | 'Pruebas'
  | 'Producto terminado';

export interface ProjectMediaItem {
  id: string;
  type: ProjectMediaType;
  /** Ruta relativa (ej. /media/projects/{slug}/archivo.jpg) o URL externa; no Base64. */
  path: string;
  title: string;
  description?: string;
  alt?: string;
  category: ProjectMediaCategory;
  order: number;
  visible: boolean;
  /** Miniatura o portada opcional para videos/documentos. */
  coverImageUrl?: string;
}

export type ProjectTimelineStage =
  | 'Diagnóstico'
  | 'Levantamiento de requerimientos'
  | 'Diseño conceptual'
  | 'Ingeniería de detalle'
  | 'Prototipado'
  | 'Fabricación'
  | 'Integración'
  | 'Pruebas'
  | 'Implementación'
  | 'Validación';

export type ProjectTimelineStatus = 'pending' | 'in_progress' | 'completed';

export interface ProjectTimelineEntry {
  id: string;
  stage: ProjectTimelineStage;
  title: string;
  description?: string;
  date?: string;
  status: ProjectTimelineStatus;
  mediaIds?: string[];
  order: number;
}

export interface QuoteSourceProjectRef {
  projectId: string;
  projectSlug: string;
  projectTitle: string;
}

export interface ProjectItem {
  id: string;
  slug: string;
  title: string;
  /** Categoría heredada conservada para compatibilidad con datos previos. */
  category: ProjectCategory | string;
  /** Referencia persistente a ProjectCategoryItem.id */
  categoryId?: string;
  subcategory?: string;
  /** Áreas tecnológicas relacionadas (IDs de ProjectCategoryItem). */
  technologyAreaIds?: string[];
  /** Estado técnico del proyecto (opcional). */
  projectStatus?: ProjectLifecycleStatus;
  /** Visibilidad en sitio público (heredados sin campo se tratan como published). */
  publicationStatus?: ProjectPublicationStatus;
  startDate?: string;
  endDate?: string;
  client?: string;
  sector: string;
  year: string;
  location: string;
  summary: string;
  // Campos heredados de caso de estudio (conservados para compatibilidad)
  challenge: string;
  solution: string;
  outcome: string;
  specs: string[];
  // Caso de estudio extendido (todos opcionales; si están vacíos no se muestran)
  context?: string;
  problemStatement?: string;
  requirements?: string[];
  constraints?: string[];
  objectives?: string[];
  proposedSolution?: string;
  implementedSolution?: string;
  systemArchitecture?: string;
  methodology?: string;
  subsystemIntegration?: string;
  validationTesting?: string;
  results?: string[];
  benefits?: string[];
  limitations?: string[];
  futureEvolution?: string;
  // Información técnica estructurada y tecnologías
  specGroups?: ProjectSpecGroup[];
  technologies?: string[];
  // Multimedia estructurada y cronología
  media?: ProjectMediaItem[];
  timeline?: ProjectTimelineEntry[];
  // Relaciones bidireccionales por ID persistente
  relatedServiceIds?: string[];
  relatedCatalogIds?: string[];
  relatedProjectIds?: string[];
  imageUrl: string;
  featured: boolean;
  displayOrder?: number;
}

export type CatalogCategory =
  | 'Sistemas de transporte'
  | 'Celdas y estaciones'
  | 'Tableros de control'
  | 'Maquinado y herramentales'
  | 'Módulos de monitoreo';

// --- Catálogo comercial industrial, variantes y motor de configuración (V0.3) ---

export type ProductModality = 'standard' | 'variant' | 'configurable' | 'custom';

export type ProductPublicationStatus = 'published' | 'draft' | 'archived';

export type ProductCommercialStatus =
  | 'available'
  | 'on_request'
  | 'temporary_unavailable'
  | 'preorder'
  | 'discontinued';

export type TaxInclusionMode = 'included' | 'excluded' | 'unspecified';

export type ProductCurrency = 'MXN' | 'USD';

export interface CatalogCategoryNode {
  id: string;
  name: string;
  slug: string;
  description?: string;
  /** Permite múltiples niveles jerárquicos sin acoplar categorías al código. */
  parentId?: string | null;
  order: number;
}

export interface CatalogFamilyItem {
  id: string;
  name: string;
  slug: string;
  description?: string;
  categoryId?: string;
  order: number;
}

export interface ProductDocumentItem {
  id: string;
  label: string;
  /** Ruta relativa (ej. /media/products/{slug}/ficha.pdf) o URL externa; no Base64. */
  url: string;
  format?: string;
  description?: string;
}

export interface ProductFaqItem {
  id: string;
  question: string;
  answer: string;
}

export interface ProductVariantAttributeDef {
  id: string;
  name: string;
  unit?: string;
  values: string[];
  order: number;
}

export interface ProductVariant {
  id: string;
  sku: string;
  name: string;
  /** Combinación de atributos: clave = attributeDef.id o nombre, valor = opción seleccionada. */
  attributes: Record<string, string>;
  /** Precio opcional; si es undefined hereda del producto principal; null = bajo cotización. */
  priceMXN?: number | null;
  available?: boolean;
  commercialStatus?: ProductCommercialStatus;
  /** Especificaciones particulares (si no se definen, hereda las del producto principal). */
  specGroups?: ProjectSpecGroup[];
  /** Recursos multimedia particulares (si no se definen, hereda los del producto principal). */
  media?: ProjectMediaItem[];
  leadTimeWeeks?: number;
  notes?: string;
  order: number;
}

// --- Motor de configuración declarativo (sin eval ni JS dinámico) ---

export type ConfigParameterType =
  | 'text'
  | 'number'
  | 'boolean'
  | 'single_select'
  | 'multi_select'
  | 'quantity_unit'
  | 'quantity'
  | 'product_ref'
  | 'variant_ref';

export type ConfigConditionOperator =
  | 'eq'
  | 'neq'
  | 'gt'
  | 'lt'
  | 'gte'
  | 'lte'
  | 'in'
  | 'not_in'
  | 'exists';

export interface ConfigConditionLeaf {
  kind: 'leaf';
  parameterId: string;
  operator: ConfigConditionOperator;
  value?: string | number | boolean | Array<string | number>;
}

export interface ConfigConditionGroup {
  kind: 'group';
  combinator: 'AND' | 'OR';
  conditions: ConfigConditionNode[];
}

export type ConfigConditionNode = ConfigConditionLeaf | ConfigConditionGroup;

export interface ConfigParameterOption {
  id: string;
  value: string;
  label: string;
  description?: string;
  /** Ajuste comercial fijo opcional (en moneda del producto). */
  fixedAdjustment?: number;
  /** Ajuste comercial porcentual opcional sobre precio base (ej. 10 = +10%). */
  percentAdjustment?: number;
  /** Permite marcar la opción como que requiere revisión de ingeniería. */
  requiresEngineeringReview?: boolean;
}

export interface ConfigParameterConstraints {
  min?: number;
  max?: number;
  step?: number;
  minLength?: number;
  maxLength?: number;
  pattern?: string;
}

export interface ConfigParameterDefinition {
  id: string;
  name: string;
  description?: string;
  type: ConfigParameterType;
  unit?: string;
  unitOptions?: string[];
  options?: ConfigParameterOption[];
  defaultValue?: ConfigParameterValue;
  required: boolean;
  constraints?: ConfigParameterConstraints;
  visibilityCondition?: ConfigConditionNode;
  enabledCondition?: ConfigConditionNode;
  /** Grupo o sección visual (ej. Motor, Alimentación, Método de arranque). */
  group: string;
  order: number;
  /** Indica si la selección está vinculada a un parámetro obligatorio de seguridad. */
  isSafetyParameter?: boolean;
  /** Opcionalmente filtra referencias de producto a una categoría. */
  referenceCategoryId?: string;
  /** Producto propietario cuando type === 'variant_ref'. */
  referenceProductId?: string;
}

export type ConfigParameterValue =
  | string
  | number
  | boolean
  | string[]
  | QuantityWithUnitValue
  | undefined;

export type ProductConfigurationValues = Record<string, ConfigParameterValue>;

export type ConfigRuleType =
  | 'require_parameter'
  | 'show_parameter'
  | 'hide_parameter'
  | 'enable_option'
  | 'disable_option'
  | 'require_accessory'
  | 'exclude_combination'
  | 'show_warning'
  | 'request_engineering_review'
  | 'apply_commercial_adjustment';

export type ConfigRuleSeverity = 'error' | 'warning' | 'info' | 'engineering_review';

export interface ConfigCommercialAdjustment {
  mode: 'fixed' | 'percent';
  amount: number;
  label: string;
}

export interface ConfigRuleDefinition {
  id: string;
  name: string;
  description?: string;
  type: ConfigRuleType;
  condition: ConfigConditionNode;
  /** Parámetro objetivo (para require/show/hide/enable/disable). */
  targetParameterId?: string;
  /** Valor(es) de opción objetivo (para enable_option / disable_option). */
  targetOptionValues?: string[];
  /** Producto accesorio requerido (para require_accessory). */
  targetAccessoryCatalogId?: string;
  /** Mensaje visible al usuario. */
  message?: string;
  severity?: ConfigRuleSeverity;
  /** Ajuste comercial cuando type === 'apply_commercial_adjustment'. */
  commercialAdjustment?: ConfigCommercialAdjustment;
  enabled: boolean;
  order: number;
}

export interface QuantityPriceTier {
  minQty: number;
  maxQty?: number;
  unitPrice: number;
}

export interface AuthorizedDiscount {
  id: string;
  code: string;
  label: string;
  mode: 'fixed' | 'percent';
  amount: number;
  active: boolean;
}

export interface ProductCommercialPricingConfig {
  /** Usar el precio base del producto o de la variante como punto de partida. */
  useBasePrice: boolean;
  /** Escalones de precio por cantidad opcionales. */
  quantityTiers?: QuantityPriceTier[];
  /** Descuentos autorizados configurables desde Admin. */
  authorizedDiscounts?: AuthorizedDiscount[];
  /** Servicios adicionales sugeridos que el usuario puede sumar (IDs persistentes). */
  optionalServiceIds?: string[];
  /** Accesorios opcionales que el usuario puede sumar (IDs persistentes). */
  optionalAccessoryIds?: string[];
}

export interface ProductConfigurationSchema {
  /** Identificador de plantilla (opcional, ej. 'tpl-motor-control-panel'). */
  templateId?: string;
  version: number;
  /** Aviso explícito mostrado junto al configurador. */
  disclaimer?: string;
  parameters: ConfigParameterDefinition[];
  rules: ConfigRuleDefinition[];
  pricing?: ProductCommercialPricingConfig;
  /** Si es true, cualquier configuración generada requiere revisión de ingeniería antes de precio definitivo. */
  alwaysRequiresEngineeringReview?: boolean;
}

export interface CatalogItem {
  id: string;
  slug: string;
  sku: string;
  /** Nombre comercial visible al cliente. */
  name: string;
  /** Nombre técnico opcional. */
  technicalName?: string;
  /** Categoría heredada conservada para compatibilidad con datos previos. */
  category: CatalogCategory | string;
  /** Referencia persistente a CatalogCategoryNode.id (multinivel). */
  categoryId?: string;
  /** Referencia persistente opcional a subcategoría (CatalogCategoryNode.id). */
  subcategoryId?: string;
  /** Referencia persistente opcional a CatalogFamilyItem.id. */
  familyId?: string;
  /** Modalidad comercial (heredados sin campo se tratan como 'standard'). */
  modality?: ProductModality;
  /** Estado de publicación en sitio público (heredados sin campo se tratan como 'published'). */
  publicationStatus?: ProductPublicationStatus;
  /** Estado comercial detallado opcional. */
  commercialStatus?: ProductCommercialStatus;
  featured?: boolean;
  displayOrder?: number;
  /** Descripción breve. */
  description: string;
  /** Descripción técnica extendida opcional. */
  technicalDescription?: string;
  // Información comercial
  currency?: ProductCurrency;
  basePriceMXN: number | null; // null = Bajo cotización técnica
  promoPriceMXN?: number | null;
  promoValidUntil?: string;
  taxInclusion?: TaxInclusionMode;
  availabilityLabel?: string;
  manufacturingTime?: string;
  deliveryTime?: string;
  warranty?: string;
  commercialTerms?: string;
  leadTimeWeeks: number;
  unit: string;
  minOrderQty?: number;
  available: boolean;
  // Información técnica
  specs: string[];
  specGroups?: ProjectSpecGroup[];
  applications?: string[];
  features?: string[];
  functions?: string[];
  benefits?: string[];
  operatingConditions?: string[];
  installationRequirements?: string[];
  supplyScope?: string[];
  includedItems?: string[];
  excludedItems?: string[];
  warnings?: string[];
  documentation?: ProductDocumentItem[];
  faqs?: ProductFaqItem[];
  media?: ProjectMediaItem[];
  // Relaciones por ID persistente
  relatedServiceIds?: string[];
  relatedProjectIds?: string[];
  compatibleCatalogIds?: string[];
  accessoryCatalogIds?: string[];
  // Variantes y configurador
  variantAttributes?: ProductVariantAttributeDef[];
  variants?: ProductVariant[];
  configuration?: ProductConfigurationSchema;
  imageUrl: string;
}


// --- Taxonomía y fichas técnicas de servicios (V0.1.1) ---

export type ServicePublicationStatus = 'published' | 'draft' | 'archived';

export interface ServiceSubcategory {
  id: string;
  name: string;
  slug: string;
  order: number;
}

export interface ServiceCategoryItem {
  id: string;
  name: string;
  slug: string;
  description?: string;
  order: number;
  subcategories: ServiceSubcategory[];
}

export type TechnicalFieldType =
  | 'text'
  | 'textarea'
  | 'number'
  | 'select'
  | 'multiselect'
  | 'boolean'
  | 'dimension'
  | 'electrical'
  | 'date'
  | 'document';

export interface FieldValidationRules {
  min?: number;
  max?: number;
  minLength?: number;
  maxLength?: number;
  pattern?: string;
}

export type FieldConditionOperator = 'equals' | 'not_equals' | 'includes' | 'filled';

export interface FieldVisibilityCondition {
  fieldId: string;
  operator: FieldConditionOperator;
  value?: string | boolean;
}

export interface TechnicalFieldDefinition {
  id: string;
  label: string;
  description?: string;
  type: TechnicalFieldType;
  unit?: string;
  unitOptions?: string[];
  defaultValue?: string | number | boolean | string[];
  options?: string[];
  required: boolean;
  validations?: FieldValidationRules;
  order: number;
  condition?: FieldVisibilityCondition;
}

export interface QuantityWithUnitValue {
  value: string;
  unit: string;
}

export type TechnicalFieldValue =
  | string
  | number
  | boolean
  | string[]
  | QuantityWithUnitValue
  | undefined;

export type ServiceTechnicalResponses = Record<string, TechnicalFieldValue>;

export interface ServiceMediaItem {
  id: string;
  url: string;
  caption?: string;
  alt?: string;
}

export interface ServiceDocumentItem {
  id: string;
  label: string;
  url: string;
  format?: string;
}

export interface ServiceFaqItem {
  id: string;
  question: string;
  answer: string;
}

export interface ServiceItem {
  id: string;
  slug: string;
  index: string;
  title: string;
  /** Referencia persistente a ServiceCategoryItem.id */
  categoryId?: string;
  /** Referencia persistente a ServiceSubcategory.id */
  subcategoryId?: string;
  summary: string;
  technicalDescription?: string;
  problemsSolved?: string[];
  scope?: string[];
  applications?: string[];
  technologies?: string[];
  deliverables: string[];
  clientRequirements?: string[];
  exclusions?: string[];
  media?: ServiceMediaItem[];
  documentation?: ServiceDocumentItem[];
  relatedProjectIds?: string[];
  relatedCatalogIds?: string[];
  faqs?: ServiceFaqItem[];
  engagementModel?: string;
  typicalDuration: string;
  indicativeRateMXN: number;
  status?: ServicePublicationStatus;
  featured?: boolean;
  displayOrder?: number;
  customFields?: TechnicalFieldDefinition[];
}

export type GalleryCategory =
  | 'Planta y ensamble'
  | 'Diseño CAD'
  | 'Control eléctrico'
  | 'Manufactura';

export interface GalleryItem {
  id: string;
  title: string;
  category: GalleryCategory;
  caption: string;
  year: string;
  imageUrl: string;
}

export type QuoteStatus = 'Nueva' | 'En revisión' | 'Cotizada' | 'Cerrada';

/**
 * Referencia mínima persistida en borrador para un servicio.
 * La tarifa y el título vigentes se resuelven siempre desde content.services.
 */
export interface QuoteDraftServiceEntry {
  serviceId: string;
  priceSnapshotMXN?: number;
  titleSnapshot?: string;
  /** Parámetros técnicos no personales configurados para este servicio. */
  technicalResponses?: ServiceTechnicalResponses;
}

/**
 * Referencia mínima persistida en borrador para un producto del catálogo.
 * Nombre, SKU, disponibilidad y precio vigentes se resuelven siempre desde content.catalog.
 */
export interface QuoteDraftCartEntry {
  catalogId: string;
  /** Identificador de variante seleccionada (opcional). */
  variantId?: string;
  /** Clave única de línea cuando existen variantes/configuraciones distintas del mismo producto. */
  lineKey?: string;
  quantity: number;
  priceSnapshotMXN?: number | null;
  nameSnapshot?: string;
  skuSnapshot?: string;
  variantLabelSnapshot?: string;
  /** Parámetros técnicos no personales de configuración del producto. */
  configurationValues?: ProductConfigurationValues;
  /** Accesorios opcionales o requeridos vinculados a esta configuración. */
  selectedAccessoryIds?: string[];
  /** Marca si la configuración requiere revisión de ingeniería. */
  requiresEngineeringReview?: boolean;
}

export interface QuoteDraftStorageV3 {
  schemaVersion: 3;
  selectedServices: QuoteDraftServiceEntry[];
  cartItems: QuoteDraftCartEntry[];
  updatedAt: string;
}

export interface QuoteCartItem {
  catalogId: string;
  lineKey?: string;
  variantId?: string;
  variantLabel?: string;
  sku: string;
  name: string;
  quantity: number;
  unitPriceMXN: number | null;
  available: boolean;
  isRemoved: boolean;
  isUnpublished?: boolean;
  previousPriceMXN?: number | null;
  priceChanged: boolean;
  configurationValues?: ProductConfigurationValues;
  configurationSummary?: Array<{ label: string; value: string }>;
  selectedAccessoryIds?: string[];
  requiresEngineeringReview?: boolean;
  isPreliminaryEstimate?: boolean;
}

export interface QuoteSelectedService {
  serviceId: string;
  index: string;
  title: string;
  indicativeRateMXN: number;
  isRemoved: boolean;
  isUnpublished: boolean;
  previousPriceMXN?: number;
  priceChanged: boolean;
  technicalResponses: ServiceTechnicalResponses;
}

export type QuoteDraftIssueKind =
  | 'draft_migrated'
  | 'draft_invalid'
  | 'service_removed'
  | 'service_unpublished'
  | 'service_price_changed'
  | 'product_removed'
  | 'product_unpublished'
  | 'product_price_changed'
  | 'product_unavailable'
  | 'variant_removed'
  | 'configuration_option_removed'
  | 'configuration_rules_changed';

export interface QuoteDraftIssue {
  id: string;
  kind: QuoteDraftIssueKind;
  itemId?: string;
  message: string;
}

export interface QuoteRequest {
  id: string;
  createdAt: string;
  folio: string;
  clientName: string;
  company: string;
  email: string;
  phone: string;
  sector: string;
  urgency: 'Estándar (6–10 semanas)' | 'Prioritaria (3–5 semanas)' | 'Planeación trimestral';
  /** IDs estables de servicios seleccionados (fuente de verdad). */
  selectedServiceIds: string[];
  /** Copia de lectura para impresión/CSV de la sesión actual. */
  selectedServices: string[];
  /** Parámetros técnicos por servicio (etiquetas legibles para resumen). */
  technicalSummary?: Array<{
    serviceId: string;
    serviceTitle: string;
    parameters: Array<{ label: string; value: string }>;
  }>;
  cartItems: Array<{
    catalogId: string;
    variantId?: string;
    sku: string;
    name: string;
    quantity: number;
    unitPriceMXN: number | null;
    requiresEngineeringReview?: boolean;
    configurationSummary?: Array<{ label: string; value: string }>;
  }>;
  notes: string;
  /** Referencia opcional en memoria del proyecto origen al solicitar una solución similar. */
  sourceProject?: QuoteSourceProjectRef;
  estimatedTotalMXN: number;
  hasCustomPricingItems: boolean;
  status: QuoteStatus;
}

export interface CompanyInfo {
  legalName: string;
  shortName: string;
  tagline: string;
  heroTitle: string;
  heroSubtitle: string;
  email: string;
  phone: string;
  whatsapp: string;
  city: string;
  country: string;
  schedule: string;
  githubRepoHint: string;
  cloudflareHint: string;
  seoTitle: string;
  seoDescription: string;
  adminPin: string; // Optional simple local lock for presentation/UI
}

export interface SiteContent {
  schemaVersion?: number;
  company: CompanyInfo;
  serviceCategories?: ServiceCategoryItem[];
  services: ServiceItem[];
  projectCategories?: ProjectCategoryItem[];
  projects: ProjectItem[];
  catalogCategories?: CatalogCategoryNode[];
  catalogFamilies?: CatalogFamilyItem[];
  catalog: CatalogItem[];
  gallery: GalleryItem[];
  updatedAt: string;
}

export interface ContentValidationResult {
  errors: string[];
  warnings: string[];
}

export type PersistenceResult =
  | { ok: true }
  | { ok: false; error: string };
