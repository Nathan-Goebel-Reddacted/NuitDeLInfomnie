import { Link } from '../../lib/router';

export function Logo({ inverse = false }: { inverse?: boolean }) {
  return (
    <Link
      to="/"
      className={`logo${inverse ? ' logo--inverse' : ''}`}
      aria-label="EpiVigile, accueil"
    >
      <span className="logo__mark" aria-hidden="true">
        <svg
          width="22"
          height="22"
          viewBox="0 0 24 24"
          fill="none"
          strokeWidth="2"
          strokeLinejoin="round"
        >
          <path d="M12 2.5 4.5 5.5v6c0 4.6 3.2 8.4 7.5 10 4.3-1.6 7.5-5.4 7.5-10v-6Z" />
          <circle cx="12" cy="11" r="3" />
        </svg>
      </span>
      <span className="logo__text">EpiVigile</span>
    </Link>
  );
}
