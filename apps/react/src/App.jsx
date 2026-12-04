import { useState } from 'react';
import './App.css';
import { species } from './data';
import SpeciesCard from './SpeciesCard';
import { SearchBar } from './SearchBar';
import { TagFilter } from './TagFilter';

export function App() {
  const [search, setSearch] = useState('');
  const [tag, setTag] = useState('tous');

  const filtered = species.filter((s) => {
    const matchSearch = s.name.toLowerCase().includes(search.toLowerCase());
    const matchTag = tag === 'tous' || s.type === tag;
    return matchSearch && matchTag;
  });

  return (
    <div className="container">
      <h1>Bibliothèque</h1>
      <SearchBar value={search} onChange={setSearch} />
      <TagFilter selected={tag} onChange={setTag} />
      {filtered.map((s) => (
        <SpeciesCard key={s.id} species={s} />
      ))}
    </div>
  );
}

export default App;
