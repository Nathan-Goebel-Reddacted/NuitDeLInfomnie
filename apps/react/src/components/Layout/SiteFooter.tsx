import { Link } from '../../lib/router';

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="container site-footer__inner">
        <span className="logo__text">EpiVigile</span>
        <p>
          Informations générales et indicatives. Elles ne remplacent ni un avis médical ni les
          conseils officiels aux voyageurs du ministère des Affaires étrangères.
        </p>
        <nav aria-label="Liens du pied de page" className="site-footer__links">
          <Link to="/carte">Carte</Link>
          <Link to="/bibliotheque">Bibliothèque</Link>
          <Link to="/aide">Aide</Link>
        </nav>
      </div>
    </footer>
  );
}
