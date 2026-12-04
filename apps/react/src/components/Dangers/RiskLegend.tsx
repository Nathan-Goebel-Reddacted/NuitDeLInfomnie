import { COULEURS_NIVEAU, COULEUR_SANS_DONNEES, type NiveauRisque } from '../../domain/danger';

interface RiskLegendProps {
  titre: string;
  niveaux: Record<string, string>;
}

const ORDRE: NiveauRisque[] = [4, 3, 2, 1];

export function RiskLegend({ titre, niveaux }: RiskLegendProps) {
  return (
    <div className="risk-legend" role="group" aria-label="Légende des niveaux de risque">
      <p className="risk-legend__title">{titre}</p>
      <ul>
        {ORDRE.map((niveau) => (
          <li key={niveau}>
            <span className="risk-legend__swatch" style={{ background: COULEURS_NIVEAU[niveau] }} />
            {niveaux[niveau]}
          </li>
        ))}
        <li>
          <span className="risk-legend__swatch" style={{ background: COULEUR_SANS_DONNEES }} />
          Pas de données
        </li>
      </ul>
    </div>
  );
}
