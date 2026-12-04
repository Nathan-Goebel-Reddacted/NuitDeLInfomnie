import type { KeyboardEvent } from 'react';
import { CATEGORIES, type CategorieId, type InfoCategorie } from '../../domain/danger';

interface CategoryTabsProps {
  categories: Record<CategorieId, InfoCategorie>;
  active: CategorieId;
  onChange: (categorie: CategorieId) => void;
}

export function CategoryTabs({ categories, active, onChange }: CategoryTabsProps) {
  const handleKey = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
    event.preventDefault();
    const index = CATEGORIES.indexOf(active);
    const pas = event.key === 'ArrowRight' ? 1 : -1;
    const suivante = CATEGORIES[(index + pas + CATEGORIES.length) % CATEGORIES.length];
    onChange(suivante);
    document.getElementById(`onglet-${suivante}`)?.focus();
  };

  return (
    <div
      className="category-tabs"
      role="tablist"
      aria-label="Catégorie de dangers"
      onKeyDown={handleKey}
    >
      {CATEGORIES.map((id) => (
        <button
          key={id}
          id={`onglet-${id}`}
          type="button"
          role="tab"
          aria-selected={id === active}
          tabIndex={id === active ? 0 : -1}
          className="category-tabs__tab"
          title={categories[id].description}
          onClick={() => onChange(id)}
        >
          {categories[id].nom}
        </button>
      ))}
    </div>
  );
}
