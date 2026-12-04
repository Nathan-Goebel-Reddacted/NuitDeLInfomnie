import { useEffect, type ReactNode } from 'react';
import type { ReactNode } from 'react';
import { ChatWidget } from './components/Chat/ChatWidget';
import { ErrorBoundary } from './components/Layout/ErrorBoundary';
import { SiteFooter } from './components/Layout/SiteFooter';
import { SiteHeader } from './components/Layout/SiteHeader';
import './components/Layout/Layout.css';
import { AuthProvider } from './lib/auth';
import { useLocation } from './lib/router';
import { trackPageView } from './lib/analytics';
import { LegalNoticesPage, PrivacyPage } from './pages/LegalPages';
import { AdminPage } from './pages/AdminPage';
import { AssistantPage } from './pages/AssistantPage';
import { CountryPage } from './pages/CountryPage';
import { ErrorDemo } from './pages/ErrorDemo';
import { HomePage } from './pages/HomePage';
import { LibraryPage } from './pages/LibraryPage';
import { LoginPage } from './pages/LoginPage';
import { MapPage } from './pages/MapPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { SignupPage } from './pages/SignupPage';
import { SupportPage } from './pages/SupportPage';
import { StatisticsPage } from './pages/StatisticsPage';

function withChrome(page: ReactNode, footer = true) {
  return (
    <>
      <SiteHeader />
      {page}
      {footer && <SiteFooter />}
    </>
  );
}

function Routes() {
  const { path } = useLocation();
  const pays = /^\/pays\/([A-Za-z]{3})\/?$/.exec(path);

  useEffect(() => {
    trackPageView(path);
  }, [path]);

  if (path === '/') return withChrome(<HomePage />);
  if (path === '/carte') return withChrome(<MapPage />, false);
  if (pays) return withChrome(<CountryPage code={pays[1].toUpperCase()} />);
  if (path === '/bibliotheque') return withChrome(<LibraryPage />);
  if (path === '/aide') return withChrome(<SupportPage />);
  if (path === '/mentions-legales') return withChrome(<LegalNoticesPage />);
  if (path === '/confidentialite') return withChrome(<PrivacyPage />);
  if (path === '/statistiques') return withChrome(<StatisticsPage />);
  if (path === '/assistant') return withChrome(<AssistantPage />);
  if (path === '/connexion') return <LoginPage />;
  if (path === '/inscription') return <SignupPage />;
  if (path === '/admin') return withChrome(<AdminPage />, false);
  if (path === '/demo-erreurs') return <ErrorDemo />;
  return withChrome(<NotFoundPage />);
}

export function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <Routes />
        <ChatWidget />
      </AuthProvider>
    </ErrorBoundary>
  );
}
