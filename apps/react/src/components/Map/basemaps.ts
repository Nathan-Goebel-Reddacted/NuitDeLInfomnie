export type BasemapId = 'light' | 'dark' | 'osm';

export interface Basemap {
  url: string;
  attribution: string;
  maxZoom: number;
}

const ESRI_ATTRIBUTION =
  'Tiles &copy; Esri — Esri, HERE, Garmin, &copy; OpenStreetMap contributors';

export const BASEMAPS: Record<BasemapId, Basemap> = {
  light: {
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}',
    attribution: ESRI_ATTRIBUTION,
    maxZoom: 16,
  },
  dark: {
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}',
    attribution: ESRI_ATTRIBUTION,
    maxZoom: 16,
  },
  osm: {
    url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    maxZoom: 19,
  },
};

const DEFAULT_BASEMAP: BasemapId = 'light';

function isBasemapId(value: string | undefined): value is BasemapId {
  return value === 'light' || value === 'dark' || value === 'osm';
}

export const activeBasemap: Basemap =
  BASEMAPS[
    isBasemapId(import.meta.env.VITE_MAP_BASEMAP)
      ? import.meta.env.VITE_MAP_BASEMAP
      : DEFAULT_BASEMAP
  ];
