import {
  CATEGORIES,
  GROUPES_ESPECES,
  formatNombre,
  type CategorieId,
  type CategoriePays,
  type DonneesDangers,
  type PaysDanger,
} from '../../domain/danger';
import { Link } from '../../lib/router';
import { RiskBadge } from './RiskBadge';

interface CountryPanelProps {
  code: string;
  nom: string;
  pays: PaysDanger | undefined;
  categorie: CategorieId;
  donnees: DonneesDangers;
  onCategorie: (categorie: CategorieId) => void;
  onClose: () => void;
}

function Details({ details, donnees }: { details: CategoriePays; donnees: DonneesDangers }) {
  return (
    <>
      {details.maladies && details.maladies.length > 0 && (
        <section>
          <h4 className="country-panel__subtitle">Maladies à connaître</h4>
          <ul className="country-panel__risks">
            {details.maladies.map((risque) => {
              const maladie = donnees.maladies[risque.maladie];
              return (
                <li key={risque.maladie} className="risk-item">
                  <h5>{maladie.nom}</h5>
                  <p>{risque.detail}</p>
                  <dl>
                    <dt>Transmission</dt>
                    <dd>{maladie.transmission}</dd>
                    <dt>Se protéger</dt>
                    <dd>{maladie.prevention}</dd>
                  </dl>
                  <a href={maladie.source} target="_blank" rel="noreferrer">
                    Fiche de l'OMS
                  </a>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {details.indicateurs && details.indicateurs.length > 0 && (
        <section>
          <h4 className="country-panel__subtitle">Indicateurs</h4>
          <ul className="country-panel__risks">
            {details.indicateurs.map((indicateur) => (
              <li key={indicateur.id} className="risk-item">
                <div className="risk-item__head">
                  <h5>{indicateur.nom}</h5>
                  <RiskBadge
                    niveau={indicateur.niveau}
                    libelle={donnees.niveaux[indicateur.niveau]}
                  />
                </div>
                <p className="risk-item__value">
                  {formatNombre(indicateur.valeur)}
                  {indicateur.unite.startsWith('/') ? indicateur.unite : ` ${indicateur.unite}`}
                  {indicateur.annee && <span> ({indicateur.annee})</span>}
                </p>
                {indicateur.conseil && indicateur.niveau >= 2 && (
                  <p className="risk-item__advice">
                    <strong>Se protéger : </strong>
                    {indicateur.conseil}
                  </p>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      {details.especes &&
        GROUPES_ESPECES.map((groupe) => {
          const especes = details.especes?.filter((e) => e.groupe === groupe.id) ?? [];
          if (especes.length === 0) return null;
          return (
            <section key={groupe.id}>
              <h4 className="country-panel__subtitle">
                {groupe.nom} ({especes.length})
              </h4>
              <ul className="country-panel__risks">
                {especes.map((presente) => {
                  const espece = donnees.especes[presente.id];
                  return (
                    <li key={presente.id} className="risk-item">
                      <h5>
                        {espece.nom} <i className="risk-item__latin">{espece.latin}</i>
                      </h5>
                      <p>{espece.danger}</p>
                      <p className="risk-item__meta">
                        {presente.observations.toLocaleString('fr-FR')} observations depuis 2000
                      </p>
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
    </>
  );
}

export function CountryPanel({
  code,
  nom,
  pays,
  categorie,
  donnees,
  onCategorie,
  onClose,
}: CountryPanelProps) {
  const details = pays?.categories[categorie];
  const info = donnees.categories[categorie];

  return (
    <article className="country-panel" aria-labelledby="country-panel-title">
      <button type="button" className="country-panel__back" onClick={onClose}>
        ← Tous les pays
      </button>
      <header className="country-panel__header">
        <h2 id="country-panel-title">{nom}</h2>
        {details && <RiskBadge niveau={details.niveau} libelle={donnees.niveaux[details.niveau]} />}
      </header>

      {!pays ? (
        <p className="country-panel__empty">Nous n'avons pas encore de données pour ce pays.</p>
      ) : (
        <>
          <Link to={`/pays/${code}`} className="btn btn--primary country-panel__full">
            Voir la fiche complète
          </Link>
          <ul className="country-panel__categories" aria-label="Niveau par catégorie">
            {CATEGORIES.map((id) => {
              const c = pays.categories[id];
              return (
                <li key={id}>
                  <button
                    type="button"
                    aria-pressed={id === categorie}
                    onClick={() => onCategorie(id)}
                  >
                    <span>{donnees.categories[id].nom}</span>
                    {c ? (
                      <RiskBadge niveau={c.niveau} libelle={donnees.niveaux[c.niveau]} />
                    ) : (
                      <span className="country-panel__na">Pas de données</span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>

          {pays.zone && (
            <>
              <figure className="country-panel__figure">
                <img src={pays.zone.image.fichier} alt={`${pays.zone.nom} (${nom})`} />
                <figcaption>
                  Photo : {pays.zone.image.auteur},{' '}
                  {pays.zone.image.licenceUrl ? (
                    <a href={pays.zone.image.licenceUrl} target="_blank" rel="noreferrer">
                      {pays.zone.image.licence}
                    </a>
                  ) : (
                    pays.zone.image.licence
                  )}
                  , via{' '}
                  <a href={pays.zone.image.page} target="_blank" rel="noreferrer">
                    Wikimedia Commons
                  </a>
                </figcaption>
              </figure>
              <section className="country-panel__zone">
                <h3>Zone à risque : {pays.zone.nom}</h3>
                <p>{pays.zone.pourquoi}</p>
              </section>
            </>
          )}

          <section className="country-panel__section">
            <h3>{info.nom}</h3>
            {details ? (
              <>
                <p className="country-panel__summary">{details.texte}</p>
                <Details details={details} donnees={donnees} />
              </>
            ) : (
              <p className="country-panel__empty">Pas de données pour cette catégorie.</p>
            )}
            <p className="country-panel__sources">
              Sources :{' '}
              {info.sources.map((id, index) => (
                <span key={id}>
                  {index > 0 && ' · '}
                  <a href={donnees.sources[id].url} target="_blank" rel="noreferrer">
                    {donnees.sources[id].nom}
                  </a>
                </span>
              ))}
            </p>
          </section>
        </>
      )}

      <p className="country-panel__disclaimer">{donnees.avertissement}</p>
    </article>
  );
}
