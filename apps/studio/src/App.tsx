import { ScrollToTop } from '@gmt/ui';
import { BrowserRouter } from 'react-router-dom';
import { StudioProvider } from './context/StudioContext';
import { StudioRoutes } from './routes/StudioRoutes';

export function App() {
  return (
    <StudioProvider>
      <BrowserRouter>
        <ScrollToTop />
        <StudioRoutes />
      </BrowserRouter>
    </StudioProvider>
  );
}

export default App;
