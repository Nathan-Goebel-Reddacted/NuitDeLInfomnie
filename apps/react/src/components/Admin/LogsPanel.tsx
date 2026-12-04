import { Fragment, useCallback, useEffect, useMemo, useState } from 'react';
import { ApiError, apiRequest } from '../../lib/api';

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

function normaliser(texte: string): string {
  return texte.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

function messageErreur(error: unknown): string {
  if (error instanceof ApiError) return error.message;
  return 'Erreur inattendue lors du chargement des journaux.';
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
  const [logs, setLogs] = useState<LogEntry[] | null>(null);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState<string | null>(null);
  const [niveau, setNiveau] = useState<Level | 'tous'>('tous');
  const [service, setService] = useState<Service | 'tous'>('tous');
  const [recherche, setRecherche] = useState('');
  const [ouvert, setOuvert] = useState<string | null>(null);

  const charger = useCallback(async () => {
    setChargement(true);
    setErreur(null);
    try {
      setLogs(await apiRequest<LogEntry[]>('/api/admin/logs'));
    } catch (error) {
      setErreur(messageErreur(error));
    } finally {
      setChargement(false);
    }
  }, []);

  useEffect(() => {
    void charger();
  }, [charger]);

  const logsChargees = logs ?? [];
  const compte = useMemo(() => {
    const parNiveau: Record<Level, number> = { error: 0, warning: 0, info: 0 };
    logsChargees.forEach((entree) => (parNiveau[entree.level] += 1));
    return parNiveau;
  }, [logsChargees]);

  const terme = normaliser(recherche.trim());
  const entrees = logsChargees.filter(
    (entree) =>
      (niveau === 'tous' || entree.level === niveau) &&
      (service === 'tous' || entree.service === service) &&
      (!terme || normaliser(`${entree.message} ${entree.path ?? ''}`).includes(terme)),
  );
  const derniereErreur = logsChargees.find((entree) => entree.level === 'error');

  return (
    <>
      <p className="admin__notice" role="note">
        <span className="admin__notice-dot" aria-hidden="true" />
        Journaux réels de l’API et des erreurs navigateur — dernières 24 heures, maximum 200.
        <button type="button" className="btn btn--ghost" onClick={() => void charger()}>
          Actualiser
        </button>
      </p>

      {erreur && logs && (
        <p className="admin-feedback admin-feedback--error" role="alert">
          Actualisation impossible : {erreur}
        </p>
      )}

      {!logs ? (
        <div className="admin-empty" role={erreur ? 'alert' : 'status'}>
          <strong>
            {erreur ? 'Impossible de charger les journaux' : 'Chargement des journaux…'}
          </strong>
          {erreur && (
            <>
              <p>{erreur}</p>
              <button type="button" className="btn btn--secondary" onClick={() => void charger()}>
                Réessayer
              </button>
            </>
          )}
        </div>
      ) : (
        <>
          {chargement && <p role="status">Actualisation des journaux…</p>}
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
                <span className="admin-stat__hint">
                  sur les {logsChargees.length} derniers événements
                </span>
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
                  Tous <span>{logsChargees.length}</span>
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
                                <p className="admin-table__nostack">
                                  Pas de trace pour cet événement.
                                </p>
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
      )}
    </>
  );
}
