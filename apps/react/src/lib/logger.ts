type Level = 'error' | 'warn' | 'info';

const ENDPOINT = '/api/logs';
const MAX_PER_PAGE = 20;

let sent = 0;

export function log(level: Level, message: string, stack?: string): void {
  if (sent >= MAX_PER_PAGE) return;
  sent += 1;

  const body = JSON.stringify({
    level,
    message: message.slice(0, 2000),
    stack: stack?.slice(0, 8000),
    // sans query string ni hash (données personnelles)
    url: window.location.origin + window.location.pathname,
    user_agent: navigator.userAgent.slice(0, 300),
  });

  try {
    const queued = navigator.sendBeacon?.(ENDPOINT, new Blob([body], { type: 'application/json' }));
    if (!queued) {
      void fetch(ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body,
        keepalive: true,
      }).catch(() => {});
    }
  } catch {
    // le logging ne doit jamais casser la page
  }
}

function describe(reason: unknown): { message: string; stack?: string } {
  if (reason instanceof Error) return { message: reason.message, stack: reason.stack };
  return { message: String(reason) };
}

export function installErrorReporting(): void {
  window.addEventListener('error', (event) => {
    const { message, stack } = describe(event.error ?? event.message);
    log('error', message || 'Erreur inconnue', stack);
  });
  window.addEventListener('unhandledrejection', (event) => {
    const { message, stack } = describe(event.reason);
    log('error', `Promesse rejetée : ${message}`, stack);
  });
}
