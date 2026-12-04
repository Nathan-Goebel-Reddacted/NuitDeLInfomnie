import { useCallback, useEffect, useState } from 'react';
import { ApiError, apiRequest } from '../../lib/api';
import type { User } from '../../lib/auth';

interface Profil {
  id: number;
  first_name: string;
  last_name: string;
  email: string;
  birthday: string | null;
  phone: string | null;
}

interface Feedback {
  type: 'success' | 'error';
  message: string;
}

const ENDPOINT = '/api/users';
const PAGE = 200;

function normaliser(texte: string): string {
  return texte.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

function initiales(compte: Profil): string {
  return `${compte.first_name.charAt(0)}${compte.last_name.charAt(0)}`.toUpperCase();
}

function messageErreur(error: unknown): string {
  if (error instanceof ApiError) return error.message;
  throw error;
}

export function AccountsPanel({ moi }: { moi: User }) {
  const [comptes, setComptes] = useState<Profil[] | null>(null);
  const [erreurChargement, setErreurChargement] = useState<string | null>(null);
  const [recherche, setRecherche] = useState('');
  const [aSupprimer, setASupprimer] = useState<number | null>(null);
  const [enCours, setEnCours] = useState(false);
  const [feedback, setFeedback] = useState<Feedback | null>(null);

  const charger = useCallback(() => {
    setErreurChargement(null);
    apiRequest<Profil[]>(`${ENDPOINT}?limit=${PAGE}`)
      .then(setComptes)
      .catch((error: unknown) => setErreurChargement(messageErreur(error)));
  }, []);

  useEffect(charger, [charger]);

  const supprimer = async (compte: Profil) => {
    setEnCours(true);
    setFeedback(null);
    try {
      await apiRequest(`${ENDPOINT}/${compte.id}`, { method: 'DELETE' });
      setComptes((liste) => liste?.filter((c) => c.id !== compte.id) ?? null);
      setFeedback({ type: 'success', message: `Le compte de ${compte.email} a été supprimé.` });
    } catch (error) {
      setFeedback({ type: 'error', message: messageErreur(error) });
    } finally {
      setEnCours(false);
      setASupprimer(null);
    }
  };

  const terme = normaliser(recherche.trim());
  const visibles = (comptes ?? []).filter(
    (c) => !terme || normaliser(`${c.first_name} ${c.last_name} ${c.email}`).includes(terme),
  );

  return (
    <>
      <section className="admin-stats admin-stats--3" aria-label="Résumé des comptes">
        <div className="card admin-stat">
          <span className="admin-stat__label">Comptes</span>
          <strong className="admin-stat__value">{comptes?.length ?? '—'}</strong>
          <span className="admin-stat__hint">inscrits sur EpiVigile</span>
        </div>
        <div className="card admin-stat admin-stat--info">
          <span className="admin-stat__label">Administrateurs</span>
          <strong className="admin-stat__text">ADMIN_EMAILS</strong>
          <span className="admin-stat__hint">créés avec bootstrap_admin.py</span>
        </div>
        <div className="card admin-stat admin-stat--last">
          <span className="admin-stat__label">Vous</span>
          <strong className="admin-stat__name">
            {moi.first_name} {moi.last_name}
          </strong>
          <span className="admin-stat__hint">{moi.email}</span>
        </div>
      </section>

      {feedback && (
        <p
          className={`admin-feedback admin-feedback--${feedback.type}`}
          role={feedback.type === 'error' ? 'alert' : 'status'}
        >
          {feedback.message}
        </p>
      )}

      <section className="card admin-logs" aria-labelledby="admin-comptes-titre">
        <div className="admin-logs__toolbar">
          <h2 id="admin-comptes-titre" className="admin-logs__title">
            Comptes
          </h2>
          <label className="admin-search">
            <span className="visually-hidden">Rechercher un compte</span>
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
              placeholder="Nom ou e-mail…"
              value={recherche}
              onChange={(event) => setRecherche(event.target.value)}
            />
          </label>
        </div>

        {erreurChargement ? (
          <div className="admin-empty">
            <strong>Impossible de charger les comptes</strong>
            <p>{erreurChargement}</p>
            <button type="button" className="btn btn--secondary" onClick={charger}>
              Réessayer
            </button>
          </div>
        ) : !comptes ? (
          <div className="admin-empty">
            <p>Chargement des comptes…</p>
          </div>
        ) : (
          <div className="admin-table__wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th scope="col">Compte</th>
                  <th scope="col">Téléphone</th>
                  <th scope="col">Naissance</th>
                  <th scope="col">
                    <span className="visually-hidden">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {visibles.map((compte) => {
                  const estMoi = compte.id === moi.id;
                  const confirmation = aSupprimer === compte.id;
                  return (
                    <tr key={compte.id} className={confirmation ? 'is-open' : undefined}>
                      <td className="admin-table__message">
                        <span className="admin-user">
                          <span
                            className={`admin-user__avatar${estMoi ? ' is-admin' : ''}`}
                            aria-hidden="true"
                          >
                            {initiales(compte)}
                          </span>
                          <span>
                            <strong>
                              {compte.first_name} {compte.last_name}
                              {estMoi && <span className="admin-user__me">Vous</span>}
                            </strong>
                            <span className="admin-user__email">{compte.email}</span>
                          </span>
                        </span>
                      </td>
                      <td className="admin-table__muted">{compte.phone ?? '—'}</td>
                      <td className="admin-table__muted">
                        {compte.birthday
                          ? new Date(compte.birthday).toLocaleDateString('fr-FR')
                          : '—'}
                      </td>
                      <td className="admin-table__actions">
                        {estMoi ? (
                          <span className="admin-table__hint">Votre compte</span>
                        ) : confirmation ? (
                          <span className="admin-confirm">
                            <span>Supprimer définitivement ?</span>
                            <button
                              type="button"
                              className="btn btn--ghost admin-table__action"
                              onClick={() => setASupprimer(null)}
                              disabled={enCours}
                            >
                              Annuler
                            </button>
                            <button
                              type="button"
                              className="btn admin-table__action admin-danger"
                              onClick={() => supprimer(compte)}
                              disabled={enCours}
                            >
                              {enCours ? 'Suppression…' : 'Supprimer'}
                            </button>
                          </span>
                        ) : (
                          <button
                            type="button"
                            className="btn btn--ghost admin-table__action"
                            onClick={() => {
                              setASupprimer(compte.id);
                              setFeedback(null);
                            }}
                          >
                            Supprimer
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {visibles.length === 0 && (
              <div className="admin-empty">
                <strong>Aucun compte</strong>
                <p>Aucun compte ne correspond à cette recherche.</p>
              </div>
            )}
          </div>
        )}
      </section>
    </>
  );
}
