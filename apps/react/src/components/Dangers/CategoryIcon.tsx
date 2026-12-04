import type { CategorieId } from '../../domain/danger';

const ICONES: Record<CategorieId, { fond: string; trait: string; d: string }> = {
  global: {
    fond: '#eef0ff',
    trait: '#383ef8',
    d: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm-9 9h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3Z',
  },
  sanitaire: {
    fond: '#fdecec',
    trait: '#b91c1c',
    d: 'M12 7v10M7 12h10M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Z',
  },
  naturel: { fond: '#fff1e6', trait: '#c2410c', d: 'M2 12h4l3-8 4 16 3-8h6' },
  environnement: {
    fond: '#e8f5ee',
    trait: '#15803d',
    d: 'M4 9h11a3 3 0 1 0-3-3M4 15h14a3 3 0 1 1-3 3M4 12h8',
  },
  faune: { fond: '#f3e8ff', trait: '#7e22ce', d: 'M5 19c8 0 14-6 14-14C11 5 5 11 5 19Zm0 0 7-7' },
};

export function CategoryIcon({ categorie, size = 48 }: { categorie: CategorieId; size?: number }) {
  const icone = ICONES[categorie];
  return (
    <span
      aria-hidden="true"
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
        width: size,
        height: size,
        borderRadius: size * 0.3,
        background: icone.fond,
      }}
    >
      <svg
        width={size / 2}
        height={size / 2}
        viewBox="0 0 24 24"
        fill="none"
        stroke={icone.trait}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d={icone.d} />
      </svg>
    </span>
  );
}
