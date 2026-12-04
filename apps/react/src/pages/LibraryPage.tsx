import { useEffect, useMemo, useState } from 'react';
import { SearchBar } from '../components/Library/SearchBar';
import { SpeciesCard, type PaysPresence } from '../components/Library/SpeciesCard';
import { TagFilter, type Tag } from '../components/Library/TagFilter';
import { GROUPES_ESPECES, type GroupeEspece } from '../domain/danger';
import { useAtlas } from '../lib/data';
import { useLocation } from '../lib/router';
import { usePageTitle } from '../lib/usePageTitle';
import './LibraryPage.css';

type Filtre = 'tous' | GroupeEspece;

function normaliser(texte: string): string {
  return texte.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

export function LibraryPage() {
  usePageTitle('Bibliothèque des espèces dangereuses');
  const { atlas, error, retry } = useAtlas();
  const { search } = useLocation();
  const cible = search.get('espece');
  const [recherche, setRecherche] = useState('');
  const [filtre, setFiltre] = useState<Filtre>('tous');
  const [ouvertes, setOuvertes] = useState<Set<string>>(() => new Set(cible ? [cible] : []));

  useEffect(() => {
    if (!cible || !atlas) return;
    setOuvertes((actuelles) => new Set(actuelles).add(cible));
    document.getElementById(`espece-${cible}`)?.scrollIntoView({ block: 'center' });
  }, [cible, atlas]);

  const presences = useMemo(() => {
    const parEspece = new Map<string, PaysPresence[]>();
    atlas?.pays.forEach((p) => {
      p.danger?.categories.faune?.especes?.forEach((e) => {
        const liste = parEspece.get(e.id) ?? [];
        liste.push({ code: p.code, nom: p.nom });
        parEspece.set(e.id, liste);
      });
    });
    return parEspece;
  }, [atlas]);

  const especes = useMemo(
    () =>
      Object.entries(atlas?.donnees.especes ?? {}).sort(([, a], [, b]) =>
        a.nom.localeCompare(b.nom, 'fr'),
      ),
    [atlas],
  );

  const tags: Tag<Filtre>[] = [
    { id: 'tous', label: 'Toutes', count: especes.length },
    ...GROUPES_ESPECES.map((g) => ({
      id: g.id,
      label: g.nom,
      count: especes.filter(([, e]) => e.groupe === g.id).length,
    })),
  ];

  const terme = normaliser(recherche.trim());
  const visibles = especes.filter(
    ([, e]) =>
      (filtre === 'tous' || e.groupe === filtre) &&
      (!terme || normaliser(`${e.nom} ${e.latin} ${e.danger}`).includes(terme)),
  );

  const basculer = (id: string) =>
    setOuvertes((actuelles) => {
      const suivantes = new Set(actuelles);
      if (suivantes.has(id)) suivantes.delete(id);
      else suivantes.add(id);
      return suivantes;
    });

  return (
    <main className="container library">
      <header className="library__head">
        <p className="eyebrow">Faune et flore</p>
        <h1>Bibliothèque des espèces dangereuses</h1>
        <p>
          Animaux venimeux, insectes vecteurs de maladies et plantes toxiques suivis par EpiVigile,
          avec les pays où ils ont été observés depuis 2000 (source : GBIF).
        </p>
      </header>

      <div className="library__filters">
        <SearchBar value={recherche} onChange={setRecherche} />
        <TagFilter tags={tags} selected={filtre} onChange={setFiltre} />
      </div>

      {error && (
        <div className="library__state">
          <p className="alert">Impossible de charger la bibliothèque.</p>
          <button type="button" className="btn btn--primary" onClick={retry}>
            Réessayer
          </button>
        </div>
      )}

      <p className="library__count" aria-live="polite">
        {atlas ? `${visibles.length} espèce${visibles.length > 1 ? 's' : ''}` : 'Chargement…'}
      </p>

      <div className="library__grid">
        {visibles.map(([id, espece]) => (
          <SpeciesCard
            key={id}
            id={id}
            espece={espece}
            pays={presences.get(id) ?? []}
            open={ouvertes.has(id)}
            onToggle={() => basculer(id)}
          />
        ))}
      </div>
      {atlas && visibles.length === 0 && (
        <p className="library__state">Aucune espèce ne correspond à votre recherche.</p>
      )}
    </main>
  );
}
