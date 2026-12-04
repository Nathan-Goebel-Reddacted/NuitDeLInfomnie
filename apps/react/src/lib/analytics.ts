export type AudiencePage =
  '/' | '/carte' | '/bibliotheque' | '/aide' | '/statistiques' | '/pays/:code';

export interface AudienceStatistics {
  pages: Array<{ page: AudiencePage; views: number; today: number }>;
  retention_cutoff: string;
  generated_at: string;
}

const PAGE_LABELS: Record<AudiencePage, string> = {
  '/': 'Accueil',
  '/carte': 'Carte',
  '/bibliotheque': 'Bibliothèque',
  '/aide': 'Aide',
  '/statistiques': 'Statistiques',
  '/pays/:code': 'Fiches pays',
};

let lastTrackedPath: string | null = null;

function pageForPath(path: string): AudiencePage | null {
  if (path === '/' || path === '/carte' || path === '/bibliotheque' || path === '/aide') {
    return path;
  }
  if (path === '/statistiques') return path;
  if (/^\/pays\/[A-Za-z]{3}\/?$/.test(path)) return '/pays/:code';
  return null;
}

export function trackPageView(path: string): void {
  if (lastTrackedPath === path) return;
  lastTrackedPath = path;
  const page = pageForPath(path);
  if (!page) return;

  void fetch('/api/analytics/view', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ page }),
    credentials: 'omit',
    keepalive: true,
    referrerPolicy: 'no-referrer',
  })
    .then((response) => {
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
    })
    .catch((error: unknown) => {
      console.error(`Échec de mesure d'audience pour ${page}.`, error);
    });
}

export async function fetchAudienceStatistics(): Promise<AudienceStatistics> {
  const response = await fetch('/api/analytics/stats', {
    credentials: 'omit',
    cache: 'no-store',
    referrerPolicy: 'no-referrer',
  });
  if (!response.ok) throw new Error(`Le serveur a répondu HTTP ${response.status}.`);
  return (await response.json()) as AudienceStatistics;
}

export function audiencePageLabels(): Record<AudiencePage, string> {
  return PAGE_LABELS;
}
