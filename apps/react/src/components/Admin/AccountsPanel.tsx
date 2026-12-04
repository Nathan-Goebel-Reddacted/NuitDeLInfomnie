import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { ApiError, apiRequest } from '../../lib/api';
import type { User } from '../../lib/auth';

type Role = User['role'];

interface Feedback {
  type: 'success' | 'error';
  message: string;
}

const ENDPOINT = '/api/auth/admin/users';

function normaliser(texte: string): string {
  return texte.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

function initiales(compte: User): string {
  return `${compte.first_name.charAt(0)}${compte.last_name.charAt(0)}`.toUpperCase();
}

function messageErreur(error: unknown): string {
  if (error instanceof ApiError) return error.message;
  throw error;
}

export function AccountsPanel({ moi }: { moi: User }) {
  const [comptes, setComptes] = useState<User[] | null>(null);
  const [erreurChargement, setErreurChargement] = useState<string | null>(null);
  const [recherche, setRecherche] = useState('');
  const [formulaire, setFormulaire] = useState(false);
  const [envoi, setEnvoi] = useState(false);
  const [enCours, setEnCours] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<Feedback | null>(null);

  const charger = useCallback(() => {
    setErreurChargement(null);
    apiRequest<User[]>(ENDPOINT)
      .then(setComptes)
      .catch((error: unknown) => setErreurChargement(messageErreur(error)));
  }, []);

  useEffect(charger, [charger]);

  const changerRole = async (compte: User, role: Role) => {
    setEnCours(compte.id);
    setFeedback(null);
    try {
      const misAJour = await apiRequest<User>(`${ENDPOINT}/${compte.id}`, {
        method: 'PATCH',
        json: { role },
      });
      setComptes((liste) => liste?.map((c) => (c.id === misAJour.id ? misAJour : c)) ?? null);
      setFeedback({
        type: 'success',
        message:
          role === 'admin'
            ? `${compte.first_name} ${compte.last_name} est maintenant administrateur.`
            : `${compte.first_name} ${compte.last_name} n'est plus administrateur.`,
      });
    } catch (error) {
      setFeedback({ type: 'error', message: messageErreur(error) });
    } finally {
      setEnCours(null);
    }
  };

  const creer = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const donnees = new FormData(form);
    setEnvoi(true);
    setFeedback(null);
    try {
      const cree = await apiRequest<User>(ENDPOINT, {
        method: 'POST',
        json: {
          first_name: String(donnees.get('first_name') ?? ''),
          last_name: String(donnees.get('last_name') ?? ''),
          email: String(donnees.get('email') ?? ''),
          password: String(donnees.get('password') ?? ''),
          role: donnees.get('role') === 'admin' ? 'admin' : 'user',
        },
      });
      setComptes((liste) => [cree, ...(liste ?? [])]);
      form.reset();
      setFormulaire(false);
      setFeedback({
        type: 'success',
        message: `Compte ${cree.role === 'admin' ? 'administrateur ' : ''}créé pour ${cree.email}.`,
      });
    } catch (error) {
      setFeedback({ type: 'error', message: messageErreur(error) });
    } finally {
      setEnvoi(false);
    }
  };

  const terme = normaliser(recherche.trim());
  const visibles = (comptes ?? []).filter(
    (c) => !terme || normaliser(`${c.first_name} ${c.last_name} ${c.email}`).includes(terme),
  );
  const admins = comptes?.filter((c) => c.role === 'admin').length ?? 0;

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
          <strong className="admin-stat__value">{comptes ? admins : '—'}</strong>
          <span className="admin-stat__hint">accès à cette page</span>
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

      {formulaire && (
        <form className="card admin-create" onSubmit={creer} aria-labelledby="admin-create-titre">
          <div className="admin-create__head">
            <h2 id="admin-create-titre">Nouveau compte</h2>
            <p>Le mot de passe doit faire au moins 8 caractères.</p>
          </div>
          <div className="admin-create__grid">
            <label className="admin-field">
              <span>Prénom</span>
              <input name="first_name" required maxLength={100} autoComplete="off" />
            </label>
            <label className="admin-field">
              <span>Nom</span>
              <input name="last_name" required maxLength={100} autoComplete="off" />
            </label>
            <label className="admin-field">
              <span>Adresse e-mail</span>
              <input name="email" type="email" required maxLength={255} autoComplete="off" />
            </label>
            <label className="admin-field">
              <span>Mot de passe</span>
              <input
                name="password"
                type="password"
                required
                minLength={8}
                maxLength={128}
                autoComplete="new-password"
              />
            </label>
          </div>
          <fieldset className="admin-roles">
            <legend>Rôle</legend>
            <label>
              <input type="radio" name="role" value="user" defaultChecked />
              <span>
                <strong>Utilisateur</strong>
                Accès à la carte, aux fiches et à la bibliothèque.
              </span>
            </label>
            <label>
              <input type="radio" name="role" value="admin" />
              <span>
                <strong>Administrateur</strong>
                Accès en plus au journal et à la gestion des comptes.
              </span>
            </label>
          </fieldset>
          <div className="admin-create__actions">
            <button type="button" className="btn btn--ghost" onClick={() => setFormulaire(false)}>
              Annuler
            </button>
            <button type="submit" className="btn btn--primary" disabled={envoi}>
              {envoi ? 'Création…' : 'Créer le compte'}
            </button>
          </div>
        </form>
      )}

      <section className="card admin-logs" aria-labelledby="admin-comptes-titre">
        <div className="admin-logs__toolbar">
          <h2 id="admin-comptes-titre" className="admin-logs__title">
            Comptes
          </h2>
          <div className="admin-logs__fields">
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
            {!formulaire && (
              <button
                type="button"
                className="btn btn--primary"
                onClick={() => {
                  setFormulaire(true);
                  setFeedback(null);
                }}
              >
                + Nouveau compte
              </button>
            )}
          </div>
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
                  <th scope="col">Rôle</th>
                  <th scope="col">
                    <span className="visually-hidden">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {visibles.map((compte) => {
                  const estMoi = compte.id === moi.id;
                  const estAdmin = compte.role === 'admin';
                  return (
                    <tr key={compte.id}>
                      <td className="admin-table__message">
                        <span className="admin-user">
                          <span
                            className={`admin-user__avatar${estAdmin ? ' is-admin' : ''}`}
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
                      <td>
                        <span className={`admin-role${estAdmin ? ' admin-role--admin' : ''}`}>
                          {estAdmin ? 'Administrateur' : 'Utilisateur'}
                        </span>
                      </td>
                      <td className="admin-table__actions">
                        {estMoi ? (
                          <span className="admin-table__hint">Vos droits sont fixes</span>
                        ) : (
                          <button
                            type="button"
                            className={`btn ${estAdmin ? 'btn--ghost' : 'btn--secondary'} admin-table__action`}
                            disabled={enCours === compte.id}
                            onClick={() => changerRole(compte, estAdmin ? 'user' : 'admin')}
                          >
                            {estAdmin ? 'Retirer les droits' : 'Nommer admin'}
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
