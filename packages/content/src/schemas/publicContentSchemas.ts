import { z } from 'zod';
import type { ConfigConditionNode } from '@gmt/core';

const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const NonEmptyTextSchema = z.string().trim().min(1, 'Campo de texto requerido.');

const SlugSchema = z
  .string()
  .trim()
  .regex(
    SLUG_REGEX,
    'Slug inválido: usa únicamente minúsculas sin acentos, dígitos y guiones.'
  );

const SafeResourcePathSchema = z
  .string()
  .refine(
    (val) => !val.trim().toLowerCase().startsWith('data:'),
    'No se permiten recursos incrustados Base64 (data:). Usa rutas en /images/, /media/ o /src/assets/.'
  );

const FiniteNonNegativeNumberSchema = z
  .number()
  .finite('El número debe ser finito.')
  .min(0, 'No se permiten valores numéricos negativos.');

const NullablePriceSchema = z.union([FiniteNonNegativeNumberSchema, z.null()]);

export const PublicationStatusSchema = z.enum(['published', 'draft', 'archived']);

export const PublicSiteConfigSchema = z
  .object({
    defaultBaseUrl: z.string().url('defaultBaseUrl debe ser una URL válida.'),
    defaultSocialImagePath: NonEmptyTextSchema,
    publicStaticRoutes: z
      .array(
        z.object({
          path: z
            .string()
            .startsWith('/')
            .refine(
              (p) => !p.startsWith('/admin') && !p.startsWith('/studio'),
              'Las rutas públicas no pueden incluir /admin ni /studio.'
            ),
          changefreq: NonEmptyTextSchema,
          priority: NonEmptyTextSchema,
        })
      )
      .min(1),
  })
  .strict();

export const PublicCompanyInfoSchema = z.object({
  legalName: NonEmptyTextSchema,
  shortName: NonEmptyTextSchema,
  tagline: z.string(),
  heroTitle: NonEmptyTextSchema,
  heroSubtitle: z.string(),
  email: z.string().email('El correo corporativo no es válido.'),
  phone: NonEmptyTextSchema,
  whatsapp: NonEmptyTextSchema,
  city: NonEmptyTextSchema,
  country: NonEmptyTextSchema,
  schedule: NonEmptyTextSchema,
  githubRepoHint: z.string(),
  cloudflareHint: z.string(),
  seoTitle: NonEmptyTextSchema,
  seoDescription: NonEmptyTextSchema,
  adminPin: z.string(),
});

export const ServiceSubcategorySchema = z.object({
  id: NonEmptyTextSchema,
  name: NonEmptyTextSchema,
  slug: SlugSchema,
  order: z.number().finite(),
});

export const ServiceCategorySchema = z.object({
  id: NonEmptyTextSchema,
  name: NonEmptyTextSchema,
  slug: SlugSchema,
  description: z.string().optional(),
  order: z.number().finite(),
  subcategories: z.array(ServiceSubcategorySchema),
});

export const TechnicalFieldDefinitionSchema = z.object({
  id: NonEmptyTextSchema,
  label: NonEmptyTextSchema,
  description: z.string().optional(),
  type: z.enum([
    'text',
    'textarea',
    'number',
    'select',
    'multiselect',
    'boolean',
    'dimension',
    'electrical',
    'date',
    'document',
  ]),
  unit: z.string().optional(),
  unitOptions: z.array(z.string()).optional(),
  defaultValue: z
    .union([z.string(), z.number().finite(), z.boolean(), z.array(z.string())])
    .optional(),
  options: z.array(z.string()).optional(),
  required: z.boolean(),
  validations: z
    .object({
      min: z.number().finite().optional(),
      max: z.number().finite().optional(),
      minLength: z.number().int().min(0).optional(),
      maxLength: z.number().int().min(0).optional(),
      pattern: z.string().optional(),
    })
    .optional(),
  order: z.number().finite(),
  condition: z
    .object({
      fieldId: NonEmptyTextSchema,
      operator: z.enum(['equals', 'not_equals', 'includes', 'filled']),
      value: z.union([z.string(), z.boolean()]).optional(),
    })
    .optional(),
});

