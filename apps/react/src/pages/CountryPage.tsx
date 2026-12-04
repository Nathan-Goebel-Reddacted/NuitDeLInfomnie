import { CategoryIcon } from '../components/Dangers/CategoryIcon';
import { RiskBadge } from '../components/Dangers/RiskBadge';
import { WorldMapSvg } from '../components/WorldMap/WorldMapSvg';
import {
  CATEGORIES,
  COULEURS_NIVEAU,
  GROUPES_ESPECES,
  formatNombre,
  type CategorieId,
  type CategoriePays,
  type DonneesDangers,
  type Indicateur,
} from '../domain/danger';
import { useAtlas } from '../lib/data';
import { Link, navigate, useLocation } from '../lib/router';
import { usePageTitle } from '../lib/usePageTitle';
import './CountryPage.css';

function valeurAffichee(indicateur: Indicateur): string {
  const valeur = formatNombre(indicateur.valeur);
  if (!indicateur.unite) return valeur;
  return indicateur.unite.startsWith('/')
    ? `${valeur}${indicateur.unite}`
    : `${valeur} ${indicateur.unite}`;
}

function Indicateurs({ details, donnees }: { details: CategoriePays; donnees: DonneesDangers }) {
  if (!details.indicateurs?.length) return null;
  return (
    <section className="country-block">
      <h3>Indicateurs</h3>
      <div className="country-indicators">
        {details.indicateurs.map((indicateur) => (
          <article key={indicateur.id} className="card country-indicator">
            <div className="country-indicator__head">
              <h4>{indicateur.nom}</h4>
              <RiskBadge niveau={indicateur.niveau} libelle={donnees.niveaux[indicateur.niveau]} />
            </div>
            <p className="country-indicator__value">
              {valeurAffichee(indicateur)}
              {indicateur.annee && <span> en {indicateur.annee}</span>}
            </p>
            {indicateur.unite === '/10' && (
              <div className="country-indicator__bar" aria-hidden="true">
                <span
                  style={{
                    width: `${Math.min(100, indicateur.valeur * 10)}%`,
                    background: COULEURS_NIVEAU[indicateur.niveau],
                  }}
                />
              </div>
            )}
            {indicateur.conseil && indicateur.niveau >= 2 && (
              <p className="country-indicator__advice">
                <strong>Se protéger : </strong>
                {indicateur.conseil}
              </p>
            )}
          </article>
        ))}
      </div>
    </section>
  );
}

function Maladies({ details, donnees }: { details: CategoriePays; donnees: DonneesDangers }) {
  if (!details.maladies?.length) return null;
  return (
    <section className="country-block">
      <h3>Maladies à connaître</h3>
      <div className="country-cards">
        {details.maladies.map((risque) => {
          const maladie = donnees.maladies[risque.maladie];
          if (!maladie) return null;
          return (
            <article key={risque.maladie} className="card country-card">
              <h4>{maladie.nom}</h4>
              <p>{risque.detail}</p>
              <dl>
                <dt>Transmission</dt>
                <dd>{maladie.transmission}</dd>
                <dt>Se protéger</dt>
                <dd>{maladie.prevention}</dd>
              </dl>
              <a href={maladie.source} target="_blank" rel="noreferrer">
                Fiche de l'OMS ↗
              </a>
            </article>
          );
        })}
      </div>
    </section>
  );
}

function Especes({ details, donnees }: { details: CategoriePays; donnees: DonneesDangers }) {
  if (!details.especes?.length) return null;
  return (
    <>
      {GROUPES_ESPECES.map((groupe) => {
        const especes = details.especes?.filter((e) => e.groupe === groupe.id) ?? [];
        if (especes.length === 0) return null;
        return (
          <section key={groupe.id} className="country-block">
            <h3>
              {groupe.nom} ({especes.length})
            </h3>
            <div className="country-cards">
              {especes.map((presente) => {
                const espece = donnees.especes[presente.id];
                if (!espece) return null;
                return (
                  <article key={presente.id} className="card country-card">
                    <h4>
                      {espece.nom} <i>{espece.latin}</i>
                    </h4>
                    <p>{espece.danger}</p>
                    <p className="country-card__meta">
                      {presente.observations.toLocaleString('fr-FR')} observations depuis 2000 ·{' '}
                      <Link to={`/bibliotheque?espece=${presente.id}`}>
                        Voir dans la bibliothèque
                      </Link>
                    </p>
                  </article>
                );
              })}
            </div>
          </section>
        );
      })}
    </>
  );
}

function categorieDepuis(valeur: string | null, disponibles: CategorieId[]): CategorieId {
  if (valeur && disponibles.includes(valeur as CategorieId)) return valeur as CategorieId;
  return disponibles.find((c) => c !== 'global') ?? 'global';
}

