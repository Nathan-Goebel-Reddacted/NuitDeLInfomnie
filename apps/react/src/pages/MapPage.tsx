import { useEffect, useState, type CSSProperties } from 'react';
import { MapView, ZonePreview } from '../components/Map';
import type { MapZone, Zone } from '../domain/zone';
import { log } from '../lib/logger';

const COUNTRIES_URL = '/countries.geojson';

const pageStyle: CSSProperties = {
  position: 'fixed',
  inset: 0,
  display: 'flex',
  fontFamily: 'system-ui, sans-serif',
};

const panelStyle: CSSProperties = {
  width: 320,
  flexShrink: 0,
  borderLeft: '1px solid #e5e7eb',
  background: '#ffffff',
};

const errorStyle: CSSProperties = {
  position: 'absolute',
  top: 12,
  left: '50%',
  transform: 'translateX(-50%)',
  zIndex: 1100,
  padding: '8px 14px',
  borderRadius: 8,
  background: '#fef2f2',
  color: '#991b1b',
  border: '1px solid #fecaca',
  fontSize: 14,
};

type CountryCollection = GeoJSON.FeatureCollection<GeoJSON.Geometry, Zone>;

async function loadCountries(signal: AbortSignal): Promise<MapZone[]> {
  const response = await fetch(COUNTRIES_URL, { signal });
  if (!response.ok) throw new Error(`HTTP ${response.status} sur ${COUNTRIES_URL}`);
  const data = (await response.json()) as CountryCollection;
  return data.features.map((feature) => ({
    code: feature.properties.code,
    nom: feature.properties.nom,
    geometry: feature.geometry,
  }));
}

export function MapPage() {
  const [zones, setZones] = useState<MapZone[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [selected, setSelected] = useState<Zone | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    loadCountries(controller.signal)
      .then(setZones)
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setError(true);
        log('error', `Chargement des pays impossible : ${String(err)}`);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, []);

  return (
    <main style={pageStyle}>
      <h1 style={{ position: 'absolute', left: -9999 }}>Carte du monde</h1>
      <div style={{ flex: 1, minWidth: 0, position: 'relative' }}>
        <MapView zones={zones} loading={loading} onZoneSelect={setSelected} />
        {error && (
          <p role="alert" style={errorStyle}>
            Impossible de charger les pays. Rechargez la page.
          </p>
        )}
      </div>
      {selected && (
        <aside style={panelStyle} aria-label="Pays sélectionné">
          <ZonePreview zone={selected} onClose={() => setSelected(null)} />
        </aside>
      )}
    </main>
  );
}