export const ServiceItemSchema = z.object({
  id: NonEmptyTextSchema,
  slug: SlugSchema,
  index: NonEmptyTextSchema,
  title: NonEmptyTextSchema,
  categoryId: z.string().optional(),
  subcategoryId: z.string().optional(),
  summary: z.string(),
  technicalDescription: z.string().optional(),
  problemsSolved: z.array(z.string()).optional(),
  scope: z.array(z.string()).optional(),
  applications: z.array(z.string()).optional(),
  technologies: z.array(z.string()).optional(),
  deliverables: z.array(z.string()),
  clientRequirements: z.array(z.string()).optional(),
  exclusions: z.array(z.string()).optional(),
  media: z
    .array(
      z.object({
        id: NonEmptyTextSchema,
        url: SafeResourcePathSchema,
        caption: z.string().optional(),
        alt: z.string().optional(),
      })
    )
    .optional(),
  documentation: z
    .array(
      z.object({
        id: NonEmptyTextSchema,
        label: NonEmptyTextSchema,
        url: SafeResourcePathSchema,
        format: z.string().optional(),
      })
    )
    .optional(),
  relatedProjectIds: z.array(z.string()).optional(),
  relatedCatalogIds: z.array(z.string()).optional(),
  faqs: z
    .array(
      z.object({
        id: NonEmptyTextSchema,
        question: NonEmptyTextSchema,
        answer: NonEmptyTextSchema,
      })
    )
    .optional(),
  engagementModel: z.string().optional(),
  typicalDuration: NonEmptyTextSchema,
  indicativeRateMXN: FiniteNonNegativeNumberSchema,
  status: PublicationStatusSchema.optional(),
  featured: z.boolean().optional(),
  displayOrder: z.number().finite().optional(),
  customFields: z.array(TechnicalFieldDefinitionSchema).optional(),
});

export const ProjectCategorySchema = z.object({
  id: NonEmptyTextSchema,
  name: NonEmptyTextSchema,
  slug: SlugSchema,
  description: z.string().optional(),
  order: z.number().finite(),
});

export const SpecGroupSchema = z.object({
  id: NonEmptyTextSchema,
  name: NonEmptyTextSchema,
  description: z.string().optional(),
  order: z.number().finite(),
  parameters: z.array(
    z.object({
      id: NonEmptyTextSchema,
      name: NonEmptyTextSchema,
      value: z.string(),
      unit: z.string().optional(),
      description: z.string().optional(),
      order: z.number().finite(),
    })
  ),
});

export const MediaItemSchema = z.object({
  id: NonEmptyTextSchema,
  type: z.enum([
    'photo',
    'cad_render',
    'electrical_diagram',
    'architecture_diagram',
    'software_screenshot',
    'video',
    'pdf_document',
    'technical_file',
  ]),
  path: SafeResourcePathSchema,
  title: NonEmptyTextSchema,
  description: z.string().optional(),
  alt: z.string().optional(),
  category: z.enum([
    'Diseño',
    'Desarrollo',
    'Manufactura',
    'Ensamble',
    'Integración',
    'Instalación',
    'Pruebas',
    'Producto terminado',
  ]),
  order: z.number().finite(),
  visible: z.boolean(),
  coverImageUrl: SafeResourcePathSchema.optional(),
});

export const ProjectTimelineEntrySchema = z.object({
  id: NonEmptyTextSchema,
  stage: z.enum([
    'Diagnóstico',
    'Levantamiento de requerimientos',
    'Diseño conceptual',
    'Ingeniería de detalle',
    'Prototipado',
    'Fabricación',
    'Integración',
    'Pruebas',
    'Implementación',
    'Validación',
  ]),
  title: NonEmptyTextSchema,
  description: z.string().optional(),
  date: z.string().optional(),
  status: z.enum(['pending', 'in_progress', 'completed']),
  mediaIds: z.array(z.string()).optional(),
  order: z.number().finite(),
});

