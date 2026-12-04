import { COULEURS_NIVEAU, texteSurNiveau, type NiveauRisque } from '../../domain/danger';

interface RiskBadgeProps {
  niveau: NiveauRisque;
  libelle: string;
}

export function RiskBadge({ niveau, libelle }: RiskBadgeProps) {
  return (
    <span
      className="risk-badge"
      style={{ background: COULEURS_NIVEAU[niveau], color: texteSurNiveau(niveau) }}
    >
      {libelle}
    </span>
  );
}
