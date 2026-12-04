import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import type { PathOptions } from 'leaflet';
import { CategoryTabs } from '../components/Dangers/CategoryTabs';
import { CountryPanel } from '../components/Dangers/CountryPanel';
import { HoverCard } from '../components/Dangers/HoverCard';
import { Overview } from '../components/Dangers/Overview';
import { RiskLegend } from '../components/Dangers/RiskLegend';
import '../components/Dangers/Dangers.css';
import { MapView } from '../components/Map';
import {
  CATEGORIES,
  COULEURS_NIVEAU,
  COULEUR_SANS_DONNEES,
  type CategorieId,
} from '../domain/danger';
import type { MapZone, Zone } from '../domain/zone';
import { useAtlas } from '../lib/data';
import { navigate, useLocation } from '../lib/router';
import { usePageTitle } from '../lib/usePageTitle';
import './MapPage.css';

const BORDER: PathOptions = { weight: 0.6, color: '#ffffff', opacity: 1, fillOpacity: 1 };
const HOVER_STYLE: PathOptions = { weight: 2, color: '#0e1240' };
const SELECTED_STYLE: PathOptions = { weight: 2.5, color: '#383ef8' };

interface Hover {
  zone: Zone;
  point: { x: number; y: number };
}

function categorieDepuis(valeur: string | null): CategorieId {
  return CATEGORIES.includes(valeur as CategorieId) ? (valeur as CategorieId) : 'global';
}

function normaliser(texte: string): string {
  return texte.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
}