export const ProjectItemSchema = z.object({
  id: NonEmptyTextSchema,
  slug: SlugSchema,
  title: NonEmptyTextSchema,
  category: NonEmptyTextSchema,
  categoryId: z.string().optional(),
  subcategory: z.string().optional(),
  technologyAreaIds: z.array(z.string()).optional(),
  projectStatus: z
    .enum([
      'Conceptual',
      'En desarrollo',
      'En validación',
      'Completado',
      'En operación',
      'Pausado',
    ])
    .optional(),
  publicationStatus: PublicationStatusSchema.optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  client: z.string().optional(),
  sector: NonEmptyTextSchema,
  year: NonEmptyTextSchema,
  location: NonEmptyTextSchema,
  summary: z.string(),
  challenge: z.string(),
  solution: z.string(),
  outcome: z.string(),
  specs: z.array(z.string()),
  context: z.string().optional(),
  problemStatement: z.string().optional(),
  requirements: z.array(z.string()).optional(),
  constraints: z.array(z.string()).optional(),
  objectives: z.array(z.string()).optional(),
  proposedSolution: z.string().optional(),
  implementedSolution: z.string().optional(),
  systemArchitecture: z.string().optional(),
  methodology: z.string().optional(),
  subsystemIntegration: z.string().optional(),
  validationTesting: z.string().optional(),
  results: z.array(z.string()).optional(),
  benefits: z.array(z.string()).optional(),
  limitations: z.array(z.string()).optional(),
  futureEvolution: z.string().optional(),
  specGroups: z.array(SpecGroupSchema).optional(),
  technologies: z.array(z.string()).optional(),
  media: z.array(MediaItemSchema).optional(),
  timeline: z.array(ProjectTimelineEntrySchema).optional(),
  relatedServiceIds: z.array(z.string()).optional(),
  relatedCatalogIds: z.array(z.string()).optional(),
  relatedProjectIds: z.array(z.string()).optional(),
  imageUrl: SafeResourcePathSchema,
  featured: z.boolean(),
  displayOrder: z.number().finite().optional(),
});

export const CatalogCategoryNodeSchema = z.object({
  id: NonEmptyTextSchema,
  name: NonEmptyTextSchema,
  slug: SlugSchema,
  description: z.string().optional(),
  parentId: z.string().nullable().optional(),
  order: z.number().finite(),
});

export const CatalogFamilySchema = z.object({
  id: NonEmptyTextSchema,
  name: NonEmptyTextSchema,
  slug: SlugSchema,
  description: z.string().optional(),
  categoryId: z.string().optional(),
  order: z.number().finite(),
});

export const ConfigConditionNodeSchema: z.ZodType<ConfigConditionNode> = z.lazy(() =>
  z.discriminatedUnion('kind', [
    z.object({
      kind: z.literal('leaf'),
      parameterId: NonEmptyTextSchema,
      operator: z.enum(['eq', 'neq', 'gt', 'lt', 'gte', 'lte', 'in', 'not_in', 'exists']),
      value: z
        .union([
          z.string(),
          z.number().finite(),
          z.boolean(),
          z.array(z.union([z.string(), z.number().finite()])),
        ])
        .optional(),
    }),
    z.object({
      kind: z.literal('group'),
      combinator: z.enum(['AND', 'OR']),
      conditions: z.array(ConfigConditionNodeSchema),
    }),
  ])
);

const ConfigParameterValueSchema = z.union([
  z.string(),
  z.number().finite(),
  z.boolean(),
  z.array(z.string()),
  z.object({ value: z.string(), unit: z.string() }),
]);

