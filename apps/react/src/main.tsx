import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { installErrorReporting } from './lib/logger';
import { ErrorDemo } from './pages/ErrorDemo';
import { MapPage } from './pages/MapPage';

installErrorReporting();

const pages: Record<string, () => JSX.Element> = {
  '/demo-erreurs': () => <ErrorDemo />,
  '/carte': () => <MapPage />,
};

const page = (pages[window.location.pathname] ?? (() => <App />))();

createRoot(document.getElementById('root')!).render(<StrictMode>{page}</StrictMode>);
