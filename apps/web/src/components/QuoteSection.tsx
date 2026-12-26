import type { ReactNode } from 'react';
import type {
  CatalogItem,
  CompanyInfo,
  QuoteCartItem,
  QuoteDraftIssue,
  QuoteSelectedService,
  QuoteSourceProjectRef,
  ServiceItem,
  ServiceTechnicalResponses,
} from '@gmt/core';
import { QuoteWizard } from './quotes/QuoteWizard';

interface QuoteSectionProps {
  companyName: string;
  company?: CompanyInfo;
  services: ServiceItem[];
  catalog: CatalogItem[];
  selectedServiceIds: string[];
  selectedServiceItems: QuoteSelectedService[];
  cartItems: QuoteCartItem[];
  draftIssues: QuoteDraftIssue[];
  storageError: string | null;
  prefillNotes: string;
  sourceProjectRef?: QuoteSourceProjectRef | null;
  onClearSourceProject?: () => void;
  onToggleService: (serviceId: string) => void;
  onRemoveService: (serviceId: string) => void;
  onUpdateServiceResponses: (serviceId: string, responses: ServiceTechnicalResponses) => void;
  onToggleCartItem: (item: CatalogItem) => void;
  onUpdateCartQuantity: (catalogId: string, delta: number) => void;
  onRemoveCartItem: (catalogId: string) => void;
  onDuplicateCartItem?: (catalogId: string) => void;
  onAcknowledgePrices: () => void;
  onDismissIssue: (issueId: string) => void;
  onClearBuilder: () => void;
  onNotify?: (message: string) => void;
  headerSlot?: ReactNode;
  headingLevel?: 'h1' | 'h2';
}

export function QuoteSection({
  companyName,
  company,
  services,
  catalog,
  selectedServiceIds,
  selectedServiceItems,
  cartItems,
  draftIssues,
  storageError,
  prefillNotes,
  sourceProjectRef,
  onClearSourceProject,
  onToggleService,
  onRemoveService,
  onUpdateServiceResponses,
  onToggleCartItem,
  onUpdateCartQuantity,
  onRemoveCartItem,
  onDuplicateCartItem,
  onAcknowledgePrices,
  onDismissIssue,
  onClearBuilder,
  onNotify,
  headerSlot,
  headingLevel = 'h2',
}: QuoteSectionProps) {
  const safeCompany: CompanyInfo = company ?? {
    legalName: companyName,
    shortName: companyName,
    tagline: '',
    heroTitle: '',
    heroSubtitle: '',
    email: '',
    phone: '',
    whatsapp: '',
    city: '',
    country: 'México',
    schedule: '',
    githubRepoHint: '',
    cloudflareHint: '',
    seoTitle: '',
    seoDescription: '',
    adminPin: '',
  };

  return (
    <QuoteWizard
      company={safeCompany}
      services={services}
      catalog={catalog}
      selectedServiceIds={selectedServiceIds}
      selectedServiceItems={selectedServiceItems}
      cartItems={cartItems}
      draftIssues={draftIssues}
      storageError={storageError}
      prefillNotes={prefillNotes}
      sourceProjectRef={sourceProjectRef}
      onClearSourceProject={onClearSourceProject}
      onToggleService={onToggleService}
      onRemoveService={onRemoveService}
      onUpdateServiceResponses={onUpdateServiceResponses}
      onToggleCartItem={onToggleCartItem}
      onUpdateCartQuantity={onUpdateCartQuantity}
      onRemoveCartItem={onRemoveCartItem}
      onDuplicateCartItem={onDuplicateCartItem}
      onAcknowledgePrices={onAcknowledgePrices}
      onDismissIssue={onDismissIssue}
      onClearBuilder={onClearBuilder}
      onNotify={onNotify}
      headerSlot={headerSlot}
      headingLevel={headingLevel}
    />
  );
}
