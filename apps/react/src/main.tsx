import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { installErrorReporting } from './lib/logger';
import { ErrorDemo } from './pages/ErrorDemo';

installErrorReporting();

// /demo-erreurs : page de démonstration du défi logs (nginx renvoie index.html pour toute URL).
const page = window.location.pathname === '/demo-erreurs' ? <ErrorDemo /> : <App />;

createRoot(document.getElementById('root')!).render(<StrictMode>{page}</StrictMode>);
