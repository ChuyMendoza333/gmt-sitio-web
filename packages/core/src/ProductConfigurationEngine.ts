import type {
  AuthorizedDiscount,
  CatalogItem,
  ConfigCommercialAdjustment,
  ConfigConditionNode,
  ConfigParameterDefinition,
  ConfigParameterOption,
  ConfigParameterValue,
  ConfigRuleSeverity,
  ProductConfigurationSchema,
  ProductConfigurationValues,
  ProductCurrency,
  ProductVariant,
  QuantityWithUnitValue,
  ServiceItem,
} from './types/site';
import {
  applyPercentMinor,
  fromMinorUnits,
  isPromoDateValid,
  isValidNonNegativePrice,
  multiplyMinor,
  sumMinor,
  toMinorUnits,
} from './money';
import {
  detectCircularDependencies,
  extractFiniteNumber,
  isQuantityWithUnit,
  isRawValuePresent,
  isValueFilled,
  validateNumericConstraints,
  validateRegexPattern,
  validateSelectedOptions,
  validateTextConstraints,
  validateUnitAllowed,
} from './validationCore';

export const RULE_PRIORITY_ORDER = [
  'visibility',
  'option_availability',
  'requirement',
  'exclusion',
  'accessory',
  'diagnostics',
  'commercial_adjustment',
] as const;

export const COMMERCIAL_CALCULATION_ORDER = [
  'base_or_variant_or_promo',
  'quantity_tier',
  'option_fixed_adjustments',
  'option_percent_adjustments',
  'rule_adjustments',
  'multiply_quantity',
  'accessories',
  'services',
  'authorized_discount',
  'final_total',
] as const;

export interface ConfigDiagnosticMessage {
  id: string;
  ruleId?: string;
  parameterId?: string;
  severity: ConfigRuleSeverity;
  message: string;
  isConflict?: boolean;
}

export interface EvaluatedParameterState {
  definition: ConfigParameterDefinition;
  visible: boolean;
  enabled: boolean;
  required: boolean;
  effectiveValue: ConfigParameterValue;
  disabledOptionValues: string[];
  error?: string;
}

export interface EvaluatedConfigurationResult {
  parametersById: Record<string, EvaluatedParameterState>;
  orderedParameters: EvaluatedParameterState[];
  messages: ConfigDiagnosticMessage[];
  errors: ConfigDiagnosticMessage[];
  warnings: ConfigDiagnosticMessage[];
  infos: ConfigDiagnosticMessage[];
  engineeringReviews: ConfigDiagnosticMessage[];
  conflicts: ConfigDiagnosticMessage[];
  requiredAccessoryIds: string[];
  commercialAdjustments: ConfigCommercialAdjustment[];
  isValid: boolean;
  hasConflictingRules: boolean;
  requiresEngineeringReview: boolean;
  isTechnicallyCertified: false;
}

export interface SchemaValidationReport {
  errors: string[];
  warnings: string[];
  circularDependencies: string[];
  brokenReferences: string[];
}

export interface CommercialLineItem {
  id: string;
  label: string;
  kind:
    | 'base'
    | 'option_fixed'
    | 'option_percent'
    | 'rule_fixed'
    | 'rule_percent'
    | 'accessory'
    | 'service'
    | 'discount';
  unitAmount: number | null;
  unitAmountMinor: number | null;
  quantity: number;
  subtotal: number | null;
  subtotalMinor: number | null;
}

export interface CommercialEstimateInput {
  product: CatalogItem;
  variant?: ProductVariant | null;
  schema?: ProductConfigurationSchema;
  values: ProductConfigurationValues;
  quantity: number;
  selectedAccessoryIds?: string[];
  selectedServiceIds?: string[];
  discountCode?: string;
  catalog: CatalogItem[];
  services: ServiceItem[];
  evaluation: EvaluatedConfigurationResult;
  referenceDate?: string | Date;
}

export interface CommercialEstimateResult {
  currency: ProductCurrency;
  mode: 'priced' | 'request_quote';
  displayLabel: string;
  unitPrice: number | null;
  unitPriceMinor: number | null;
  quantity: number;
  subtotal: number | null;
  subtotalMinor: number | null;
  discountTotal: number;
  discountTotalMinor: number;
  accessoriesTotal: number;
  accessoriesTotalMinor: number;
  servicesTotal: number;
  servicesTotalMinor: number;
  total: number | null;
  totalMinor: number | null;
  hasUnpricedItems: boolean;
  hasCurrencyMismatch: boolean;
  invalidPriceReasons: string[];
  lines: CommercialLineItem[];
  isPreliminary: boolean;
  isDefinitivePrice: boolean;
  requiresEngineeringReview: boolean;
  appliedDiscount?: AuthorizedDiscount;
  missingPriceReasons: string[];
}

function cloneConfigValue(value: ConfigParameterValue): ConfigParameterValue {
  if (Array.isArray(value)) return [...value];
  if (isQuantityWithUnit(value)) return { value: value.value, unit: value.unit };
  return value;
}

function normalizeComparableString(val: ConfigParameterValue): string {
  if (val === undefined || val === null) return '';
  if (typeof val === 'boolean') return val ? 'true' : 'false';
  if (typeof val === 'number') return Number.isFinite(val) ? String(val) : '';
  if (Array.isArray(val)) return val.join(',');
  if (isQuantityWithUnit(val)) return String(val.value ?? '').trim();
  return String(val).trim();
}

