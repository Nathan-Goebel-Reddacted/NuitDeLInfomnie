import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { installErrorReporting } from './lib/logger';
import { ErrorDemo } from './pages/ErrorDemo';
import { AdminPage } from './pages/AdminPage';

installErrorReporting();

const page = window.location.pathname === '/demo-erreurs' ? <ErrorDemo /> : <App />;
<AdminPage />;

createRoot(document.getElementById('root')!).render(<StrictMode>{page}</StrictMode>);