export const ProductConfigurationSchemaZod = z.object({
  templateId: z.string().optional(),
  version: z.number().int().min(1),
  disclaimer: z.string().optional(),
  parameters: z.array(
    z.object({
      id: NonEmptyTextSchema,
      name: NonEmptyTextSchema,
      description: z.string().optional(),
      type: z.enum([
        'text',
        'number',
        'boolean',
        'single_select',
        'multi_select',
        'quantity_unit',
        'quantity',
        'product_ref',
        'variant_ref',
      ]),
      unit: z.string().optional(),
      unitOptions: z.array(z.string()).optional(),
      options: z
        .array(
          z.object({
            id: NonEmptyTextSchema,
            value: NonEmptyTextSchema,
            label: NonEmptyTextSchema,
            description: z.string().optional(),
            fixedAdjustment: z.number().finite().optional(),
            percentAdjustment: z.number().finite().optional(),
            requiresEngineeringReview: z.boolean().optional(),
          })
        )
        .optional(),
      defaultValue: ConfigParameterValueSchema.optional(),
      required: z.boolean(),
      constraints: z
        .object({
          min: z.number().finite().optional(),
          max: z.number().finite().optional(),
          step: z.number().finite().optional(),
          minLength: z.number().int().min(0).optional(),
          maxLength: z.number().int().min(0).optional(),
          pattern: z.string().optional(),
        })
        .optional(),
      visibilityCondition: ConfigConditionNodeSchema.optional(),
      enabledCondition: ConfigConditionNodeSchema.optional(),
      group: NonEmptyTextSchema,
      order: z.number().finite(),
      isSafetyParameter: z.boolean().optional(),
      referenceCategoryId: z.string().optional(),
      referenceProductId: z.string().optional(),
    })
  ),
  rules: z.array(
    z.object({
      id: NonEmptyTextSchema,
      name: NonEmptyTextSchema,
      description: z.string().optional(),
      type: z.enum([
        'require_parameter',
        'show_parameter',
        'hide_parameter',
        'enable_option',
        'disable_option',
        'require_accessory',
        'exclude_combination',
        'show_warning',
        'request_engineering_review',
        'apply_commercial_adjustment',
      ]),
      condition: ConfigConditionNodeSchema,
      targetParameterId: z.string().optional(),
      targetOptionValues: z.array(z.string()).optional(),
      targetAccessoryCatalogId: z.string().optional(),
      message: z.string().optional(),
      severity: z.enum(['error', 'warning', 'info', 'engineering_review']).optional(),
      commercialAdjustment: z
        .object({
          mode: z.enum(['fixed', 'percent']),
          amount: z.number().finite(),
          label: NonEmptyTextSchema,
        })
        .optional(),
      enabled: z.boolean(),
      order: z.number().finite(),
    })
  ),
  pricing: z
    .object({
      useBasePrice: z.boolean(),
      quantityTiers: z
        .array(
          z.object({
            minQty: z.number().int().min(1),
            maxQty: z.number().int().min(1).optional(),
            unitPrice: FiniteNonNegativeNumberSchema,
          })
        )
        .optional(),
      authorizedDiscounts: z
        .array(
          z.object({
            id: NonEmptyTextSchema,
            code: NonEmptyTextSchema,
            label: NonEmptyTextSchema,
            mode: z.enum(['fixed', 'percent']),
            amount: FiniteNonNegativeNumberSchema,
            active: z.boolean(),
          })
        )
        .optional(),
      optionalServiceIds: z.array(z.string()).optional(),
      optionalAccessoryIds: z.array(z.string()).optional(),
    })
    .optional(),
  alwaysRequiresEngineeringReview: z.boolean().optional(),
});

export const ProductVariantSchema = z.object({
  id: NonEmptyTextSchema,
  sku: NonEmptyTextSchema,
  name: NonEmptyTextSchema,
  attributes: z.record(z.string(), z.string()),
  priceMXN: NullablePriceSchema.optional(),
  available: z.boolean().optional(),
  commercialStatus: z
    .enum(['available', 'on_request', 'temporary_unavailable', 'preorder', 'discontinued'])
    .optional(),
  specGroups: z.array(SpecGroupSchema).optional(),
  media: z.array(MediaItemSchema).optional(),
  leadTimeWeeks: FiniteNonNegativeNumberSchema.optional(),
  notes: z.string().optional(),
  order: z.number().finite(),
});

