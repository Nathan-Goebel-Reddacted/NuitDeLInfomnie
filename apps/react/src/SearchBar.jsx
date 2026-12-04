function SearchBar({ value, onChange }) {
  return (
    <input
      type="text"
      placeholder="Rechercher une espèce..."
      value={value}
      onChange={(e) => onChange(e.target.value)}
    />
  );
}

export { SearchBar };
