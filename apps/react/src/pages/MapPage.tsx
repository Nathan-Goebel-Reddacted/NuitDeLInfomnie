import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { PathOptions } from 'leaflet';
import chipIcon from '../assets/epivigile-chip.png';
import { CategoryTabs } from '../components/Dangers/CategoryTabs';
import { CountryPanel } from '../components/Dangers/CountryPanel';
import { HoverCard } from '../components/Dangers/HoverCard';
import { Overview } from '../components/Dangers/Overview';
import { RiskLegend } from '../components/Dangers/RiskLegend';
import '../components/Dangers/Dangers.css';
import { Header } from '../components/Header/Header';
import { MapView } from '../components/Map';
import {
  COULEURS_NIVEAU,
  COULEUR_SANS_DONNEES,
  type CategorieId,
  type DonneesDangers,
  type PaysDanger,
} from '../domain/danger';
import type { MapZone, Zone } from '../domain/zone';
import { log } from '../lib/logger';
import './MapPage.css';

const COUNTRIES_URL = '/countries.geojson';
const DANGERS_URL = '/dangers.json';

const BORDER: PathOptions = { weight: 0.6, color: '#ffffff', opacity: 1, fillOpacity: 1 };
const HOVER_STYLE: PathOptions = { weight: 2, color: '#1e1b4b' };
const SELECTED_STYLE: PathOptions = { weight: 2.5, color: '#383ef8' };

type CountryCollection = GeoJSON.FeatureCollection<GeoJSON.Geometry, Zone>;

async function fetchJson<T>(url: string, signal: AbortSignal): Promise<T> {
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error(`HTTP ${response.status} sur ${url}`);
  return (await response.json()) as T;
}

interface Hover {
  zone: Zone;
  point: { x: number; y: number };
}

export function MapPage() {
  const [zones, setZones] = useState<MapZone[]>([]);
  const [donnees, setDonnees] = useState<DonneesDangers | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const [categorie, setCategorie] = useState<CategorieId>('global');
  const [hover, setHover] = useState<Hover | null>(null);
  const mapRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLElement>(null);

  useEffect(() => {
    panelRef.current?.scrollTo({ top: 0 });
  }, [selected]);

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([
      fetchJson<CountryCollection>(COUNTRIES_URL, controller.signal),
      fetchJson<DonneesDangers>(DANGERS_URL, controller.signal),
    ])
      .then(([pays, dangers]) => {
        setZones(
          pays.features.map((feature) => ({
            code: feature.properties.code,
            nom: feature.properties.nom,
            geometry: feature.geometry,
          })),
        );
        setDonnees(dangers);
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setError(true);
        log('error', `Chargement de la carte impossible : ${String(err)}`);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, []);

  const dangers = useMemo(() => {
    const byCode = new Map<string, PaysDanger>();
    donnees?.pays.forEach((p) => byCode.set(p.code, p));
    return byCode;
  }, [donnees]);

  const noms = useMemo(
    () => Object.fromEntries(zones.map((zone) => [zone.code, zone.nom])),
    [zones],
  );

  const styleForZone = useCallback(
    (zone: Zone): PathOptions => {
      const niveau = dangers.get(zone.code)?.categories[categorie]?.niveau;
      const fillColor = niveau ? COULEURS_NIVEAU[niveau] : COULEUR_SANS_DONNEES;
      return {
        ...BORDER,
        fillColor,
        ...(zone.code === selected ? SELECTED_STYLE : {}),
      };
    },
    [dangers, selected, categorie],
  );

  const handleHover = useCallback((zone: Zone | null, point?: { x: number; y: number }) => {
    setHover(zone && point ? { zone, point } : null);
  }, []);

  const handleSelect = useCallback((zone: Zone) => setSelected(zone.code), []);

  const mapSize = {
    width: mapRef.current?.clientWidth ?? 0,
    height: mapRef.current?.clientHeight ?? 0,
  };

  const hovered = hover ? dangers.get(hover.zone.code) : undefined;

  return (
    <div className="map-page">
      <Header />
      <main className="map-page__body">
        <h1 className="map-page__title">Carte des dangers dans le monde</h1>
        <div className="map-page__main">
          {donnees && (
            <CategoryTabs
              categories={donnees.categories}
              active={categorie}
              onChange={setCategorie}
            />
          )}
          <div className="map-page__map" ref={mapRef}>
            <MapView
              zones={zones}
              loading={loading}
              onZoneSelect={handleSelect}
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
              <p role="alert" className="map-page__error">
                Impossible de charger la carte. Rechargez la page.
              </p>
            )}
            <img className="map-page__badge" src={chipIcon} alt="" />
          </div>
        </div>
        {donnees && (
          <aside
            ref={panelRef}
            className="map-page__panel"
            aria-label="Informations sur les dangers"
          >
            {selected ? (
              <CountryPanel
                key={selected}
                nom={noms[selected] ?? selected}
                pays={dangers.get(selected)}
                categorie={categorie}
                donnees={donnees}
                onCategorie={setCategorie}
                onClose={() => setSelected(null)}
              />
            ) : (
              <Overview
                donnees={donnees}
                categorie={categorie}
                noms={noms}
                onSelect={setSelected}
              />
            )}
          </aside>
        )}
      </main>
    </div>
  );
}
