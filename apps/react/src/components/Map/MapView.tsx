import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { GeoJSON, MapContainer, TileLayer, useMapEvents } from 'react-leaflet';
import type { Map as LeafletMap } from 'leaflet';
import type { Zone, MapZone } from '../../domain/zone';
import type { Viewport } from '../../domain/viewport';
import { activeBasemap } from './basemaps';
import 'leaflet/dist/leaflet.css';

export interface MapViewProps {
  zones: readonly MapZone[];
  loading?: boolean;
  onZoneSelect?: (zone: Zone) => void;
  onZoneActivate?: (zone: Zone) => void;
  onViewportChange?: (viewport: Viewport) => void;
}

const BASE_STYLE = {
  weight: 1.5,
  color: '#4b5563',
  opacity: 0.7,
  fillColor: '#6366f1',
  fillOpacity: 0.12,
} as const;

const CLICK_DELAY = 250;

const VIEWPORT_DEBOUNCE = 300;

function readViewport(map: LeafletMap): Viewport {
  const b = map.getBounds();
  return {
    bounds: {
      minLon: b.getWest(),
      minLat: b.getSouth(),
      maxLon: b.getEast(),
      maxLat: b.getNorth(),
    },
    zoom: map.getZoom(),
  };
}

function ViewportWatcher({ onChange }: { onChange: (viewport: Viewport) => void }) {
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onChangeRef = useRef(onChange);
  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  const emit = (map: LeafletMap) => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      timer.current = null;
      onChangeRef.current(readViewport(map));
    }, VIEWPORT_DEBOUNCE);
  };

  const map = useMapEvents({
    moveend: () => emit(map),
    zoomend: () => emit(map),
  });

  useEffect(() => {
    onChangeRef.current(readViewport(map));
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [map]);

  return null;
}

const OVERLAY_WRAPPER_STYLE: CSSProperties = {
  position: 'absolute',
  inset: 0,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  pointerEvents: 'none',
  zIndex: 1100,
};

const OVERLAY_PILL_STYLE: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 8,
  padding: '8px 14px',
  borderRadius: 999,
  background: '#ffffff',
  border: '1px solid #e0e0e0',
  color: '#333333',
  boxShadow: '0 2px 8px rgba(0, 0, 0, 0.15)',
  fontSize: 13,
};

export function MapView({
  zones,
  loading = false,
  onZoneSelect,
  onZoneActivate,
  onViewportChange,
}: MapViewProps) {
  const clickTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (clickTimer.current) clearTimeout(clickTimer.current);
    },
    [],
  );

  const [, setZoom] = useState<number | null>(null);
  const handleViewport = useCallback(
    (vp: Viewport) => {
      setZoom(vp.zoom);
      onViewportChange?.(vp);
    },
    [onViewportChange],
  );

  const featureCollection = useMemo<GeoJSON.FeatureCollection>(
    () => ({
      type: 'FeatureCollection',
      features: zones.map((zone) => ({
        type: 'Feature',
        geometry: zone.geometry,
        properties: { code: zone.code, nom: zone.nom },
      })),
    }),
    [zones],
  );

  const contentKey = useMemo(() => zones.map((zone) => zone.code).join(','), [zones]);

  return (
    <div style={{ position: 'relative', height: '100%', width: '100%' }}>
      <MapContainer
        center={[20, 0]}
        zoom={2}
        minZoom={1}
        maxZoom={activeBasemap.maxZoom}
        doubleClickZoom={false}
        preferCanvas
        style={{ height: '100%', width: '100%' }}
      >
        <TileLayer attribution={activeBasemap.attribution} url={activeBasemap.url} />
        <ViewportWatcher onChange={handleViewport} />
        <GeoJSON
          key={contentKey}
          data={featureCollection}
          style={() => BASE_STYLE}
          onEachFeature={(feature, layer) => {
            layer.on('click', () => {
              if (clickTimer.current) clearTimeout(clickTimer.current);
              clickTimer.current = setTimeout(() => {
                clickTimer.current = null;
                onZoneSelect?.(feature.properties as Zone);
              }, CLICK_DELAY);
            });
            layer.on('dblclick', () => {
              if (clickTimer.current) {
                clearTimeout(clickTimer.current);
                clickTimer.current = null;
              }
              onZoneActivate?.(feature.properties as Zone);
            });
          }}
        />
      </MapContainer>
      {loading && (
        <div style={OVERLAY_WRAPPER_STYLE}>
          <div style={OVERLAY_PILL_STYLE}>Chargement…</div>
        </div>
      )}
    </div>
  );
}
