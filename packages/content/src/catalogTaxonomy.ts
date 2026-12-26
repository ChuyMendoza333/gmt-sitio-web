import type {
  CatalogCategoryNode,
  CatalogFamilyItem,
  ConfigConditionOperator,
  ConfigParameterType,
  ConfigRuleSeverity,
  ConfigRuleType,
  ProductCommercialStatus,
  ProductModality,
  TaxInclusionMode,
} from '@gmt/core';

export { getProductMediaBasePath } from '@gmt/core';

export const DEFAULT_CATALOG_CATEGORIES: CatalogCategoryNode[] = [
  { id: 'cat-prod-tableros', name: 'Tableros eléctricos', slug: 'tableros-electricos', parentId: null, order: 1 },
  { id: 'cat-prod-arrancadores', name: 'Arrancadores de motores', slug: 'arrancadores-de-motores', parentId: null, order: 2 },
  { id: 'cat-prod-control-inteligente', name: 'Sistemas de control inteligente', slug: 'sistemas-de-control-inteligente', parentId: null, order: 3 },
  { id: 'cat-prod-controladores', name: 'Controladores industriales', slug: 'controladores-industriales', parentId: null, order: 4 },
  { id: 'cat-prod-modulos-electronicos', name: 'Módulos electrónicos', slug: 'modulos-electronicos', parentId: null, order: 5 },
  { id: 'cat-prod-instrumentacion', name: 'Instrumentación', slug: 'instrumentacion', parentId: null, order: 6 },
  { id: 'cat-prod-automatizacion', name: 'Sistemas de automatización', slug: 'sistemas-de-automatizacion', parentId: null, order: 7 },
  { id: 'cat-prod-maquinaria', name: 'Maquinaria industrial', slug: 'maquinaria-industrial', parentId: null, order: 8 },
  { id: 'cat-prod-mecatronicos', name: 'Sistemas mecatrónicos', slug: 'sistemas-mecatronicos', parentId: null, order: 9 },
  { id: 'cat-prod-accesorios', name: 'Accesorios y componentes', slug: 'accesorios-y-componentes', parentId: null, order: 10 },
];

export const DEFAULT_CATALOG_FAMILIES: CatalogFamilyItem[] = [];

export const PRODUCT_MODALITY_LABELS: Record<ProductModality, string> = {
  standard: 'Estándar',
  variant: 'Con variantes',
  configurable: 'Configurable',
  custom: 'Bajo pedido (ingeniería)',
};

export const PRODUCT_MODALITY_DESCRIPTIONS: Record<ProductModality, string> = {
  standard: 'Producto con especificaciones y referencia comercial establecida.',
  variant: 'Producto disponible en variantes predefinidas con atributos independientes.',
  configurable: 'Producto con parámetros y reglas declarativas seleccionables.',
  custom: 'Solución personalizada que requiere evaluación y cotización de ingeniería.',
};

export const PRODUCT_MODALITIES: ProductModality[] = [
  'standard',
  'variant',
  'configurable',
  'custom',
];

export const PRODUCT_COMMERCIAL_STATUS_LABELS: Record<ProductCommercialStatus, string> = {
  available: 'Disponible',
  on_request: 'Bajo pedido / cotización',
  temporary_unavailable: 'Temporalmente no disponible',
  preorder: 'Preventa',
  discontinued: 'Descontinuado',
};

export const PRODUCT_COMMERCIAL_STATUSES: ProductCommercialStatus[] = [
  'available',
  'on_request',
  'temporary_unavailable',
  'preorder',
  'discontinued',
];

export const TAX_INCLUSION_LABELS: Record<TaxInclusionMode, string> = {
  excluded: 'Precios antes de impuestos',
  included: 'Impuestos incluidos',
  unspecified: 'Impuestos por confirmar',
};

export const VARIANT_ATTRIBUTE_PRESETS: Array<{ name: string; unit?: string }> = [
  { name: 'Potencia', unit: 'HP' },
  { name: 'Tensión', unit: 'VCA' },
  { name: 'Número de fases' },
  { name: 'Corriente nominal', unit: 'A' },
  { name: 'Dimensiones', unit: 'mm' },
  { name: 'Material' },
  { name: 'Tipo de gabinete' },
  { name: 'Grado de protección' },
  { name: 'Tipo de comunicación' },
  { name: 'Funcionalidades' },
];

export const CONFIG_PARAMETER_TYPE_LABELS: Record<ConfigParameterType, string> = {
  text: 'Texto',
  number: 'Número',
  boolean: 'Booleano (Sí / No)',
  single_select: 'Selección única',
  multi_select: 'Selección múltiple',
  quantity_unit: 'Magnitud con unidad',
  quantity: 'Cantidad',
  product_ref: 'Referencia a producto',
  variant_ref: 'Referencia a variante',
};

export const CONFIG_CONDITION_OPERATOR_LABELS: Record<ConfigConditionOperator, string> = {
  eq: 'Igual a',
  neq: 'Diferente de',
  gt: 'Mayor que',
  lt: 'Menor que',
  gte: 'Mayor o igual que',
  lte: 'Menor o igual que',
  in: 'Pertenece a conjunto',
  not_in: 'No pertenece a conjunto',
  exists: 'Existe valor',
};

export const CONFIG_RULE_TYPE_LABELS: Record<ConfigRuleType, string> = {
  require_parameter: 'Requerir parámetro',
  show_parameter: 'Mostrar parámetro',
  hide_parameter: 'Ocultar parámetro',
  enable_option: 'Habilitar opción',
  disable_option: 'Deshabilitar opción',
  require_accessory: 'Requerir accesorio',
  exclude_combination: 'Excluir combinación',
  show_warning: 'Mostrar advertencia',
  request_engineering_review: 'Solicitar revisión de ingeniería',
  apply_commercial_adjustment: 'Aplicar ajuste comercial',
};

export const CONFIG_RULE_SEVERITY_LABELS: Record<ConfigRuleSeverity, string> = {
  error: 'Error de configuración',
  warning: 'Advertencia técnica',
  info: 'Información',
  engineering_review: 'Revisión de ingeniería requerida',
};

export const PRODUCT_SPEC_GROUP_PRESETS: string[] = [
  'Características mecánicas',
  'Características eléctricas',
  'Sistemas de control',
  'Dimensiones y montaje',
  'Condiciones ambientales',
  'Comunicaciones y protocolos',
  'Materiales y acabados',
];
