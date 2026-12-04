import { Link } from '../lib/router';
import { usePageTitle } from '../lib/usePageTitle';

export function NotFoundPage() {
  usePageTitle('Page introuvable');
  return (
    <main className="container page-error">
      <p className="eyebrow">Erreur 404</p>
      <h1>Cette page n'existe pas</h1>
      <p>Le lien est peut-être incorrect ou la page a été déplacée.</p>
      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
        <Link to="/" className="btn btn--primary">
          Retour à l'accueil
        </Link>
        <Link to="/carte" className="btn btn--ghost">
          Ouvrir la carte
        </Link>
      </div>
    </main>
  );
}
