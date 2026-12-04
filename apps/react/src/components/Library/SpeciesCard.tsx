import { useId } from 'react';
import type { Espece } from '../../domain/danger';
import { Link } from '../../lib/router';

const GROUPES: Record<Espece['groupe'], string> = {
  animaux: 'Animal dangereux',
  vecteurs: 'Vecteur de maladies',
  plantes: 'Plante toxique',
};

export interface PaysPresence {
  code: string;
  nom: string;
}

interface SpeciesCardProps {
  id: string;
  espece: Espece;
  pays: PaysPresence[];
  open: boolean;
  onToggle: () => void;
}

export function SpeciesCard({ id, espece, pays, open, onToggle }: SpeciesCardProps) {
  const panelId = useId();
  return (
    <article className={`card species-card species-card--${espece.groupe}`} id={`espece-${id}`}>
      <span className="species-card__type">{GROUPES[espece.groupe]}</span>
      <h2>{espece.nom}</h2>
      <p className="species-card__latin">{espece.latin}</p>
      <p>{espece.danger}</p>
      <button
        type="button"
        className="species-card__toggle"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={onToggle}
      >
        {pays.length === 0
          ? 'Aucun pays recensé'
          : `Présente dans ${pays.length} pays ${open ? '▴' : '▾'}`}
      </button>
      {open && pays.length > 0 && (
        <ul id={panelId} className="species-card__countries">
          {pays.map((p) => (
            <li key={p.code}>
              <Link to={`/pays/${p.code}?categorie=faune`}>{p.nom}</Link>
            </li>
          ))}
        </ul>
      )}
    </article>
  );
}
