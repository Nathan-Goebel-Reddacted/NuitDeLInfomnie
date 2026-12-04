import { useEffect, useRef, useState } from 'react';
import { useAuth } from '../../lib/auth';
import { Link, navigate, useLocation } from '../../lib/router';
import { Logo } from './Logo';

const LIENS = [
  { to: '/', label: 'Accueil', actif: (path: string) => path === '/' },
  {
    to: '/carte',
    label: 'Carte',
    actif: (path: string) => path === '/carte' || path.startsWith('/pays/'),
  },
  { to: '/bibliotheque', label: 'Bibliothèque', actif: (path: string) => path === '/bibliotheque' },
  { to: '/assistant', label: 'Assistant', actif: (path: string) => path === '/assistant' },
  { to: '/aide', label: 'Aide', actif: (path: string) => path === '/aide' },
];

function initiales(prenom: string, nom: string): string {
  return `${prenom.charAt(0)}${nom.charAt(0)}`.toUpperCase();
}

function AccountMenu() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (event: MouseEvent) => {
      if (!ref.current?.contains(event.target as Node)) setOpen(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', escape);
    };
  }, [open]);

  if (!user) return null;

  const handleLogout = async () => {
    setOpen(false);
    await logout();
    navigate('/');
  };

  return (
    <div className="account" ref={ref}>
      <button
        type="button"
        className="account__button"
        aria-expanded={open}
        aria-haspopup="true"
        onClick={() => setOpen((v) => !v)}
      >
        <span className="account__avatar" aria-hidden="true">
          {initiales(user.first_name, user.last_name)}
        </span>
        {user.first_name}
      </button>
      {open && (
        <div className="account__menu">
          <p className="account__name">
            {user.first_name} {user.last_name}
          </p>
          <p className="account__email">{user.email}</p>
          {user.is_admin && (
            <Link to="/admin" className="account__link" onClick={() => setOpen(false)}>
              Administration
            </Link>
          )}
          <button type="button" className="btn btn--ghost account__logout" onClick={handleLogout}>
            Se déconnecter
          </button>
        </div>
      )}
    </div>
  );
}

export function SiteHeader() {
  const { path } = useLocation();
  const { user, ready } = useAuth();

  return (
    <header className="site-header">
      <div className="site-header__inner">
        <Logo />
        <nav aria-label="Navigation principale" className="site-header__nav">
          {LIENS.map((lien) => (
            <Link
              key={lien.to}
              to={lien.to}
              className="site-header__link"
              aria-current={lien.actif(path) ? 'page' : undefined}
            >
              {lien.label}
            </Link>
          ))}
        </nav>
        <div className="site-header__actions">
          {ready && user && <AccountMenu />}
          {ready && !user && (
            <>
              <Link to="/connexion" className="btn btn--secondary">
                Se connecter
              </Link>
              <Link to="/inscription" className="btn btn--primary">
                Créer un compte
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
