export type NiveauRisque = 1 | 2 | 3 | 4;

export type CategorieId = 'global' | 'sanitaire' | 'naturel' | 'environnement' | 'faune';

export type GroupeEspece = 'animaux' | 'vecteurs' | 'plantes';

export const CATEGORIES: CategorieId[] = [
  'global',
  'sanitaire',
  'naturel',
  'environnement',
  'faune',
];

export const GROUPES_ESPECES: { id: GroupeEspece; nom: string }[] = [
  { id: 'animaux', nom: 'Animaux dangereux' },
  { id: 'vecteurs', nom: 'Insectes et parasites vecteurs' },
  { id: 'plantes', nom: 'Plantes toxiques' },
];

export interface Maladie {
  nom: string;
  transmission: string;
  prevention: string;
  source: string;
}

export interface Espece {
  nom: string;
  latin: string;
  danger: string;
  groupe: GroupeEspece;
}

export interface Source {
  nom: string;
  url: string;
}

export interface InfoCategorie {
  nom: string;
  description: string;
  sources: string[];
}

export interface ImageZone {
  fichier: string;
  titre: string;
  auteur: string;
  licence: string;
  licenceUrl: string | null;
  page: string;
}

export interface RisquePays {
  maladie: string;
  detail: string;
}

export interface Indicateur {
  id: string;
  nom: string;
  valeur: number;
  unite: string;
  niveau: NiveauRisque;
  annee?: number;
  conseil?: string;
}

export interface EspecePresente {
  id: string;
  groupe: GroupeEspece;
  observations: number;
}

export interface CategoriePays {
  niveau: NiveauRisque;
  score?: number;
  texte: string;
  indicateurs?: Indicateur[];
  maladies?: RisquePays[];
  especes?: EspecePresente[];
}

export interface ZonePays {
  nom: string;
  pourquoi: string;
  categorie: CategorieId;
  image: ImageZone;
}

export interface PaysDanger {
  code: string;
  categories: Partial<Record<CategorieId, CategoriePays>>;
  zone?: ZonePays;
  fiabilite?: number;
}

export interface DonneesDangers {
  miseAJour: string;
  avertissement: string;
  niveaux: Record<string, string>;
  categories: Record<CategorieId, InfoCategorie>;
  sources: Record<string, Source>;
  maladies: Record<string, Maladie>;
  especes: Record<string, Espece>;
  pays: PaysDanger[];
}

export const COULEURS_NIVEAU: Record<NiveauRisque, string> = {
  1: '#fcd34d',
  2: '#f97316',
  3: '#dc2626',
  4: '#7f1d1d',
};

export const COULEUR_SANS_DONNEES = '#c7d7ee';

export function texteSurNiveau(niveau: NiveauRisque): string {
  return niveau <= 2 ? '#1f1300' : '#ffffff';
}

export function formatNombre(valeur: number): string {
  return valeur.toLocaleString('fr-FR', { maximumFractionDigits: 1 });
}
