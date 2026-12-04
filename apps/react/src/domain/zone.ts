export interface Zone {
  code: string;
  nom: string;
}

export type MapZone = Zone & {
  geometry: GeoJSON.Geometry;
};