export function MapPage() {
  usePageTitle('Carte des dangers');
  const { atlas, error, retry } = useAtlas();
  const { search } = useLocation();
  const categorie = categorieDepuis(search.get('categorie'));
  const selectedParam = search.get('pays')?.toUpperCase() ?? null;
  const selected = selectedParam && atlas?.parCode.has(selectedParam) ? selectedParam : null;
  const [hover, setHover] = useState<Hover | null>(null);
  const [recherche, setRecherche] = useState('');
  const [rechercheVide, setRechercheVide] = useState(false);
  const mapRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLElement>(null);

  const setParams = useCallback((changes: { categorie?: CategorieId; pays?: string | null }) => {
    const params = new URLSearchParams(window.location.search);
    if (changes.categorie !== undefined) {
      if (changes.categorie === 'global') params.delete('categorie');
      else params.set('categorie', changes.categorie);
    }
    if (changes.pays !== undefined) {
      if (changes.pays) params.set('pays', changes.pays);
      else params.delete('pays');
    }
    const query = params.toString();
    navigate(`/carte${query ? `?${query}` : ''}`, { replace: true });
  }, []);

  useEffect(() => {
    panelRef.current?.scrollTo({ top: 0 });
  }, [selected]);

  const zones = useMemo<MapZone[]>(
    () => atlas?.pays.map(({ code, nom, geometry }) => ({ code, nom, geometry })) ?? [],
    [atlas],
  );

  const styleForZone = useCallback(
    (zone: Zone): PathOptions => {
      const niveau = atlas?.parCode.get(zone.code)?.danger?.categories[categorie]?.niveau;
      return {
        ...BORDER,
        fillColor: niveau ? COULEURS_NIVEAU[niveau] : COULEUR_SANS_DONNEES,
        ...(zone.code === selected ? SELECTED_STYLE : {}),
      };
    },
    [atlas, categorie, selected],
  );

  const handleHover = useCallback((zone: Zone | null, point?: { x: number; y: number }) => {
    setHover(zone && point ? { zone, point } : null);
  }, []);

  const handleSelect = useCallback((zone: Zone) => setParams({ pays: zone.code }), [setParams]);
  const handleActivate = useCallback((zone: Zone) => navigate(`/pays/${zone.code}`), []);

  const handleSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!atlas) return;
    const cible = normaliser(recherche);
    if (!cible) return;
    const trouve =
      atlas.pays.find((p) => normaliser(p.nom) === cible) ??
      atlas.pays.find((p) => normaliser(p.nom).startsWith(cible)) ??
      atlas.pays.find((p) => normaliser(p.nom).includes(cible));
    setRechercheVide(!trouve);
    if (trouve) {
      setParams({ pays: trouve.code });
      setRecherche('');
    }
  };

  const mapSize = {
    width: mapRef.current?.clientWidth ?? 0,
    height: mapRef.current?.clientHeight ?? 0,
  };
  const noms = useMemo(() => Object.fromEntries(zones.map((z) => [z.code, z.nom])), [zones]);
  const hovered = hover ? atlas?.parCode.get(hover.zone.code)?.danger : undefined;
  const donnees = atlas?.donnees;

  return (
    <main className="map-page">
      <h1 className="visually-hidden">Carte des dangers dans le monde</h1>
      <section className="map-page__main">
        <div className="map-page__toolbar">
          {donnees && (
            <CategoryTabs
              categories={donnees.categories}
              active={categorie}
              onChange={(id) => setParams({ categorie: id })}
            />
          )}
          <form className="map-search" role="search" onSubmit={handleSearch}>
            <label htmlFor="recherche-pays" className="visually-hidden">
              Rechercher un pays
            </label>
            <svg
              aria-hidden="true"
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            >
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-4-4" />
            </svg>
            <input
              id="recherche-pays"
              type="search"
              list="liste-pays"
              placeholder="Rechercher un pays…"
              value={recherche}
              aria-invalid={rechercheVide}
              aria-describedby={rechercheVide ? 'recherche-erreur' : undefined}
              onChange={(event) => {
                setRecherche(event.target.value);
                setRechercheVide(false);
              }}
            />
            <datalist id="liste-pays">
              {atlas?.pays.map((p) => (
                <option key={p.code} value={p.nom} />
              ))}
            </datalist>
            <button type="submit" className="btn btn--primary map-search__submit">
              Aller
            </button>
            {rechercheVide && (
              <p id="recherche-erreur" className="map-search__error" role="alert">
                Aucun pays ne correspond.
              </p>
            )}
          </form>
        </div>

        <div className="map-page__map card" ref={mapRef}>
          <MapView
            zones={zones}
            loading={!atlas && !error}
            onZoneSelect={handleSelect}
            onZoneActivate={handleActivate}
            onZoneHover={handleHover}
            showBasemap={false}
            fit="contain"
            background="#ffffff"
            styleForZone={styleForZone}
            zoneHoverStyle={HOVER_STYLE}
          />
          {donnees && (
            <RiskLegend titre={donnees.categories[categorie].nom} niveaux={donnees.niveaux} />
          )}
          {hover && donnees && (
            <HoverCard
              nom={hover.zone.nom}
              pays={hovered}
              categorie={categorie}
              donnees={donnees}
              point={hover.point}
              bounds={mapSize}
            />
          )}
          {error && (
            <div role="alert" className="map-page__error">
              Impossible de charger la carte.
              <button type="button" className="btn btn--ghost" onClick={retry}>
                Réessayer
              </button>
            </div>
          )}
        </div>
      </section>

      {donnees && (
        <aside
          ref={panelRef}
          className="map-page__panel card"
          aria-label="Informations sur les dangers"
        >
          {selected ? (
            <CountryPanel
              key={selected}
              code={selected}
              nom={noms[selected] ?? selected}
              pays={atlas?.parCode.get(selected)?.danger}
              categorie={categorie}
              donnees={donnees}
              onCategorie={(id) => setParams({ categorie: id })}
              onClose={() => setParams({ pays: null })}
            />
          ) : (
            <Overview
              donnees={donnees}
              categorie={categorie}
              noms={noms}
              onSelect={(code) => setParams({ pays: code })}
            />
          )}
        </aside>
      )}
    </main>
  );
}
