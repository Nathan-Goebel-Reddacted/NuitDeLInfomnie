import { memo, useMemo } from 'react';
import { COULEURS_NIVEAU, COULEUR_SANS_DONNEES, type CategorieId } from '../../domain/danger';
import type { Pays } from '../../lib/data';

const WIDTH = 1000;
const HEIGHT = 392;
const NORTH = 84;
const LAT_SPAN = 141;

function point([lon, lat]: number[]): string {
  return `${(((lon + 180) / 360) * WIDTH).toFixed(1)},${(((NORTH - lat) / LAT_SPAN) * HEIGHT).toFixed(1)}`;
}

function toPath(geometry: GeoJSON.Geometry): string {
  const polygons =
    geometry.type === 'MultiPolygon'
      ? geometry.coordinates
      : geometry.type === 'Polygon'
        ? [geometry.coordinates]
        : [];
  return polygons
    .flatMap((polygon) => polygon.map((ring) => `M${ring.map(point).join('L')}Z`))
    .join('');
}

interface WorldMapSvgProps {
  pays: Pays[];
  categorie: CategorieId;
  highlight?: string;
  label: string;
  className?: string;
}

export const WorldMapSvg = memo(function WorldMapSvg({
  pays,
  categorie,
  highlight,
  label,
  className,
}: WorldMapSvgProps) {
  const paths = useMemo(() => pays.map((p) => ({ p, d: toPath(p.geometry) })), [pays]);
  const mis = paths.find(({ p }) => p.code === highlight);

  const fill = (p: Pays) => {
    const niveau = p.danger?.categories[categorie]?.niveau;
    return niveau ? COULEURS_NIVEAU[niveau] : COULEUR_SANS_DONNEES;
  };

  return (
    <svg
      className={className}
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      role="img"
      aria-label={label}
      style={{ display: 'block', width: '100%', height: 'auto' }}
    >
      {paths
        .filter(({ p }) => p.code !== highlight)
        .map(({ p, d }) => (
          <path key={p.code} d={d} fill={fill(p)} stroke="#ffffff" strokeWidth={0.5} />
        ))}
      {mis && <path d={mis.d} fill={fill(mis.p)} stroke="#383ef8" strokeWidth={2.4} />}
    </svg>
  );
});
