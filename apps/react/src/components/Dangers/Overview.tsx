import {
  COULEURS_NIVEAU,
  texteSurNiveau,
  type CategorieId,
  type DonneesDangers,
  type NiveauRisque,
} from '../../domain/danger';
import { RiskBadge } from './RiskBadge';

interface OverviewProps {
  donnees: DonneesDangers;
  categorie: CategorieId;
  noms: Record<string, string>;
  onSelect: (code: string) => void;
}

export function Overview({ donnees, categorie, noms, onSelect }: OverviewProps) {
  const info = donnees.categories[categorie];
  const pays = donnees.pays
    .flatMap((p) => {
      const c = p.categories[categorie];
      return c ? [{ code: p.code, niveau: c.niveau }] : [];
    })
    .sort(
      (a, b) => b.niveau - a.niveau || (noms[a.code] ?? '').localeCompare(noms[b.code] ?? '', 'fr'),
    );

  return (
    <div className="overview">
      <h2>Dangers dans le monde</h2>
      <p className="overview__intro">
        Choisissez une catégorie au-dessus de la carte. Survolez un pays pour un aperçu, cliquez
        dessus pour le détail et les conseils de prévention.
      </p>
      <section className="country-panel__zone">
        <h3>{info.nom}</h3>
        <p>{info.description}</p>
      </section>
      <ul className="overview__counts" aria-label="Nombre de pays par niveau">
        {([4, 3, 2, 1] as NiveauRisque[]).map((n) => (
          <li key={n} style={{ background: COULEURS_NIVEAU[n], color: texteSurNiveau(n) }}>
            <strong>{pays.filter((p) => p.niveau === n).length}</strong>
            <span>{donnees.niveaux[n]}</span>
          </li>
        ))}
      </ul>
      <h3>Pays classés ({pays.length})</h3>
      <ul className="overview__list">
        {pays.map((p) => (
          <li key={p.code}>
            <button type="button" onClick={() => onSelect(p.code)}>
              <span className="overview__name">{noms[p.code] ?? p.code}</span>
              <RiskBadge niveau={p.niveau} libelle={donnees.niveaux[p.niveau]} />
            </button>
          </li>
        ))}
      </ul>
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
      <p className="country-panel__disclaimer">
        {donnees.avertissement} Mise à jour : {donnees.miseAJour}.
      </p>
    </div>
  );
}
