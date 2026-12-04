import { Fragment, useMemo, useState } from 'react';

type Level = 'error' | 'warning' | 'info';
type Service = 'api' | 'front';

interface LogEntry {
  id: string;
  ts: string;
  service: Service;
  level: Level;
  message: string;
  path?: string;
  status?: number;
  stack?: string;
}

const NIVEAUX: { id: Level; label: string; pluriel: string }[] = [
  { id: 'error', label: 'Erreur', pluriel: 'Erreurs' },
  { id: 'warning', label: 'Avertissement', pluriel: 'Avertissements' },
  { id: 'info', label: 'Info', pluriel: 'Infos' },
];

const SERVICES: Record<Service, string> = { api: 'API Python', front: 'Front React' };

const LOGS: LogEntry[] = [
  {
    id: '1',
    ts: '2026-12-04T01:52:10+01:00',
    service: 'api',
    level: 'error',
    message: 'unhandled error on GET /api/demo/crash',
    path: '/api/demo/crash',
    status: 500,
    stack:
      'Traceback (most recent call last):\n  File "/app/demo.py", line 21, in crash\n    return {"total": data["total"]}\nTypeError: \'NoneType\' object is not subscriptable',
  },
  {
    id: '2',
    ts: '2026-12-04T01:52:10+01:00',
    service: 'front',
    level: 'error',
    message: 'Appel GET /api/demo/crash en échec : HTTP 500',
    path: '/demo-erreurs',
  },
  {
    id: '3',
    ts: '2026-12-04T01:51:42+01:00',
    service: 'api',
    level: 'error',
    message: "SQL error: Table 'NDI_data.table_qui_nexiste_pas' doesn't exist",
    path: '/api/demo/sql',
    status: 500,
  },
  {
    id: '4',
    ts: '2026-12-04T01:51:05+01:00',
    service: 'front',
    level: 'error',
    message: "Cannot read properties of undefined (reading 'total')",
    path: '/demo-erreurs',
    stack:
      "TypeError: Cannot read properties of undefined (reading 'total')\n    at onClick (ErrorDemo.tsx:18:27)\n    at HTMLUnknownElement.callCallback (react-dom.development.js:4164:14)",
  },
  {
    id: '5',
    ts: '2026-12-04T01:50:03+01:00',
    service: 'front',
    level: 'warning',
    message: 'Promesse rejetée : Échec du chargement des défis',
    path: '/demo-erreurs',
  },
  {
    id: '6',
    ts: '2026-12-04T01:49:40+01:00',
    service: 'api',
    level: 'warning',
    message: 'POST /api/auth/login 401',
    path: '/api/auth/login',
    status: 401,
  },
  {
    id: '7',
    ts: '2026-12-04T01:49:15+01:00',
    service: 'api',
    level: 'warning',
    message: 'GET /api/route-inexistante 404',
    path: '/api/route-inexistante',
    status: 404,
  },
  {
    id: '8',
    ts: '2026-12-04T01:48:52+01:00',
    service: 'api',
    level: 'info',
    message: 'POST /api/auth/register 201',
    path: '/api/auth/register',
    status: 201,
  },
  {
    id: '9',
    ts: '2026-12-04T01:48:30+01:00',
    service: 'api',
    level: 'info',
    message: 'GET /api/health 200',
    path: '/api/health',
    status: 200,
  },
  {
    id: '10',
    ts: '2026-12-04T01:47:58+01:00',
    service: 'api',
    level: 'info',
    message: 'Application startup complete.',
  },
];

