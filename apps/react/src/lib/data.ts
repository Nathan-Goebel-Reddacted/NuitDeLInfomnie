import { useEffect, useState } from 'react';
import type { DonneesDangers, PaysDanger } from '../domain/danger';
import type { Zone } from '../domain/zone';
import { log } from './logger';

export interface Pays {
  code: string;
  nom: string;
  geometry: GeoJSON.Geometry;
  danger: PaysDanger | undefined;
}

export interface Atlas {
  donnees: DonneesDangers;
  pays: Pays[];
  parCode: Map<string, Pays>;
}

type CountryCollection = GeoJSON.FeatureCollection<GeoJSON.Geometry, Zone>;

async function fetchJson<T>(url: string): Promise<T> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`HTTP ${response.status} sur ${url}`);
  return (await response.json()) as T;
}

let cache: Promise<Atlas> | null = null;

function loadAtlas(): Promise<Atlas> {
  cache ??= Promise.all([
    fetchJson<CountryCollection>('/countries.geojson'),
    fetchJson<DonneesDangers>('/dangers.json'),
  ])
    .then(([geo, donnees]) => {
      const dangers = new Map(donnees.pays.map((p) => [p.code, p]));
      const pays = geo.features
        .map((feature) => ({
          code: feature.properties.code,
          nom: feature.properties.nom,
          geometry: feature.geometry,
          danger: dangers.get(feature.properties.code),
        }))
        .sort((a, b) => a.nom.localeCompare(b.nom, 'fr'));
      return { donnees, pays, parCode: new Map(pays.map((p) => [p.code, p])) };
    })
    .catch((error: unknown) => {
      cache = null;
      log('error', `Chargement des données de la carte impossible : ${String(error)}`);
      throw error;
    });
  return cache;
}

export function useAtlas(): { atlas: Atlas | null; error: boolean; retry: () => void } {
  const [atlas, setAtlas] = useState<Atlas | null>(null);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    setError(false);
    loadAtlas()
      .then((loaded) => {
        if (active) setAtlas(loaded);
      })
      .catch(() => {
        if (active) setError(true);
      });
    return () => {
      active = false;
    };
  }, [attempt]);

  return { atlas, error, retry: () => setAttempt((n) => n + 1) };
}
