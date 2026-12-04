import { log } from './logger';

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

const UNREACHABLE = 'Impossible de joindre le serveur. Vérifiez votre connexion puis réessayez.';
const SERVER_ERROR = 'Le serveur a rencontré un problème. Réessayez dans un instant.';

function detailOf(body: unknown): string | null {
  if (!body || typeof body !== 'object') return null;
  const { detail, error } = body as { detail?: unknown; error?: unknown };
  if (typeof detail === 'string') return detail;
  if (Array.isArray(detail) && detail.length > 0) {
    const first = detail[0] as { msg?: unknown };
    if (typeof first?.msg === 'string') return first.msg.replace(/^Value error, /, '');
  }
  if (typeof error === 'string') return error;
  return null;
}

export async function apiRequest<T>(
  path: string,
  init: RequestInit & { json?: unknown } = {},
): Promise<T> {
  const { json, headers, ...rest } = init;
  let response: Response;
  try {
    response = await fetch(path, {
      credentials: 'same-origin',
      ...rest,
      headers: json === undefined ? headers : { 'Content-Type': 'application/json', ...headers },
      body: json === undefined ? rest.body : JSON.stringify(json),
    });
  } catch (error) {
    log('error', `Appel ${init.method ?? 'GET'} ${path} impossible : ${String(error)}`);
    throw new ApiError(UNREACHABLE, 0);
  }

  const body: unknown = await response.json().catch(() => null);
  if (response.ok) return body as T;

  const detail = detailOf(body);
  if (response.status >= 500) {
    log(
      'error',
      `Appel ${init.method ?? 'GET'} ${path} en échec : HTTP ${response.status}${detail ? ` (${detail})` : ''}`,
    );
    throw new ApiError(
      response.status === 500 ? SERVER_ERROR : (detail ?? SERVER_ERROR),
      response.status,
    );
  }
  throw new ApiError(detail ?? 'La demande a été refusée.', response.status);
}
