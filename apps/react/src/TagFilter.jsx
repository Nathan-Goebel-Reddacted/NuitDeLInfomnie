function TagFilter({ selected, onChange }) {
  const tags = ['tous', 'reptile', 'champignon', 'insecte'];

  return (
    <div className="tags">
      {tags.map((tag) => (
        <button
          key={tag}
          className={selected === tag ? 'tag active' : 'tag'}
          onClick={() => onChange(tag)}
        >
          {tag}
        </button>
      ))}
    </div>
  );
}

export { TagFilter };
