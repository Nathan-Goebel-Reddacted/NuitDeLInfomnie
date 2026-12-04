import { useLayoutEffect, useRef, useState } from 'react';
import {
  CATEGORIES,
  COULEURS_NIVEAU,
  type CategorieId,
  type DonneesDangers,
  type PaysDanger,
} from '../../domain/danger';
import { RiskBadge } from './RiskBadge';

interface HoverCardProps {
  nom: string;
  pays: PaysDanger | undefined;
  categorie: CategorieId;
  donnees: DonneesDangers;
  point: { x: number; y: number };
  bounds: { width: number; height: number };
}

const OFFSET = 18;

export function HoverCard({ nom, pays, categorie, donnees, point, bounds }: HoverCardProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 300, height: 120 });

  useLayoutEffect(() => {
    const el = ref.current;
    if (el && (el.offsetWidth !== size.width || el.offsetHeight !== size.height)) {
      setSize({ width: el.offsetWidth, height: el.offsetHeight });
    }
  });

  const left =
    point.x + OFFSET + size.width > bounds.width ? point.x - OFFSET - size.width : point.x + OFFSET;
  const top = Math.min(Math.max(point.y - size.height / 2, 8), bounds.height - size.height - 8);
  const courante = pays?.categories[categorie];

  return (
    <div
      ref={ref}
      className={`hover-card${courante ? '' : ' hover-card--empty'}`}
      style={{ left: Math.max(left, 8), top }}
      aria-hidden="true"
    >
      {pays && courante ? (
        <>
          {pays.zone && <img className="hover-card__image" src={pays.zone.image.fichier} alt="" />}
          <div className="hover-card__body">
            <div className="hover-card__head">
              <strong>{nom}</strong>
              <RiskBadge niveau={courante.niveau} libelle={donnees.niveaux[courante.niveau]} />
            </div>
            <p className="hover-card__category">{donnees.categories[categorie].nom}</p>
            <p className="hover-card__why">{courante.texte}</p>
            {pays.zone && <p className="hover-card__zone">Photo : {pays.zone.nom}</p>}
            <ul className="hover-card__levels">
              {CATEGORIES.filter((id) => id !== 'global').map((id) => {
                const c = pays.categories[id];
                return (
                  <li key={id}>
                    <span
                      className="hover-card__dot"
                      style={{ background: c ? COULEURS_NIVEAU[c.niveau] : '#e2e8f0' }}
                    />
                    {donnees.categories[id].nom}
                  </li>
                );
              })}
            </ul>
            <p className="hover-card__hint">Cliquez pour voir le détail et les conseils</p>
          </div>
        </>
      ) : (
        <div className="hover-card__body">
          <strong>{nom}</strong>
          <p className="hover-card__hint">Pas de données pour cette catégorie</p>
        </div>
      )}
    </div>
  );
}
