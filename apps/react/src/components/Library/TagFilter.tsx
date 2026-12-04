export interface Tag<T extends string> {
  id: T;
  label: string;
  count: number;
}

interface TagFilterProps<T extends string> {
  tags: Tag<T>[];
  selected: T;
  onChange: (tag: T) => void;
}

export function TagFilter<T extends string>({ tags, selected, onChange }: TagFilterProps<T>) {
  return (
    <div className="library-tags" role="group" aria-label="Filtrer par type">
      {tags.map((tag) => (
        <button
          key={tag.id}
          type="button"
          className="library-tag"
          aria-pressed={selected === tag.id}
          onClick={() => onChange(tag.id)}
        >
          {tag.label} <span>{tag.count}</span>
        </button>
      ))}
    </div>
  );
}
