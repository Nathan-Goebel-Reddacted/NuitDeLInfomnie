import { CategoryIcon } from '../components/Dangers/CategoryIcon';
import { RiskBadge } from '../components/Dangers/RiskBadge';
import { WorldMapSvg } from '../components/WorldMap/WorldMapSvg';
import { CATEGORIES, COULEURS_NIVEAU, type NiveauRisque } from '../domain/danger';
import { useAtlas } from '../lib/data';
import { Link } from '../lib/router';
import { usePageTitle } from '../lib/usePageTitle';
import './HomePage.css';

const ZONES_MISES_EN_AVANT = ['BGD', 'PHL', 'BRA'];
const PAYS_SURVOLE = 'IND';
const NIVEAUX: NiveauRisque[] = [1, 2, 3, 4];

export function HomePage() {
  usePageTitle('Les dangers du monde, pays par pays');
  const { atlas } = useAtlas();
  const donnees = atlas?.donnees;
  const survole = atlas?.parCode.get(PAYS_SURVOLE);
  const global = survole?.danger?.categories.global;

  return (
    <main className="home">
      <section className="container home-hero">
        <div className="home-hero__text">
          <span className="pill">
            {atlas ? `${atlas.donnees.pays.length} pays` : 'Tous les pays'} · 5 catégories de
            dangers
          </span>
          <h1>
            Savoir où l'on met les pieds, <span>avant de partir.</span>
          </h1>
          <p className="home-hero__lead">
            EpiVigile rassemble sur une seule carte les risques sanitaires, les catastrophes
            naturelles, la pollution et la faune dangereuse de chaque pays, avec des conseils
            concrets pour s'en protéger.
          </p>
          <div className="home-hero__actions">
            <Link to="/carte" className="btn btn--primary btn--large">
              Explorer la carte
              <svg
                aria-hidden="true"
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </Link>
            <a href="#etapes" className="btn btn--ghost btn--large">
              Comment ça marche
            </a>
          </div>
        </div>

        <div className="home-hero__visual">
          <div className="home-map card">
            <div className="home-map__tabs" aria-hidden="true">
              {CATEGORIES.slice(0, 4).map((id, index) => (
                <span key={id} className={index === 0 ? 'is-active' : undefined}>
                  {donnees?.categories[id].nom}
                </span>
              ))}
            </div>
            {atlas ? (
              <Link to="/carte" aria-label="Ouvrir la carte des dangers">
                <WorldMapSvg
                  pays={atlas.pays}
                  categorie="global"
                  highlight={PAYS_SURVOLE}
                  label="Carte du monde colorée selon le niveau de risque global de chaque pays"
                />
              </Link>
            ) : (
              <div className="home-map__placeholder" />
            )}
            <ul className="home-map__legend" aria-label="Légende">
              {NIVEAUX.map((n) => (
                <li key={n}>
                  <span className="swatch" style={{ background: COULEURS_NIVEAU[n] }} />
                  {donnees?.niveaux[n]}
                </li>
              ))}
            </ul>
          </div>
          {survole?.danger?.zone && global && donnees && (
            <Link to={`/pays/${survole.code}`} className="home-hover">
              <img src={survole.danger.zone.image.fichier} alt="" />
              <span className="home-hover__body">
                <span className="home-hover__head">
                  <strong>{survole.nom}</strong>
                  <RiskBadge niveau={global.niveau} libelle={donnees.niveaux[global.niveau]} />
                </span>
                <span className="home-hover__text">
                  {survole.danger.zone.nom} : {survole.danger.zone.pourquoi}
                </span>
              </span>
            </Link>
          )}
        </div>
      </section>

      <section id="categories" className="container home-section">
        <h2>Quatre familles de dangers, un indice global</h2>
        <p className="home-section__lead">
          Chaque onglet de la carte recolore le monde selon une catégorie. Les niveaux sont calculés
          à partir d'indices officiels.
        </p>
        <div className="home-grid home-grid--4">
          {CATEGORIES.filter((id) => id !== 'global').map((id) => (
            <Link key={id} to={`/carte?categorie=${id}`} className="card home-category">
              <CategoryIcon categorie={id} />
              <h3>{donnees?.categories[id].nom}</h3>
              <p>{donnees?.categories[id].description}</p>
              <span className="home-category__sources">
                {donnees?.categories[id].sources
                  .map((s) => donnees.sources[s].nom.split(',')[0].split(' (')[0])
                  .join(' · ')}
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section className="container home-section">
        <div className="home-section__head">
          <div>
            <h2>Des zones à risque, expliquées</h2>
            <p className="home-section__lead">
              Chaque pays est illustré par un lieu concret et la raison de sa dangerosité.
            </p>
          </div>
          <Link to="/carte" className="home-more">
            Voir les {atlas?.donnees.pays.length ?? ''} pays →
          </Link>
        </div>
        <div className="home-grid home-grid--3">
          {atlas &&
            ZONES_MISES_EN_AVANT.map((code) => atlas.parCode.get(code))
              .filter((p) => p?.danger?.zone)
              .map((p) => {
                const zone = p!.danger!.zone!;
                const niveau = p!.danger!.categories.global?.niveau;
                return (
                  <Link key={p!.code} to={`/pays/${p!.code}`} className="card home-zone">
                    <img src={zone.image.fichier} alt={`${zone.nom} (${p!.nom})`} />
                    <span className="home-zone__body">
                      <span className="home-zone__head">
                        <h3>
                          {p!.nom} · {zone.nom}
                        </h3>
                        {niveau && (
                          <RiskBadge niveau={niveau} libelle={atlas.donnees.niveaux[niveau]} />
                        )}
                      </span>
                      <p>{zone.pourquoi}</p>
                    </span>
                  </Link>
                );
              })}
        </div>
      </section>

      <section id="etapes" className="container home-section">
        <div className="home-steps">
          <h2>Trois gestes pour préparer son voyage</h2>
          <ol>
            <li>
              <span>01</span>
              <h3>Choisir une catégorie</h3>
              <p>
                Global, sanitaire, catastrophes, environnement ou faune : la carte se recolore
                aussitôt.
              </p>
            </li>
            <li>
              <span>02</span>
              <h3>Survoler un pays</h3>
              <p>
                Une carte apparaît avec la photo d'une zone à risque et ce qui la rend dangereuse.
              </p>
            </li>
            <li>
              <span>03</span>
              <h3>Ouvrir la fiche</h3>
              <p>
                Indicateurs détaillés, maladies, espèces présentes et conseils pour se protéger.
              </p>
            </li>
          </ol>
          <Link to="/carte" className="btn btn--large home-steps__cta">
            Ouvrir la carte
          </Link>
        </div>
      </section>

      <section id="sources" className="container home-section home-sources">
        <p className="eyebrow">Données issues de sources ouvertes</p>
        <div className="home-grid home-grid--4">
          {donnees &&
            Object.entries(donnees.sources).map(([id, source]) => (
              <a
                key={id}
                href={source.url}
                target="_blank"
                rel="noreferrer"
                className="card home-source"
              >
                <strong>{source.nom}</strong>
                <span>{new URL(source.url).hostname.replace('www.', '')} ↗</span>
              </a>
            ))}
          <a
            href="https://commons.wikimedia.org"
            target="_blank"
            rel="noreferrer"
            className="card home-source"
          >
            <strong>Wikimedia Commons, photos sous licence libre</strong>
            <span>commons.wikimedia.org ↗</span>
          </a>
        </div>
      </section>
    </main>
  );
}