function extractStrictExpectedNumber(expected: unknown): number | null {
  if (typeof expected === 'number') return Number.isFinite(expected) ? expected : null;
  if (typeof expected === 'string' && expected.trim() !== '') {
    const parsed = Number(expected.trim());
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

function valuesEqual(actual: ConfigParameterValue, expected: unknown): boolean {
  if (actual === undefined || actual === null) {
    return false;
  }
  if (typeof actual === 'number' && !Number.isFinite(actual)) {
    return false;
  }
  if (typeof actual === 'boolean') {
    if (typeof expected === 'boolean') return actual === expected;
    if (expected === 'true') return actual === true;
    if (expected === 'false') return actual === false;
    return false;
  }
  const actualNum = extractFiniteNumber(actual);
  const expectedNum = extractStrictExpectedNumber(expected);
  if (actualNum !== null && expectedNum !== null) {
    return actualNum === expectedNum;
  }
  if (Array.isArray(actual)) {
    return actual.includes(String(expected ?? ''));
  }
  const normActual = normalizeComparableString(actual);
  const normExpected = String(expected ?? '').trim();
  if (normActual === '' && normExpected === '') return false;
  return normActual === normExpected;
}

function valueInSet(actual: ConfigParameterValue, expectedSet: unknown): boolean {
  if (!Array.isArray(expectedSet)) {
    return valuesEqual(actual, expectedSet);
  }
  if (Array.isArray(actual)) {
    return actual.some((item) => expectedSet.some((exp) => String(exp) === item));
  }
  return expectedSet.some((exp) => valuesEqual(actual, exp));
}

export function evaluateCondition(
  node: ConfigConditionNode | undefined,
  values: ProductConfigurationValues
): boolean {
  if (!node) return true;

  if (node.kind === 'group') {
    if (!Array.isArray(node.conditions) || node.conditions.length === 0) return false;
    if (node.combinator === 'AND') {
      return node.conditions.every((child) => evaluateCondition(child, values));
    }
    return node.conditions.some((child) => evaluateCondition(child, values));
  }

  const actual = values[node.parameterId];

  switch (node.operator) {
    case 'exists':
      return isValueFilled(actual);
    case 'eq':
      return valuesEqual(actual, node.value);
    case 'neq':
      return isValueFilled(actual) && !valuesEqual(actual, node.value);
    case 'gt': {
      const a = extractFiniteNumber(actual);
      const b = extractStrictExpectedNumber(node.value);
      return a !== null && b !== null && a > b;
    }
    case 'lt': {
      const a = extractFiniteNumber(actual);
      const b = extractStrictExpectedNumber(node.value);
      return a !== null && b !== null && a < b;
    }
    case 'gte': {
      const a = extractFiniteNumber(actual);
      const b = extractStrictExpectedNumber(node.value);
      return a !== null && b !== null && a >= b;
    }
    case 'lte': {
      const a = extractFiniteNumber(actual);
      const b = extractStrictExpectedNumber(node.value);
      return a !== null && b !== null && a <= b;
    }
    case 'in':
      return valueInSet(actual, node.value);
    case 'not_in':
      return isValueFilled(actual) && !valueInSet(actual, node.value);
    default:
      return false;
  }
}

export function collectConditionParameterIds(node: ConfigConditionNode | undefined): string[] {
  if (!node) return [];
  if (node.kind === 'leaf') return node.parameterId ? [node.parameterId] : [];
  const ids: string[] = [];
  for (const child of node.conditions ?? []) {
    ids.push(...collectConditionParameterIds(child));
  }
  return ids;
}

export function getEffectiveParameterValue(
  param: ConfigParameterDefinition,
  values: ProductConfigurationValues
): ConfigParameterValue {
  if (param.id in values && values[param.id] !== undefined) {
    return cloneConfigValue(values[param.id]);
  }
  if (param.type === 'quantity_unit') {
    const unit = param.unit || param.unitOptions?.[0] || '';
    if (isQuantityWithUnit(param.defaultValue)) {
      return { value: param.defaultValue.value, unit: param.defaultValue.unit || unit };
    }
    return {
      value:
        param.defaultValue !== undefined && !Array.isArray(param.defaultValue)
          ? String(param.defaultValue)
          : '',
      unit,
    } satisfies QuantityWithUnitValue;
  }
  return cloneConfigValue(param.defaultValue);
}

export function formatParameterValue(
  param: ConfigParameterDefinition,
  value: ConfigParameterValue,
  context?: { catalog?: CatalogItem[] }
): string {
  if (!isValueFilled(value)) return '';
  if (typeof value === 'boolean') return value ? 'Sí' : 'No';
  if (Array.isArray(value)) {
    return value
      .map((val) => param.options?.find((o) => o.value === val)?.label || val)
      .join(', ');
  }
  if (isQuantityWithUnit(value)) {
    return `${value.value.trim()} ${value.unit || param.unit || ''}`.trim();
  }
  if (param.type === 'single_select') {
    const opt = param.options?.find((o) => o.value === String(value));
    if (opt) return opt.label;
  }
  if (param.type === 'product_ref' && context?.catalog) {
    const prod = context.catalog.find((c) => c.id === String(value));
    if (prod) return `${prod.name} (${prod.sku})`;
  }
  if (param.type === 'variant_ref' && context?.catalog) {
    for (const prod of context.catalog) {
      const variant = prod.variants?.find((v) => v.id === String(value));
      if (variant) return `${variant.name} (${variant.sku})`;
    }
  }
  const str = String(value).trim();
  if (param.unit && (param.type === 'number' || param.type === 'quantity')) {
    return `${str} ${param.unit}`;
  }
  return str;
}

export function validateConfigurationSchema(
  schema: ProductConfigurationSchema,
  catalog: CatalogItem[] = []
): SchemaValidationReport {
  const errors: string[] = [];
  const warnings: string[] = [];
  const brokenReferences: string[] = [];

  const paramMap = new Map<string, ConfigParameterDefinition>();
  for (const param of schema.parameters) {
    if (!param.id.trim()) {
      errors.push('Todos los parámetros de configuración deben tener un identificador.');
      continue;
    }
    if (paramMap.has(param.id)) {
      errors.push(`ID de parámetro duplicado ("${param.id}").`);
    } else {
      paramMap.set(param.id, param);
    }
    if (!param.name.trim()) {
      errors.push(`El parámetro "${param.id}" no tiene nombre.`);
    }
    if (param.type === 'single_select' || param.type === 'multi_select') {
      const seenOptValues = new Set<string>();
      for (const opt of param.options ?? []) {
        if (seenOptValues.has(opt.value)) {
          errors.push(`Valor de opción duplicado ("${opt.value}") en el parámetro "${param.name || param.id}".`);
        }
        seenOptValues.add(opt.value);
      }
      if ((param.options?.length ?? 0) === 0) {
        warnings.push(`El parámetro de selección "${param.name || param.id}" no tiene opciones definidas.`);
      }
    }
    if (param.constraints) {
      const c = param.constraints;
      if (c.min !== undefined && c.max !== undefined && c.min > c.max) {
        errors.push(`Rango numérico inválido en "${param.name || param.id}": min > max.`);
      }
      if (c.minLength !== undefined && c.maxLength !== undefined && c.minLength > c.maxLength) {
        errors.push(`Rango de longitud inválido en "${param.name || param.id}": minLength > maxLength.`);
      }
      if (c.pattern) {
        const rx = validateRegexPattern(c.pattern);
        if (!rx.valid) {
          errors.push(`Expresión regular inválida en "${param.name || param.id}": ${rx.error}`);
        }
      }
    }
    if (
      param.type === 'quantity_unit' &&
      param.defaultValue !== undefined &&
      isQuantityWithUnit(param.defaultValue)
    ) {
      const allowed = param.unitOptions?.length ? param.unitOptions : param.unit ? [param.unit] : undefined;
      const uErr = validateUnitAllowed(param.defaultValue.unit, allowed, param.name || param.id);
      if (uErr) warnings.push(uErr);
    }
    if (
      (param.type === 'single_select' || param.type === 'multi_select') &&
      param.defaultValue !== undefined &&
      isRawValuePresent(param.defaultValue)
    ) {
      const allowed = (param.options ?? []).map((o) => o.value);
      const oErr = validateSelectedOptions(
        param.defaultValue,
        allowed,
        param.type === 'multi_select',
        param.name || param.id
      );
      if (oErr) warnings.push(`Valor inicial inválido: ${oErr}`);
    }
  }

  const graph = new Map<string, Set<string>>();
  const addEdge = (from: string, to: string) => {
    if (!graph.has(from)) graph.set(from, new Set());
    graph.get(from)!.add(to);
  };

  for (const param of schema.parameters) {
    const visDeps = collectConditionParameterIds(param.visibilityCondition);
    const enDeps = collectConditionParameterIds(param.enabledCondition);
    for (const dep of [...visDeps, ...enDeps]) {
      if (!paramMap.has(dep)) {
        const msg = `El parámetro "${param.name || param.id}" referencia un parámetro inexistente ("${dep}").`;
        brokenReferences.push(msg);
        errors.push(msg);
      } else {
        addEdge(param.id, dep);
      }
    }
  }

  const catalogIds = new Set(catalog.map((c) => c.id));
  const seenRuleIds = new Set<string>();
  for (const rule of schema.rules) {
    if (seenRuleIds.has(rule.id)) {
      errors.push(`ID de regla duplicado ("${rule.id}").`);
    }
    seenRuleIds.add(rule.id);

    const condDeps = collectConditionParameterIds(rule.condition);
    if (condDeps.length === 0) {
      warnings.push(`La regla "${rule.name || rule.id}" no tiene condiciones válidas.`);
    }
    for (const dep of condDeps) {
      if (!paramMap.has(dep)) {
        const msg = `La regla "${rule.name || rule.id}" evalúa un parámetro inexistente ("${dep}").`;
        brokenReferences.push(msg);
        errors.push(msg);
      }
    }

    if (
      (rule.type === 'require_parameter' ||
        rule.type === 'show_parameter' ||
        rule.type === 'hide_parameter' ||
        rule.type === 'enable_option' ||
        rule.type === 'disable_option') &&
      rule.targetParameterId
    ) {
      const targetParam = paramMap.get(rule.targetParameterId);
      if (!targetParam) {
        const msg = `La regla "${rule.name || rule.id}" apunta a un parámetro inexistente ("${rule.targetParameterId}").`;
        brokenReferences.push(msg);
        errors.push(msg);
      } else {
        if (
          rule.type === 'show_parameter' ||
          rule.type === 'hide_parameter' ||
          rule.type === 'enable_option' ||
          rule.type === 'disable_option'
        ) {
          for (const dep of condDeps) {
            if (paramMap.has(dep)) addEdge(rule.targetParameterId, dep);
          }
        }
        if (
          (rule.type === 'enable_option' || rule.type === 'disable_option') &&
          targetParam.options &&
          rule.targetOptionValues
        ) {
          const validOpts = new Set(targetParam.options.map((o) => o.value));
          for (const optVal of rule.targetOptionValues) {
            if (!validOpts.has(optVal)) {
              const msg = `La regla "${rule.name || rule.id}" referencia una opción inexistente ("${optVal}") en "${targetParam.name || targetParam.id}".`;
              brokenReferences.push(msg);
              errors.push(msg);
            }
          }
        }
      }
    }

    if (rule.type === 'require_accessory' && rule.targetAccessoryCatalogId) {
      if (catalog.length > 0 && !catalogIds.has(rule.targetAccessoryCatalogId)) {
        const msg = `La regla "${rule.name || rule.id}" requiere un accesorio inexistente ("${rule.targetAccessoryCatalogId}").`;
        brokenReferences.push(msg);
        warnings.push(msg);
      }
    }

    if (rule.type === 'apply_commercial_adjustment' && !rule.commercialAdjustment) {
      warnings.push(`La regla comercial "${rule.name || rule.id}" no tiene ajuste definido.`);
    }
  }

  const circularDependencies = detectCircularDependencies(graph);
  errors.push(...circularDependencies);

  return { errors, warnings, circularDependencies, brokenReferences };
}

function buildDefaultValuesMap(
  schema: ProductConfigurationSchema,
  values: ProductConfigurationValues
): ProductConfigurationValues {
  const effective: ProductConfigurationValues = {};
  for (const param of schema.parameters) {
    effective[param.id] = getEffectiveParameterValue(param, values);
  }
  return effective;
}

export function evaluateConfiguration(
  schema: ProductConfigurationSchema,
  rawValues: ProductConfigurationValues
): EvaluatedConfigurationResult {
  const orderedDefs = [...schema.parameters].sort((a, b) => {
    const diff = a.order - b.order;
    if (diff !== 0) return diff;
    return a.id.localeCompare(b.id);
  });
  const orderedRules = [...schema.rules]
    .filter((r) => r.enabled)
    .sort((a, b) => {
      const diff = a.order - b.order;
      if (diff !== 0) return diff;
      return a.id.localeCompare(b.id);
    });

  const effectiveValues = buildDefaultValuesMap(schema, rawValues);
  const parametersById: Record<string, EvaluatedParameterState> = {};

  for (const def of orderedDefs) {
    const visible = def.visibilityCondition
      ? evaluateCondition(def.visibilityCondition, effectiveValues)
      : true;
    const enabled = def.enabledCondition
      ? evaluateCondition(def.enabledCondition, effectiveValues)
      : true;
    parametersById[def.id] = {
      definition: def,
      visible,
      enabled,
      required: def.required,
      effectiveValue: cloneConfigValue(effectiveValues[def.id]),
      disabledOptionValues: [],
    };
  }

  const messages: ConfigDiagnosticMessage[] = [];
  const conflicts: ConfigDiagnosticMessage[] = [];
  const requiredAccessoryIds = new Set<string>();
  const commercialAdjustments: ConfigCommercialAdjustment[] = [];
  let requiresEngineeringReview = Boolean(schema.alwaysRequiresEngineeringReview);

  const pushMessage = (msg: ConfigDiagnosticMessage) => {
    messages.push(msg);
    if (msg.isConflict) {
      conflicts.push(msg);
    }
  };

  const matchedRules = orderedRules.filter((rule) =>
    evaluateCondition(rule.condition, effectiveValues)
  );

  // Fase 1: Visibilidad
  const shownBy = new Map<string, string[]>();
  const hiddenBy = new Map<string, string[]>();
  for (const rule of matchedRules) {
    if (!rule.targetParameterId || !parametersById[rule.targetParameterId]) continue;
    if (rule.type === 'show_parameter') {
      parametersById[rule.targetParameterId].visible = true;
      shownBy.set(rule.targetParameterId, [...(shownBy.get(rule.targetParameterId) ?? []), rule.id]);
    } else if (rule.type === 'hide_parameter') {
      parametersById[rule.targetParameterId].visible = false;
      hiddenBy.set(rule.targetParameterId, [...(hiddenBy.get(rule.targetParameterId) ?? []), rule.id]);
    }
  }
  for (const [paramId, showRules] of shownBy.entries()) {
    const hideRules = hiddenBy.get(paramId);
    if (hideRules && hideRules.length > 0) {
      pushMessage({
        id: `conflict-vis-${paramId}`,
        parameterId: paramId,
        severity: 'error',
        isConflict: true,
        message: `Conflicto de reglas en "${parametersById[paramId].definition.name}": reglas simultáneas intentan mostrar (${showRules.join(', ')}) y ocultar (${hideRules.join(', ')}) el mismo parámetro.`,
      });
    }
  }

  // Fase 2: Disponibilidad de opciones
  const disabledOptRules = new Map<string, Map<string, string[]>>();
  const enabledOptRules = new Map<string, Map<string, string[]>>();

  const recordOptRule = (
    bucket: Map<string, Map<string, string[]>>,
    paramId: string,
    optVal: string,
    ruleId: string
  ) => {
    if (!bucket.has(paramId)) bucket.set(paramId, new Map());
    const inner = bucket.get(paramId)!;
    inner.set(optVal, [...(inner.get(optVal) ?? []), ruleId]);
  };

  for (const rule of matchedRules) {
    if (!rule.targetParameterId || !parametersById[rule.targetParameterId]) continue;
    const target = parametersById[rule.targetParameterId];
    if (rule.type === 'disable_option') {
      for (const optVal of rule.targetOptionValues ?? []) {
        recordOptRule(disabledOptRules, rule.targetParameterId, optVal, rule.id);
        if (!target.disabledOptionValues.includes(optVal)) {
          target.disabledOptionValues.push(optVal);
        }
      }
    } else if (rule.type === 'enable_option') {
      for (const optVal of rule.targetOptionValues ?? []) {
        recordOptRule(enabledOptRules, rule.targetParameterId, optVal, rule.id);
      }
      const toEnable = new Set(rule.targetOptionValues ?? []);
      target.disabledOptionValues = target.disabledOptionValues.filter((v) => !toEnable.has(v));
    }
  }

  for (const [paramId, optMap] of disabledOptRules.entries()) {
    const enMap = enabledOptRules.get(paramId);
    if (!enMap) continue;
    for (const [optVal, disIds] of optMap.entries()) {
      const enIds = enMap.get(optVal);
      if (enIds && enIds.length > 0) {
        pushMessage({
          id: `conflict-opt-${paramId}-${optVal}`,
          parameterId: paramId,
          severity: 'error',
          isConflict: true,
          message: `Conflicto de reglas en "${parametersById[paramId].definition.name}" para la opción "${optVal}": reglas simultáneas la deshabilitan (${disIds.join(', ')}) y la habilitan (${enIds.join(', ')}).`,
        });
      }
    }
  }

  for (const rule of matchedRules) {
    if (rule.type !== 'disable_option') continue;
    if (!rule.targetParameterId || !parametersById[rule.targetParameterId]) continue;
    const target = parametersById[rule.targetParameterId];
    const currentVal = target.effectiveValue;
    const affected = (rule.targetOptionValues ?? []).filter((optVal) =>
      target.disabledOptionValues.includes(optVal)
    );
    const isSelected = Array.isArray(currentVal)
      ? currentVal.some((v) => affected.includes(v))
      : currentVal !== undefined && affected.includes(String(currentVal));
    if (isSelected) {
      pushMessage({
        id: `msg-${rule.id}`,
        ruleId: rule.id,
        parameterId: rule.targetParameterId,
        severity: rule.severity ?? 'error',
        message:
          rule.message?.trim() ||
          `Una opción seleccionada en "${target.definition.name}" no está habilitada para esta combinación.`,
      });
    }
  }

  // Fase 3: Requerimientos
  for (const rule of matchedRules) {
    if (rule.type !== 'require_parameter') continue;
    if (!rule.targetParameterId || !parametersById[rule.targetParameterId]) continue;
    const target = parametersById[rule.targetParameterId];
    target.required = true;
    const hideRules = hiddenBy.get(rule.targetParameterId);
    if (hideRules && hideRules.length > 0) {
      pushMessage({
        id: `conflict-req-hide-${rule.targetParameterId}-${rule.id}`,
        ruleId: rule.id,
        parameterId: rule.targetParameterId,
        severity: 'error',
        isConflict: true,
        message: `Conflicto de reglas en "${target.definition.name}": la regla "${rule.name}" lo exige como obligatorio mientras está oculto por (${hideRules.join(', ')}).`,
      });
    } else if (!isValueFilled(effectiveValues[rule.targetParameterId]) && rule.message) {
      pushMessage({
        id: `msg-${rule.id}`,
        ruleId: rule.id,
        parameterId: rule.targetParameterId,
        severity: rule.severity ?? 'info',
        message: rule.message.trim(),
      });
    }
  }

  // Fases 4, 5, 6 y 7
  for (const rule of matchedRules) {
    switch (rule.type) {
      case 'exclude_combination':
        pushMessage({
          id: `msg-${rule.id}`,
          ruleId: rule.id,
          parameterId: rule.targetParameterId,
          severity: rule.severity ?? 'error',
          message:
            rule.message?.trim() ||
            `La combinación seleccionada no está permitida (${rule.name}).`,
        });
        break;
      case 'require_accessory':
        if (rule.targetAccessoryCatalogId) {
          requiredAccessoryIds.add(rule.targetAccessoryCatalogId);
          pushMessage({
            id: `msg-${rule.id}`,
            ruleId: rule.id,
            parameterId: rule.targetParameterId,
            severity: rule.severity ?? 'info',
            message:
              rule.message?.trim() || 'Esta configuración requiere un accesorio adicional.',
          });
        }
        break;
      case 'show_warning':
        pushMessage({
          id: `msg-${rule.id}`,
          ruleId: rule.id,
          parameterId: rule.targetParameterId,
          severity: rule.severity ?? 'warning',
          message: rule.message?.trim() || rule.name,
        });
        break;
      case 'request_engineering_review':
        requiresEngineeringReview = true;
        pushMessage({
          id: `msg-${rule.id}`,
          ruleId: rule.id,
          parameterId: rule.targetParameterId,
          severity: 'engineering_review',
          message:
            rule.message?.trim() ||
            `La configuración requiere revisión de ingeniería (${rule.name}).`,
        });
        break;
      case 'apply_commercial_adjustment':
        if (rule.commercialAdjustment) {
          commercialAdjustments.push({ ...rule.commercialAdjustment });
        }
        break;
      default:
        break;
    }
  }

  for (const def of orderedDefs) {
    const state = parametersById[def.id];
    if (!state.visible || !def.options) continue;
    const val = state.effectiveValue;
    const selectedOpts: ConfigParameterOption[] = [];
    if (Array.isArray(val)) {
      for (const v of val) {
        const match = def.options.find((o) => o.value === v);
        if (match) selectedOpts.push(match);
      }
    } else if (typeof val === 'string' && val !== '') {
      const match = def.options.find((o) => o.value === val);
      if (match) selectedOpts.push(match);
    }
    for (const opt of selectedOpts) {
      if (opt.requiresEngineeringReview) {
        requiresEngineeringReview = true;
      }
    }
  }

  const orderedParameters: EvaluatedParameterState[] = orderedDefs.map((def) => {
    const state = parametersById[def.id];
    if (!state.visible || !state.enabled) return state;

    const val = state.effectiveValue;
    const present = isRawValuePresent(val);
    const filled = isValueFilled(val);

    if (state.required && !present) {
      const msg = `El parámetro "${def.name}" es obligatorio.`;
      state.error = msg;
      pushMessage({
        id: `err-req-${def.id}`,
        parameterId: def.id,
        severity: 'error',
        message: msg,
      });
      return state;
    }

    if (!present) return state;

    if (def.type === 'number' || def.type === 'quantity' || def.type === 'quantity_unit') {
      const numErr = validateNumericConstraints(val, def.name, def.constraints);
      if (numErr) {
        state.error = numErr;
        pushMessage({
          id: `err-num-${def.id}`,
          parameterId: def.id,
          severity: 'error',
          message: numErr,
        });
        return state;
      }
      if (def.type === 'quantity_unit' && isQuantityWithUnit(val)) {
        const allowedUnits = def.unitOptions?.length ? def.unitOptions : def.unit ? [def.unit] : undefined;
        const unitErr = validateUnitAllowed(val.unit, allowedUnits, def.name);
        if (unitErr) {
          state.error = unitErr;
          pushMessage({
            id: `err-unit-${def.id}`,
            parameterId: def.id,
            severity: 'error',
            message: unitErr,
          });
        }
      }
      return state;
    }

    if (def.type === 'boolean') {
      if (typeof val !== 'boolean') {
        const msg = `El parámetro "${def.name}" requiere un valor booleano (Sí / No).`;
        state.error = msg;
        pushMessage({ id: `err-bool-${def.id}`, parameterId: def.id, severity: 'error', message: msg });
      }
      return state;
    }

    if (def.type === 'single_select' || def.type === 'multi_select') {
      const allowedValues = (def.options ?? []).map((o) => o.value);
      const optErr = validateSelectedOptions(
        val,
        allowedValues,
        def.type === 'multi_select',
        def.name
      );
      if (optErr) {
        state.error = optErr;
        pushMessage({ id: `err-opt-${def.id}`, parameterId: def.id, severity: 'error', message: optErr });
      }
      return state;
    }

    if (def.type === 'text') {
      if (!filled && state.required) {
        const msg = `El parámetro "${def.name}" es obligatorio.`;
        state.error = msg;
        pushMessage({ id: `err-req-${def.id}`, parameterId: def.id, severity: 'error', message: msg });
        return state;
      }
      const txtErr = validateTextConstraints(val, def.name, def.constraints);
      if (txtErr) {
        state.error = txtErr;
        pushMessage({ id: `err-txt-${def.id}`, parameterId: def.id, severity: 'error', message: txtErr });
      }
      return state;
    }

    return state;
  });

  const errors = messages.filter((m) => m.severity === 'error');
  const warnings = messages.filter((m) => m.severity === 'warning');
  const infos = messages.filter((m) => m.severity === 'info');
  const engineeringReviews = messages.filter((m) => m.severity === 'engineering_review');

  return {
    parametersById,
    orderedParameters,
    messages,
    errors,
    warnings,
    infos,
    engineeringReviews,
    conflicts,
    requiredAccessoryIds: Array.from(requiredAccessoryIds),
    commercialAdjustments,
    isValid: errors.length === 0 && conflicts.length === 0,
    hasConflictingRules: conflicts.length > 0,
    requiresEngineeringReview,
    isTechnicallyCertified: false,
  };
}

export function calculateCommercialEstimate(
  input: CommercialEstimateInput
): CommercialEstimateResult {
  const {
    product,
    variant,
    schema,
    quantity,
    catalog,
    services,
    evaluation,
    discountCode,
    referenceDate,
  } = input;

  const currency: ProductCurrency = product.currency ?? 'MXN';
  const safeQty = Math.max(1, Math.floor(Number.isFinite(quantity) ? quantity : 1));
  const missingPriceReasons: string[] = [];
  const invalidPriceReasons: string[] = [];
  const lines: CommercialLineItem[] = [];
  const pricing = schema?.pricing;
  const useBase = pricing ? pricing.useBasePrice : true;

  let baseUnitMinor: number | null = null;
  if (useBase) {
    let rawCandidate: number | null | undefined;
    let sourceLabel = 'El producto base';

    if (variant && variant.priceMXN !== undefined) {
      rawCandidate = variant.priceMXN;
      sourceLabel = `La variante "${variant.name}"`;
    } else if (
      product.promoPriceMXN !== undefined &&
      product.promoPriceMXN !== null &&
      isPromoDateValid(product.promoValidUntil, referenceDate)
    ) {
      if (isValidNonNegativePrice(product.promoPriceMXN)) {
        rawCandidate = product.promoPriceMXN;
        sourceLabel = 'El precio promocional';
      } else {
        invalidPriceReasons.push('El precio promocional del producto es inválido (negativo o no finito).');
        rawCandidate = product.basePriceMXN;
      }
    } else {
      rawCandidate = product.basePriceMXN;
    }

    if (rawCandidate === null || rawCandidate === undefined) {
      baseUnitMinor = null;
      missingPriceReasons.push(`${sourceLabel} no tiene precio establecido.`);
    } else if (!isValidNonNegativePrice(rawCandidate)) {
      baseUnitMinor = null;
      invalidPriceReasons.push(`${sourceLabel} tiene un precio inválido (negativo o no finito).`);
      missingPriceReasons.push(`${sourceLabel} requiere revisión de precio.`);
    } else {
      baseUnitMinor = toMinorUnits(rawCandidate);
    }

    if (pricing?.quantityTiers && pricing.quantityTiers.length > 0) {
      const matchedTier = [...pricing.quantityTiers]
        .sort((a, b) => b.minQty - a.minQty)
        .find((tier) => safeQty >= tier.minQty && (tier.maxQty === undefined || safeQty <= tier.maxQty));
      if (matchedTier) {
        if (isValidNonNegativePrice(matchedTier.unitPrice)) {
          baseUnitMinor = toMinorUnits(matchedTier.unitPrice);
        } else {
          invalidPriceReasons.push(`El escalón por cantidad (desde ${matchedTier.minQty}) tiene un precio inválido.`);
        }
      }
    }
  } else {
    baseUnitMinor = 0;
  }

  if (baseUnitMinor !== null && useBase) {
    lines.push({
      id: 'line-base',
      label: variant ? `${product.name} — ${variant.name}` : product.name,
      kind: 'base',
      unitAmount: fromMinorUnits(baseUnitMinor),
      unitAmountMinor: baseUnitMinor,
      quantity: safeQty,
      subtotal: fromMinorUnits(multiplyMinor(baseUnitMinor, safeQty)),
      subtotalMinor: multiplyMinor(baseUnitMinor, safeQty),
    });
  }

  let unitFixedMinor = 0;
  let unitPercentMinor = 0;

  if (schema) {
    for (const pState of evaluation.orderedParameters) {
      if (!pState.visible || !pState.definition.options) continue;
      const val = pState.effectiveValue;
      const selectedValues = Array.isArray(val)
        ? val
        : typeof val === 'string' && val !== ''
          ? [val]
          : [];
      for (const optVal of selectedValues) {
        const opt = pState.definition.options.find((o) => o.value === optVal);
        if (!opt) continue;
        if (opt.fixedAdjustment !== undefined && opt.fixedAdjustment !== 0) {
          if (!Number.isFinite(opt.fixedAdjustment)) {
            invalidPriceReasons.push(`Ajuste fijo no finito en la opción "${opt.label}".`);
          } else {
            const adjMinor = toMinorUnits(opt.fixedAdjustment) ?? 0;
            unitFixedMinor += adjMinor;
            const subMinor = multiplyMinor(adjMinor, safeQty);
            lines.push({
              id: `opt-fix-${pState.definition.id}-${opt.id}`,
              label: `${pState.definition.name}: ${opt.label}`,
              kind: 'option_fixed',
              unitAmount: fromMinorUnits(adjMinor),
              unitAmountMinor: adjMinor,
              quantity: safeQty,
              subtotal: fromMinorUnits(subMinor),
              subtotalMinor: subMinor,
            });
          }
        }
        if (opt.percentAdjustment !== undefined && opt.percentAdjustment !== 0) {
          if (!Number.isFinite(opt.percentAdjustment)) {
            invalidPriceReasons.push(`Ajuste porcentual no finito en la opción "${opt.label}".`);
          } else {
            const pctMinor =
              baseUnitMinor !== null ? applyPercentMinor(baseUnitMinor, opt.percentAdjustment) : null;
            if (pctMinor !== null) unitPercentMinor += pctMinor;
            const subMinor = pctMinor !== null ? multiplyMinor(pctMinor, safeQty) : null;
            lines.push({
              id: `opt-pct-${pState.definition.id}-${opt.id}`,
              label: `${pState.definition.name}: ${opt.label} (${opt.percentAdjustment > 0 ? '+' : ''}${opt.percentAdjustment}%)`,
              kind: 'option_percent',
              unitAmount: pctMinor !== null ? fromMinorUnits(pctMinor) : null,
              unitAmountMinor: pctMinor,
              quantity: safeQty,
              subtotal: subMinor !== null ? fromMinorUnits(subMinor) : null,
              subtotalMinor: subMinor,
            });
          }
        }
      }
    }
  }

  evaluation.commercialAdjustments.forEach((adj, idx) => {
    if (!Number.isFinite(adj.amount)) {
      invalidPriceReasons.push(`Ajuste comercial de regla "${adj.label}" no es finito.`);
      return;
    }
    if (adj.mode === 'fixed') {
      const adjMinor = toMinorUnits(adj.amount) ?? 0;
      unitFixedMinor += adjMinor;
      const subMinor = multiplyMinor(adjMinor, safeQty);
      lines.push({
        id: `rule-fix-${idx}`,
        label: adj.label,
        kind: 'rule_fixed',
        unitAmount: fromMinorUnits(adjMinor),
        unitAmountMinor: adjMinor,
        quantity: safeQty,
        subtotal: fromMinorUnits(subMinor),
        subtotalMinor: subMinor,
      });
    } else {
      const pctMinor = baseUnitMinor !== null ? applyPercentMinor(baseUnitMinor, adj.amount) : null;
      if (pctMinor !== null) unitPercentMinor += pctMinor;
      const subMinor = pctMinor !== null ? multiplyMinor(pctMinor, safeQty) : null;
      lines.push({
        id: `rule-pct-${idx}`,
        label: `${adj.label} (${adj.amount > 0 ? '+' : ''}${adj.amount}%)`,
        kind: 'rule_percent',
        unitAmount: pctMinor !== null ? fromMinorUnits(pctMinor) : null,
        unitAmountMinor: pctMinor,
        quantity: safeQty,
        subtotal: subMinor !== null ? fromMinorUnits(subMinor) : null,
        subtotalMinor: subMinor,
      });
    }
  });

  let computedUnitMinor =
    baseUnitMinor !== null ? sumMinor([baseUnitMinor, unitFixedMinor, unitPercentMinor]) : null;
  if (computedUnitMinor !== null && computedUnitMinor < 0) {
    invalidPriceReasons.push('Los ajustes comerciales produjeron un precio unitario negativo.');
    computedUnitMinor = null;
  }

  const accessoryIds = Array.from(
    new Set([...(input.selectedAccessoryIds ?? []), ...evaluation.requiredAccessoryIds])
  );
  let accessoriesTotalMinor = 0;
  let hasUnpricedItems = baseUnitMinor === null || computedUnitMinor === null;
  let hasCurrencyMismatch = false;

  for (const accId of accessoryIds) {
    const acc = catalog.find((c) => c.id === accId);
    if (!acc) continue;
    const accCurrency: ProductCurrency = acc.currency ?? 'MXN';
    if (accCurrency !== currency) {
      hasCurrencyMismatch = true;
      hasUnpricedItems = true;
      missingPriceReasons.push(
        `El accesorio "${acc.name}" está en ${accCurrency} y no puede sumarse directamente a ${currency}.`
      );
      lines.push({
        id: `acc-${acc.id}`,
        label: `Accesorio: ${acc.name} (${accCurrency})`,
        kind: 'accessory',
        unitAmount: null,
        unitAmountMinor: null,
        quantity: 1,
        subtotal: null,
        subtotalMinor: null,
      });
      continue;
    }
    if (acc.basePriceMXN === null || acc.basePriceMXN === undefined) {
      hasUnpricedItems = true;
      missingPriceReasons.push(`El accesorio "${acc.name}" no tiene precio establecido.`);
      lines.push({
        id: `acc-${acc.id}`,
        label: `Accesorio: ${acc.name}`,
        kind: 'accessory',
        unitAmount: null,
        unitAmountMinor: null,
        quantity: 1,
        subtotal: null,
        subtotalMinor: null,
      });
    } else if (!isValidNonNegativePrice(acc.basePriceMXN)) {
      hasUnpricedItems = true;
      invalidPriceReasons.push(`El accesorio "${acc.name}" tiene un precio inválido.`);
      lines.push({
        id: `acc-${acc.id}`,
        label: `Accesorio: ${acc.name}`,
        kind: 'accessory',
        unitAmount: null,
        unitAmountMinor: null,
        quantity: 1,
        subtotal: null,
        subtotalMinor: null,
      });
    } else {
      const accMinor = toMinorUnits(acc.basePriceMXN) ?? 0;
      accessoriesTotalMinor += accMinor;
      lines.push({
        id: `acc-${acc.id}`,
        label: `Accesorio: ${acc.name}`,
        kind: 'accessory',
        unitAmount: fromMinorUnits(accMinor),
        unitAmountMinor: accMinor,
        quantity: 1,
        subtotal: fromMinorUnits(accMinor),
        subtotalMinor: accMinor,
      });
    }
  }

  let servicesTotalMinor = 0;
  for (const srvId of input.selectedServiceIds ?? []) {
    const srv = services.find((s) => s.id === srvId);
    if (!srv) continue;
    if (currency !== 'MXN') {
      hasCurrencyMismatch = true;
      hasUnpricedItems = true;
      missingPriceReasons.push(
        `El servicio "${srv.title}" está expresado en MXN y no puede sumarse directamente a ${currency}.`
      );
      lines.push({
        id: `srv-${srv.id}`,
        label: `Servicio: ${srv.title} (MXN)`,
        kind: 'service',
        unitAmount: null,
        unitAmountMinor: null,
        quantity: 1,
        subtotal: null,
        subtotalMinor: null,
      });
      continue;
    }
    if (!Number.isFinite(srv.indicativeRateMXN) || srv.indicativeRateMXN < 0) {
      hasUnpricedItems = true;
      invalidPriceReasons.push(`El servicio "${srv.title}" tiene una tarifa inválida.`);
      lines.push({
        id: `srv-${srv.id}`,
        label: `Servicio: ${srv.title}`,
        kind: 'service',
        unitAmount: null,
        unitAmountMinor: null,
        quantity: 1,
        subtotal: null,
        subtotalMinor: null,
      });
    } else if (srv.indicativeRateMXN === 0) {
      hasUnpricedItems = true;
      missingPriceReasons.push(`El servicio "${srv.title}" requiere cotización.`);
      lines.push({
        id: `srv-${srv.id}`,
        label: `Servicio: ${srv.title}`,
        kind: 'service',
        unitAmount: null,
        unitAmountMinor: null,
        quantity: 1,
        subtotal: null,
        subtotalMinor: null,
      });
    } else {
      const srvMinor = toMinorUnits(srv.indicativeRateMXN) ?? 0;
      servicesTotalMinor += srvMinor;
      lines.push({
        id: `srv-${srv.id}`,
        label: `Servicio: ${srv.title}`,
        kind: 'service',
        unitAmount: fromMinorUnits(srvMinor),
        unitAmountMinor: srvMinor,
        quantity: 1,
        subtotal: fromMinorUnits(srvMinor),
        subtotalMinor: srvMinor,
      });
    }
  }

  const productSubtotalMinor =
    computedUnitMinor !== null ? multiplyMinor(computedUnitMinor, safeQty) : null;

  let appliedDiscount: AuthorizedDiscount | undefined;
  let discountTotalMinor = 0;
  if (discountCode?.trim() && pricing?.authorizedDiscounts?.length) {
    const needle = discountCode.trim().toLowerCase();
    const match = pricing.authorizedDiscounts.find(
      (d) => d.active && d.code.trim().toLowerCase() === needle
    );
    if (match && productSubtotalMinor !== null) {
      if (!Number.isFinite(match.amount) || match.amount < 0) {
        invalidPriceReasons.push(`El descuento "${match.code}" tiene un monto inválido.`);
      } else {
        appliedDiscount = match;
        const rawDiscMinor =
          match.mode === 'fixed'
            ? (toMinorUnits(match.amount) ?? 0)
            : (applyPercentMinor(productSubtotalMinor, Math.min(100, match.amount)) ?? 0);
        const grossMinor = productSubtotalMinor + accessoriesTotalMinor + servicesTotalMinor;
        discountTotalMinor = Math.min(Math.max(0, rawDiscMinor), grossMinor);
        lines.push({
          id: `disc-${match.id}`,
          label: `Descuento autorizado: ${match.label}`,
          kind: 'discount',
          unitAmount: fromMinorUnits(-discountTotalMinor),
          unitAmountMinor: -discountTotalMinor,
          quantity: 1,
          subtotal: fromMinorUnits(-discountTotalMinor),
          subtotalMinor: -discountTotalMinor,
        });
      }
    }
  }

  const isPreliminary = evaluation.requiresEngineeringReview || !evaluation.isValid;

  if (productSubtotalMinor === null || (invalidPriceReasons.length > 0 && computedUnitMinor === null)) {
    return {
      currency,
      mode: 'request_quote',
      displayLabel: 'Solicitar cotización',
      unitPrice: null,
      unitPriceMinor: null,
      quantity: safeQty,
      subtotal: null,
      subtotalMinor: null,
      discountTotal: 0,
      discountTotalMinor: 0,
      accessoriesTotal: fromMinorUnits(accessoriesTotalMinor),
      accessoriesTotalMinor,
      servicesTotal: fromMinorUnits(servicesTotalMinor),
      servicesTotalMinor,
      total: null,
      totalMinor: null,
      hasUnpricedItems: true,
      hasCurrencyMismatch,
      invalidPriceReasons,
      lines,
      isPreliminary,
      isDefinitivePrice: false,
      requiresEngineeringReview: evaluation.requiresEngineeringReview,
      missingPriceReasons,
    };
  }

  const totalMinor = Math.max(
    0,
    productSubtotalMinor + accessoriesTotalMinor + servicesTotalMinor - discountTotalMinor
  );
  const isDefinitivePrice =
    !isPreliminary &&
    !hasUnpricedItems &&
    !hasCurrencyMismatch &&
    invalidPriceReasons.length === 0;

  return {
    currency,
    mode: 'priced',
    displayLabel: evaluation.requiresEngineeringReview
      ? 'Estimado preliminar sujeto a revisión de ingeniería'
      : !evaluation.isValid
        ? 'Estimado preliminar (configuración incompleta o con errores)'
        : hasUnpricedItems || hasCurrencyMismatch
          ? 'Referencia parcial (partidas por cotizar o moneda distinta)'
          : 'Referencia comercial calculada',
    unitPrice: fromMinorUnits(computedUnitMinor!),
    unitPriceMinor: computedUnitMinor,
    quantity: safeQty,
    subtotal: fromMinorUnits(productSubtotalMinor),
    subtotalMinor: productSubtotalMinor,
    discountTotal: fromMinorUnits(discountTotalMinor),
    discountTotalMinor,
    accessoriesTotal: fromMinorUnits(accessoriesTotalMinor),
    accessoriesTotalMinor,
    servicesTotal: fromMinorUnits(servicesTotalMinor),
    servicesTotalMinor,
    total: fromMinorUnits(totalMinor),
    totalMinor,
    hasUnpricedItems,
    hasCurrencyMismatch,
    invalidPriceReasons,
    lines,
    isPreliminary,
    isDefinitivePrice,
    requiresEngineeringReview: evaluation.requiresEngineeringReview,
    appliedDiscount,
    missingPriceReasons,
  };
}

export function serializeConfigurationValues(
  values: ProductConfigurationValues
): ProductConfigurationValues {
  const clean: ProductConfigurationValues = {};
  for (const [k, v] of Object.entries(values)) {
    if (!k.trim() || !isValueFilled(v)) continue;
    clean[k] = cloneConfigValue(v);
  }
  return clean;
}

export function formatConfigurationSummary(
  schema: ProductConfigurationSchema | undefined,
  values: ProductConfigurationValues | undefined,
  context?: { catalog?: CatalogItem[] }
): Array<{ label: string; value: string }> {
  if (!schema || !values) return [];
  const evaluation = evaluateConfiguration(schema, values);
  const summary: Array<{ label: string; value: string }> = [];
  for (const pState of evaluation.orderedParameters) {
    if (!pState.visible) continue;
    const formatted = formatParameterValue(pState.definition, pState.effectiveValue, context);
    if (formatted) {
      summary.push({ label: pState.definition.name, value: formatted });
    }
  }
  return summary;
}

export function buildCartLineKey(
  catalogId: string,
  variantId?: string,
  configValues?: ProductConfigurationValues
): string {
  const parts = [catalogId];
  if (variantId) parts.push(`var:${variantId}`);
  if (configValues) {
    const entries = Object.entries(serializeConfigurationValues(configValues)).sort(([a], [b]) =>
      a.localeCompare(b)
    );
    if (entries.length > 0) {
      parts.push(`cfg:${JSON.stringify(entries)}`);
    }
  }
  return parts.join('|');
}
