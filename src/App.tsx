import { useEffect } from 'react';
import { Shell } from './components/Shell';
import { ToastProvider } from './components/Toast';
import { useRoute, type Route } from './lib/router';
import { Dashboard } from './pages/Dashboard';
import { EstimateView } from './pages/EstimateView';
import { QuoteEditor } from './pages/QuoteEditor';
import { QuoteHistory } from './pages/QuoteHistory';
import { Settings } from './pages/Settings';
import { StoreProvider } from './store';

function Page({ route }: { route: Route }) {
  switch (route.name) {
    case 'dashboard':
      return <Dashboard />;
    case 'new':
      return <QuoteEditor fromId={route.from} />;
    case 'quotes':
      return <QuoteHistory />;
    case 'quote':
      return <EstimateView quoteId={route.id} />;
    case 'edit':
      return <QuoteEditor quoteId={route.id} />;
    case 'settings':
      return <Settings />;
  }
}

const TITLES: Record<Route['name'], string> = {
  dashboard: 'Dashboard',
  new: 'New quote',
  quotes: 'Quotes',
  quote: 'Estimate',
  edit: 'Edit quote',
  settings: 'Settings',
};

export default function App() {
  const route = useRoute();
  const routeKey = JSON.stringify(route);

  useEffect(() => {
    window.scrollTo(0, 0);
    document.title = `${TITLES[route.name]} · QuoteFlow`;
  }, [routeKey, route.name]);

  return (
    <ToastProvider>
      <StoreProvider>
        <Shell route={route}>
          {/* key = remount the page (and reset its form state) whenever the route changes */}
          <Page key={routeKey} route={route} />
        </Shell>
      </StoreProvider>
    </ToastProvider>
  );
}
