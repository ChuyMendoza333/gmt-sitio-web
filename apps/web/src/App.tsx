import { BrowserRouter } from 'react-router-dom';
import { ScrollToTop } from '@gmt/ui';
import { SiteProvider } from './context/SiteContext';
import { AppRoutes } from './routes/AppRoutes';

export function App() {
  return (
    <BrowserRouter>
      <SiteProvider>
        <ScrollToTop />
        <AppRoutes />
      </SiteProvider>
    </BrowserRouter>
  );
}

export default App;
