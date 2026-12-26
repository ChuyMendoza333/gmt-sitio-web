import { Breadcrumbs } from '@gmt/ui';
import { QuoteSection } from '../components/QuoteSection';
import { useSite } from '../context/SiteContext';
import { usePageMeta } from '../hooks/usePageMeta';

export default function QuotePage() {
  const {
    content,
    publishedServices,
    selectedServiceIds,
    selectedServiceItems,
    cartItems,
    draftIssues,
    storageError,
    prefillNotes,
    sourceProjectRef,
    setSourceProjectRef,
    toggleService,
    removeServiceFromQuote,
    updateServiceResponses,
    toggleCartItem,
    updateCartQuantity,
    removeCartItem,
    duplicateCartItem,
    acknowledgeDraftPrices,
    dismissDraftIssue,
    clearQuoteBuilder,
    showNotice,
  } = useSite();

  usePageMeta(
    `Cotizador de proyectos | ${content.company.shortName}`,
    content.company.seoDescription
  );

  return (
    <main>
      <QuoteSection
        companyName={content.company.legalName}
        company={content.company}
        services={publishedServices}
        catalog={content.catalog}
        selectedServiceIds={selectedServiceIds}
        selectedServiceItems={selectedServiceItems}
        cartItems={cartItems}
        draftIssues={draftIssues}
        storageError={storageError}
        prefillNotes={prefillNotes}
        sourceProjectRef={sourceProjectRef}
        onClearSourceProject={() => setSourceProjectRef(null)}
        onToggleService={toggleService}
        onRemoveService={removeServiceFromQuote}
        onUpdateServiceResponses={updateServiceResponses}
        onToggleCartItem={toggleCartItem}
        onUpdateCartQuantity={updateCartQuantity}
        onRemoveCartItem={removeCartItem}
        onDuplicateCartItem={duplicateCartItem}
        onAcknowledgePrices={acknowledgeDraftPrices}
        onDismissIssue={dismissDraftIssue}
        onClearBuilder={clearQuoteBuilder}
        onNotify={showNotice}
        headingLevel="h1"
        headerSlot={
          <Breadcrumbs
            items={[
              { label: 'Inicio', to: '/' },
              { label: 'Cotizador' },
            ]}
          />
        }
      />
    </main>
  );
}
