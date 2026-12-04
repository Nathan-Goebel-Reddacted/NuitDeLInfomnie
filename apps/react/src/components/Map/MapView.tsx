import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { GeoJSON, MapContainer, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import {
  Path,
  latLngBounds,
  type LeafletMouseEvent,
  type Map as LeafletMap,
  type PathOptions,
} from 'leaflet';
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
  showBasemap?: boolean;
  zoneStyle?: PathOptions;
  zoneHoverStyle?: PathOptions;
  styleForZone?: (zone: Zone) => PathOptions | undefined;
  onZoneHover?: (zone: Zone | null, point?: { x: number; y: number }) => void;
  fit?: 'cover' | 'contain';
  background?: string;
}

const BASE_STYLE: PathOptions = {
  weight: 1.5,
  color: '#4b5563',
  opacity: 0.7,
  fillColor: '#6366f1',
  fillOpacity: 0.12,
};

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

const WORLD_BOUNDS = latLngBounds([-57, -180], [84, 180]);

function WorldLimits({ fit }: { fit: 'cover' | 'contain' }) {
  const map = useMap();

  useEffect(() => {
    const inside = fit === 'cover';
    const apply = (recenter: boolean) => {
      const minZoom = map.getBoundsZoom(WORLD_BOUNDS, inside);
      map.setMinZoom(minZoom);
      if (recenter || map.getZoom() < minZoom) {
        map.setView(WORLD_BOUNDS.getCenter(), minZoom, { animate: false });
      } else {
        map.panInsideBounds(WORLD_BOUNDS, { animate: false });
      }
    };
    const onResize = () => apply(false);
    const observer = new ResizeObserver(() => map.invalidateSize({ animate: false }));
    observer.observe(map.getContainer());
    map.setMaxBounds(WORLD_BOUNDS);
    apply(true);
    map.on('resize', onResize);
    return () => {
      observer.disconnect();
      map.off('resize', onResize);
    };
  }, [map, fit]);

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
  showBasemap = true,
  zoneStyle = BASE_STYLE,
  zoneHoverStyle,
  styleForZone,
  onZoneHover,
  fit = 'cover',
  background,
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

  const baseStyle = useCallback(
    (zone: Zone): PathOptions => styleForZone?.(zone) ?? zoneStyle,
    [styleForZone, zoneStyle],
  );

  const featureStyle = useCallback(
    (feature?: GeoJSON.Feature) => baseStyle(feature?.properties as Zone),
    [baseStyle],
  );

  const latest = useRef({ baseStyle, zoneHoverStyle, onZoneSelect, onZoneActivate, onZoneHover });
  useEffect(() => {
    latest.current = { baseStyle, zoneHoverStyle, onZoneSelect, onZoneActivate, onZoneHover };
  });

  return (
    <div style={{ position: 'relative', height: '100%', width: '100%' }}>
      <MapContainer
        center={[20, 0]}
        zoom={2}
        minZoom={1}
        maxZoom={activeBasemap.maxZoom}
        zoomSnap={0}
        maxBounds={WORLD_BOUNDS}
        maxBoundsViscosity={1}
        worldCopyJump={false}
        doubleClickZoom={false}
        attributionControl={showBasemap}
        preferCanvas
        style={{ height: '100%', width: '100%', background }}
      >
        {showBasemap && (
          <TileLayer
            attribution={activeBasemap.attribution}
            url={activeBasemap.url}
            noWrap
            bounds={WORLD_BOUNDS}
          />
        )}
        <WorldLimits fit={fit} />
        <ViewportWatcher onChange={handleViewport} />
        <GeoJSON
          key={contentKey}
          data={featureCollection}
          style={featureStyle}
          onEachFeature={(feature, layer) => {
            const zone = feature.properties as Zone;
            if (layer instanceof Path) {
              layer.on('mouseover', (event: LeafletMouseEvent) => {
                const {
                  zoneHoverStyle: hover,
                  baseStyle: base,
                  onZoneHover: onHover,
                } = latest.current;
                if (hover) {
                  layer.setStyle({ ...base(zone), ...hover });
                  layer.bringToFront();
                }
                onHover?.(zone, event.containerPoint);
              });
              layer.on('mousemove', (event: LeafletMouseEvent) => {
                latest.current.onZoneHover?.(zone, event.containerPoint);
              });
              layer.on('mouseout', () => {
                layer.setStyle(latest.current.baseStyle(zone));
                latest.current.onZoneHover?.(null);
              });
            }
            layer.on('click', () => {
              if (clickTimer.current) clearTimeout(clickTimer.current);
              clickTimer.current = setTimeout(() => {
                clickTimer.current = null;
                latest.current.onZoneSelect?.(zone);
              }, CLICK_DELAY);
            });
            layer.on('dblclick', () => {
              if (clickTimer.current) {
                clearTimeout(clickTimer.current);
                clickTimer.current = null;
              }
              latest.current.onZoneActivate?.(zone);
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