function normaliser(texte: string): string {
  return texte.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

function heure(ts: string): string {
  return new Date(ts).toLocaleTimeString('fr-FR', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

function jour(ts: string): string {
  return new Date(ts).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
}

export function LogsPanel() {
  const [niveau, setNiveau] = useState<Level | 'tous'>('tous');
  const [service, setService] = useState<Service | 'tous'>('tous');
  const [recherche, setRecherche] = useState('');
  const [ouvert, setOuvert] = useState<string | null>(null);

  const compte = useMemo(() => {
    const parNiveau: Record<Level, number> = { error: 0, warning: 0, info: 0 };
    LOGS.forEach((entree) => (parNiveau[entree.level] += 1));
    return parNiveau;
  }, []);

  const terme = normaliser(recherche.trim());
  const entrees = LOGS.filter(
    (entree) =>
      (niveau === 'tous' || entree.level === niveau) &&
      (service === 'tous' || entree.service === service) &&
      (!terme || normaliser(`${entree.message} ${entree.path ?? ''}`).includes(terme)),
  );
  const derniereErreur = LOGS.find((entree) => entree.level === 'error');

  return (
    <>
      <p className="admin__notice" role="note">
        <span className="admin__notice-dot" aria-hidden="true" />
        Aperçu avec des données d'exemple : le branchement à Loki reste à faire.
      </p>

      <section className="admin-stats" aria-label="Résumé">
        {NIVEAUX.map((n) => (
          <button
            key={n.id}
            type="button"
            className={`card admin-stat admin-stat--${n.id}`}
            aria-pressed={niveau === n.id}
            onClick={() => setNiveau(niveau === n.id ? 'tous' : n.id)}
          >
            <span className="admin-stat__label">{n.pluriel}</span>
            <strong className="admin-stat__value">{compte[n.id]}</strong>
            <span className="admin-stat__hint">sur les {LOGS.length} derniers événements</span>
          </button>
        ))}
        <div className="card admin-stat admin-stat--last">
          <span className="admin-stat__label">Dernière erreur</span>
          <strong className="admin-stat__time">
            {derniereErreur ? heure(derniereErreur.ts) : '—'}
          </strong>
          <span className="admin-stat__hint">
            {derniereErreur ? SERVICES[derniereErreur.service] : 'Aucune erreur'}
          </span>
        </div>
      </section>

      <section className="card admin-logs" aria-labelledby="admin-logs-titre">
        <div className="admin-logs__toolbar">
          <h2 id="admin-logs-titre" className="visually-hidden">
            Événements
          </h2>
          <div className="admin-segments" role="group" aria-label="Filtrer par niveau">
            <button
              type="button"
              aria-pressed={niveau === 'tous'}
              onClick={() => setNiveau('tous')}
            >
              Tous <span>{LOGS.length}</span>
            </button>
            {NIVEAUX.map((n) => (
              <button
                key={n.id}
                type="button"
                aria-pressed={niveau === n.id}
                onClick={() => setNiveau(n.id)}
              >
                <span className={`admin-dot admin-dot--${n.id}`} aria-hidden="true" />
                {n.pluriel} <span>{compte[n.id]}</span>
              </button>
            ))}
          </div>
          <div className="admin-logs__fields">
            <label className="admin-select">
              <span className="visually-hidden">Service</span>
              <select
                value={service}
                onChange={(event) => setService(event.target.value as Service | 'tous')}
              >
                <option value="tous">Tous les services</option>
                <option value="api">{SERVICES.api}</option>
                <option value="front">{SERVICES.front}</option>
              </select>
            </label>
            <label className="admin-search">
              <span className="visually-hidden">Rechercher dans les messages</span>
              <svg
                aria-hidden="true"
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              >
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-4-4" />
              </svg>
              <input
                type="search"
                placeholder="Rechercher un message…"
                value={recherche}
                onChange={(event) => setRecherche(event.target.value)}
              />
            </label>
          </div>
        </div>

        <div className="admin-table__wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th scope="col">Heure</th>
                <th scope="col">Niveau</th>
                <th scope="col">Service</th>
                <th scope="col">Message</th>
                <th scope="col">
                  <span className="visually-hidden">Détails</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {entrees.map((entree) => {
                const estOuvert = ouvert === entree.id;
                const libelle = NIVEAUX.find((n) => n.id === entree.level)!.label;
                return (
                  <Fragment key={entree.id}>
                    <tr className={estOuvert ? 'is-open' : undefined}>
                      <td className="admin-table__time">
                        <strong>{heure(entree.ts)}</strong>
                        <span>{jour(entree.ts)}</span>
                      </td>
                      <td>
                        <span className={`admin-badge admin-badge--${entree.level}`}>
                          <span className={`admin-dot admin-dot--${entree.level}`} />
                          {libelle}
                        </span>
                      </td>
                      <td>
                        <span className="admin-service">{SERVICES[entree.service]}</span>
                      </td>
                      <td className="admin-table__message">
                        <code>{entree.message}</code>
                      </td>
                      <td className="admin-table__toggle">
                        <button
                          type="button"
                          aria-expanded={estOuvert}
                          aria-controls={`log-${entree.id}`}
                          aria-label={estOuvert ? 'Masquer les détails' : 'Voir les détails'}
                          onClick={() => setOuvert(estOuvert ? null : entree.id)}
                        >
                          <svg
                            width="18"
                            height="18"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                          >
                            <path d="m6 9 6 6 6-6" />
                          </svg>
                        </button>
                      </td>
                    </tr>
                    {estOuvert && (
                      <tr className="admin-table__detail" id={`log-${entree.id}`}>
                        <td colSpan={5}>
                          <dl>
                            <div>
                              <dt>Date</dt>
                              <dd>{new Date(entree.ts).toLocaleString('fr-FR')}</dd>
                            </div>
                            {entree.path && (
                              <div>
                                <dt>{entree.service === 'front' ? 'Page' : 'Route'}</dt>
                                <dd>
                                  <code>{entree.path}</code>
                                </dd>
                              </div>
                            )}
                            {entree.status && (
                              <div>
                                <dt>Code HTTP</dt>
                                <dd>{entree.status}</dd>
                              </div>
                            )}
                          </dl>
                          {entree.stack ? (
                            <pre>{entree.stack}</pre>
                          ) : (
                            <p className="admin-table__nostack">Pas de trace pour cet événement.</p>
                          )}
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
        {entrees.length === 0 && (
          <div className="admin-empty">
            <strong>Aucun événement</strong>
            <p>Aucun log ne correspond à ces filtres.</p>
          </div>
        )}
      </section>
    </>
  );
}