export function CountryPage({ code }: { code: string }) {
  const { atlas, error, retry } = useAtlas();
  const { search } = useLocation();
  const pays = atlas?.parCode.get(code);
  usePageTitle(pays ? `${pays.nom} : dangers et conseils` : 'Fiche pays');

  if (error) {
    return (
      <main className="container country-empty">
        <p className="alert">Impossible de charger les données.</p>
        <button type="button" className="btn btn--primary" onClick={retry}>
          Réessayer
        </button>
      </main>
    );
  }
  if (!atlas) return <main className="container country-empty" aria-busy="true" />;
  if (!pays) {
    return (
      <main className="container country-empty">
        <h1>Pays introuvable</h1>
        <p>Le code « {code} » ne correspond à aucun pays de la carte.</p>
        <Link to="/carte" className="btn btn--primary">
          Retour à la carte
        </Link>
      </main>
    );
  }

  const { donnees } = atlas;
  const danger = pays.danger;
  const disponibles = CATEGORIES.filter((c) => danger?.categories[c]);
  const categorie = categorieDepuis(search.get('categorie'), disponibles);
  const details = danger?.categories[categorie];
  const global = danger?.categories.global;
  const info = donnees.categories[categorie];
  const index = atlas.pays.findIndex((p) => p.code === code);
  const precedent = atlas.pays[(index - 1 + atlas.pays.length) % atlas.pays.length];
  const suivant = atlas.pays[(index + 1) % atlas.pays.length];

  const choisir = (id: CategorieId) => navigate(`/pays/${code}?categorie=${id}`, { replace: true });

  return (
    <main className="container country-page">
      <Link to={`/carte?pays=${code}`} className="btn btn--ghost country-back">
        ← Retour à la carte
      </Link>

      <section className="country-hero">
        {danger?.zone ? (
          <figure className="country-hero__photo">
            <img src={danger.zone.image.fichier} alt={`${danger.zone.nom} (${pays.nom})`} />
            <figcaption>
              Photo : {danger.zone.image.auteur},{' '}
              {danger.zone.image.licenceUrl ? (
                <a href={danger.zone.image.licenceUrl} target="_blank" rel="noreferrer">
                  {danger.zone.image.licence}
                </a>
              ) : (
                danger.zone.image.licence
              )}
              , via{' '}
              <a href={danger.zone.image.page} target="_blank" rel="noreferrer">
                Wikimedia Commons
              </a>
            </figcaption>
          </figure>
        ) : (
          <div className="country-hero__photo country-hero__photo--empty" />
        )}
        <div className="country-hero__text">
          <div className="country-hero__title">
            <h1>{pays.nom}</h1>
            {global && (
              <RiskBadge
                niveau={global.niveau}
                libelle={`${donnees.niveaux[global.niveau]} (global)`}
              />
            )}
          </div>
          {global && <p className="country-hero__lead">{global.texte}</p>}
          {danger?.zone && (
            <div className="country-zone">
              <p className="eyebrow">Zone à risque</p>
              <h2>{danger.zone.nom}</h2>
              <p>{danger.zone.pourquoi}</p>
            </div>
          )}
          {disponibles.length > 0 ? (
            <ul className="country-switch" aria-label="Niveau par catégorie">
              {disponibles.map((id) => {
                const c = danger!.categories[id]!;
                return (
                  <li key={id}>
                    <button
                      type="button"
                      aria-pressed={id === categorie}
                      onClick={() => choisir(id)}
                    >
                      <span>{donnees.categories[id].nom}</span>
                      <RiskBadge niveau={c.niveau} libelle={donnees.niveaux[c.niveau]} />
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="alert">Nous n'avons pas encore de données pour ce pays.</p>
          )}
        </div>
      </section>

      <div className="country-layout">
        <div className="country-detail">
          <header className="country-detail__head">
            <CategoryIcon categorie={categorie} />
            <div>
              <p className="eyebrow">{info.nom}</p>
              <h2>{details?.texte ?? 'Pas de données pour cette catégorie.'}</h2>
            </div>
          </header>
          {details && (
            <>
              <Maladies details={details} donnees={donnees} />
              <Indicateurs details={details} donnees={donnees} />
              <Especes details={details} donnees={donnees} />
            </>
          )}
          <p className="country-sources">
            Sources :{' '}
            {info.sources.map((id, i) => (
              <span key={id}>
                {i > 0 && ' · '}
                <a href={donnees.sources[id].url} target="_blank" rel="noreferrer">
                  {donnees.sources[id].nom}
                </a>
              </span>
            ))}
          </p>
        </div>

        <aside className="country-aside">
          <div className="card country-minimap">
            <WorldMapSvg
              pays={atlas.pays}
              categorie={categorie}
              highlight={code}
              label={`Carte « ${info.nom} », ${pays.nom} mis en évidence`}
            />
            <Link
              to={`/carte?pays=${code}${categorie === 'global' ? '' : `&categorie=${categorie}`}`}
            >
              Ouvrir sur la carte →
            </Link>
          </div>
          <div className="card country-others">
            <h3>Les autres dangers</h3>
            {disponibles
              .filter((id) => id !== categorie && id !== 'global')
              .map((id) => (
                <button key={id} type="button" onClick={() => choisir(id)}>
                  <span className="country-others__head">
                    <strong>{donnees.categories[id].nom}</strong>
                    <RiskBadge
                      niveau={danger!.categories[id]!.niveau}
                      libelle={donnees.niveaux[danger!.categories[id]!.niveau]}
                    />
                  </span>
                  <span className="country-others__text">{danger!.categories[id]!.texte}</span>
                </button>
              ))}
          </div>
          <p className="country-disclaimer">{donnees.avertissement}</p>
        </aside>
      </div>

      <nav className="country-nav" aria-label="Autres pays">
        <Link to={`/pays/${precedent.code}`} className="btn btn--ghost">
          ← {precedent.nom}
        </Link>
        <Link to={`/pays/${suivant.code}`} className="btn btn--ghost">
          {suivant.nom} →
        </Link>
      </nav>
    </main>
  );
}