export const CatalogItemSchema = z.object({
  id: NonEmptyTextSchema,
  slug: SlugSchema,
  sku: NonEmptyTextSchema,
  name: NonEmptyTextSchema,
  technicalName: z.string().optional(),
  category: NonEmptyTextSchema,
  categoryId: z.string().optional(),
  subcategoryId: z.string().optional(),
  familyId: z.string().optional(),
  modality: z.enum(['standard', 'variant', 'configurable', 'custom']).optional(),
  publicationStatus: PublicationStatusSchema.optional(),
  commercialStatus: z
    .enum(['available', 'on_request', 'temporary_unavailable', 'preorder', 'discontinued'])
    .optional(),
  featured: z.boolean().optional(),
  displayOrder: z.number().finite().optional(),
  description: z.string(),
  technicalDescription: z.string().optional(),
  currency: z.enum(['MXN', 'USD']).optional(),
  basePriceMXN: NullablePriceSchema,
  promoPriceMXN: NullablePriceSchema.optional(),
  promoValidUntil: z.string().optional(),
  taxInclusion: z.enum(['included', 'excluded', 'unspecified']).optional(),
  availabilityLabel: z.string().optional(),
  manufacturingTime: z.string().optional(),
  deliveryTime: z.string().optional(),
  warranty: z.string().optional(),
  commercialTerms: z.string().optional(),
  leadTimeWeeks: FiniteNonNegativeNumberSchema,
  unit: NonEmptyTextSchema,
  minOrderQty: z.number().int().min(1).optional(),
  available: z.boolean(),
  specs: z.array(z.string()),
  specGroups: z.array(SpecGroupSchema).optional(),
  applications: z.array(z.string()).optional(),
  features: z.array(z.string()).optional(),
  functions: z.array(z.string()).optional(),
  benefits: z.array(z.string()).optional(),
  operatingConditions: z.array(z.string()).optional(),
  installationRequirements: z.array(z.string()).optional(),
  supplyScope: z.array(z.string()).optional(),
  includedItems: z.array(z.string()).optional(),
  excludedItems: z.array(z.string()).optional(),
  warnings: z.array(z.string()).optional(),
  documentation: z
    .array(
      z.object({
        id: NonEmptyTextSchema,
        label: NonEmptyTextSchema,
        url: SafeResourcePathSchema,
        format: z.string().optional(),
        description: z.string().optional(),
      })
    )
    .optional(),
  faqs: z
    .array(
      z.object({
        id: NonEmptyTextSchema,
        question: NonEmptyTextSchema,
        answer: NonEmptyTextSchema,
      })
    )
    .optional(),
  media: z.array(MediaItemSchema).optional(),
  relatedServiceIds: z.array(z.string()).optional(),
  relatedProjectIds: z.array(z.string()).optional(),
  compatibleCatalogIds: z.array(z.string()).optional(),
  accessoryCatalogIds: z.array(z.string()).optional(),
  variantAttributes: z
    .array(
      z.object({
        id: NonEmptyTextSchema,
        name: NonEmptyTextSchema,
        unit: z.string().optional(),
        values: z.array(z.string()),
        order: z.number().finite(),
      })
    )
    .optional(),
  variants: z.array(ProductVariantSchema).optional(),
  configuration: ProductConfigurationSchemaZod.optional(),
  imageUrl: SafeResourcePathSchema,
});

export const GalleryItemSchema = z.object({
  id: NonEmptyTextSchema,
  title: NonEmptyTextSchema,
  category: z.enum([
    'Planta y ensamble',
    'Diseño CAD',
    'Control eléctrico',
    'Manufactura',
  ]),
  caption: z.string(),
  year: NonEmptyTextSchema,
  imageUrl: SafeResourcePathSchema,
});

/**
 * Esquema Zod estricto exclusivo de contenido público (`@gmt/content`).
 * Rechaza propiedades privadas/administrativas para evitar mezcla de datos.
 */
export const PublicSiteContentSchema = z
  .object({
    schemaVersion: z.number().int().min(1).max(5).optional(),
    company: PublicCompanyInfoSchema,
    serviceCategories: z.array(ServiceCategorySchema).optional(),
    services: z.array(ServiceItemSchema),
    projectCategories: z.array(ProjectCategorySchema).optional(),
    projects: z.array(ProjectItemSchema),
    catalogCategories: z.array(CatalogCategoryNodeSchema).optional(),
    catalogFamilies: z.array(CatalogFamilySchema).optional(),
    catalog: z.array(CatalogItemSchema),
    gallery: z.array(GalleryItemSchema),
    updatedAt: NonEmptyTextSchema,
  })
  .strict();

export const PublishableContentPackageSchema = z
  .object({
    packageVersion: z.literal(1),
    schemaVersion: z.number().int().min(1).max(5),
    exportedAt: NonEmptyTextSchema,
    content: PublicSiteContentSchema,
    mediaManifest: z.object({
      schemaVersion: z.literal(1),
      generatedAt: NonEmptyTextSchema,
      totalResources: z.number().int().min(0),
      entries: z.array(
        z.object({
          entityType: z.enum(['company', 'service', 'project', 'catalog', 'gallery']),
          entityId: NonEmptyTextSchema,
          entitySlug: z.string().optional(),
          resourceId: NonEmptyTextSchema,
          mediaType: NonEmptyTextSchema,
          path: SafeResourcePathSchema,
          title: NonEmptyTextSchema,
          coverImageUrl: SafeResourcePathSchema.optional(),
          expectedBaseDirectory: z.string().optional(),
        })
      ),
    }),
    validationReport: z.object({
      valid: z.literal(true),
      checkedAt: NonEmptyTextSchema,
      errors: z.array(z.string()).max(0),
      warnings: z.array(z.string()),
    }),
  })
  .strict();
