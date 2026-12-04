import { AccountsPanel } from '../components/Admin/AccountsPanel';
import { LogsPanel } from '../components/Admin/LogsPanel';
import { useAuth } from '../lib/auth';
import { Link, useLocation } from '../lib/router';
import { usePageTitle } from '../lib/usePageTitle';
import './AdminPage.css';

type Onglet = 'journal' | 'comptes';

const ONGLETS: { id: Onglet; label: string; titre: string; description: string }[] = [
  {
    id: 'journal',
    label: 'Journal',
    titre: 'Journal du site',
    description:
      "Erreurs et événements remontés par le front et l'API, collectés par Grafana Loki.",
  },
  {
    id: 'comptes',
    label: 'Comptes',
    titre: 'Gestion des comptes',
    description: 'Créez des comptes et choisissez qui peut accéder à l’administration.',
  },
];

const GRAFANA_URL = import.meta.env.DEV ? 'http://localhost:3001' : null;

function Verrou({ titre, texte, connexion }: { titre: string; texte: string; connexion: boolean }) {
  return (
    <main className="container admin admin--locked">
      <div className="card admin-locked">
        <span className="admin-locked__icon" aria-hidden="true">
          <svg
            width="26"
            height="26"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <rect x="4.5" y="10.5" width="15" height="10" rx="2.5" />
            <path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" />
          </svg>
        </span>
        <h1>{titre}</h1>
        <p>{texte}</p>
        {connexion ? (
          <Link to="/connexion?retour=/admin" className="btn btn--primary btn--large">
            Se connecter
          </Link>
        ) : (
          <Link to="/" className="btn btn--secondary btn--large">
            Retour à l'accueil
          </Link>
        )}
      </div>
    </main>
  );
}

export function AdminPage() {
  usePageTitle('Administration');
  const { user, ready } = useAuth();
  const { search } = useLocation();
  const onglet: Onglet = search.get('onglet') === 'comptes' ? 'comptes' : 'journal';
  const actif = ONGLETS.find((o) => o.id === onglet)!;

  if (!ready) return <main className="container admin" aria-busy="true" />;
  if (!user) {
    return (
      <Verrou
        titre="Espace réservé"
        texte="Connectez-vous avec un compte administrateur pour accéder à cette page."
        connexion
      />
    );
  }
  if (user.role !== 'admin') {
    return (
      <Verrou
        titre="Accès réservé aux administrateurs"
        texte="Votre compte n'a pas les droits d'administration. Demandez à un administrateur de vous les donner."
        connexion={false}
      />
    );
  }

  return (
    <main className="container admin">
      <header className="admin__head">
        <div>
          <p className="eyebrow">Administration</p>
          <h1>{actif.titre}</h1>
          <p className="admin__lead">{actif.description}</p>
        </div>
        {GRAFANA_URL && onglet === 'journal' && (
          <a className="btn btn--secondary" href={GRAFANA_URL} target="_blank" rel="noreferrer">
            Ouvrir Grafana ↗
          </a>
        )}
      </header>

      <nav className="admin-tabs" aria-label="Sections de l'administration">
        {ONGLETS.map((o) => (
          <Link
            key={o.id}
            to={o.id === 'journal' ? '/admin' : `/admin?onglet=${o.id}`}
            aria-current={o.id === onglet ? 'page' : undefined}
          >
            {o.label}
          </Link>
        ))}
      </nav>

      {onglet === 'journal' ? <LogsPanel /> : <AccountsPanel moi={user} />}
    </main>
  );
}
