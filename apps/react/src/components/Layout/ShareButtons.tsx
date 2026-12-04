import { useLocation } from '../../lib/router';

export function ShareButtons() {
  const { path } = useLocation();
  const url = `${window.location.origin}${path}`;
  const encodedUrl = encodeURIComponent(url);

  return (
    <div className="site-footer__share" aria-label="Partager cette page">
      <span>Partager :</span>
      <a
        className="btn btn--ghost site-footer__share-link"
        href={`https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`}
        target="_blank"
        rel="noopener noreferrer"
      >
        Facebook
      </a>
      <a
        className="btn btn--ghost site-footer__share-link"
        href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`}
        target="_blank"
        rel="noopener noreferrer"
      >
        LinkedIn
      </a>
    </div>
  );
}
