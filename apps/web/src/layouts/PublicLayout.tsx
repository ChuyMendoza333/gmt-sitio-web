import { Outlet } from 'react-router-dom';
import { AlertBanner, ToastBanner } from '@gmt/ui';
import { Footer } from '../components/Footer';
import { Navbar } from '../components/Navbar';
import { useSite } from '../context/SiteContext';

export function PublicLayout() {
  const { content, quoteItemCount, storageError, clearStorageError, toast } = useSite();

  return (
    <div className="flex min-h-screen flex-col bg-[#07111C] text-[#F1F5F9]">
      <Navbar brandName={content.company.shortName} quoteItemCount={quoteItemCount} />

      {storageError && (
        <AlertBanner message={storageError} onDismiss={clearStorageError} />
      )}

      <div className="flex-1">
        <Outlet />
      </div>

      <Footer company={content.company} />

      {toast && <ToastBanner message={toast} />}
    </div>
  );
}
