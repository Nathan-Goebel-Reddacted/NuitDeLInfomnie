import './Header.css';

const LINKS = [{ href: '/carte', label: 'Carte' }];

export function Header() {
  const current = window.location.pathname;

  return (
    <header className="site-header">
      <a className="site-header__brand" href="/">
        EpiVigile
      </a>
      <nav className="site-header__nav" aria-label="Navigation principale">
        {LINKS.map((link) => (
          <a
            key={link.href}
            className="site-header__link"
            href={link.href}
            aria-current={current === link.href ? 'page' : undefined}
          >
            {link.label}
          </a>
        ))}
      </nav>
    </header>
  );
}
