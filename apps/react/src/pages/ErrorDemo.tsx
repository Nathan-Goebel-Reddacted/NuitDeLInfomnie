import { useState } from 'react';
import { log } from '../lib/logger';

// Page /demo-erreurs : déclenche chaque type d'erreur pour montrer qu'elle est enregistrée
// (Grafana → dashboard « Logs du site » → section « Erreurs par origine »).

type Scenario = {
  id: string;
  label: string;
  niveau: string;
  run: () => Promise<string> | string;
};

async function callApi(path: string): Promise<string> {
  const res = await fetch(path);
  return `HTTP ${res.status} — ${(await res.text()).slice(0, 120)}`;
}

const SCENARIOS: Scenario[] = [
  {
    id: 'js',
    label: 'Erreur JavaScript',
    niveau: 'Front (exécution du code)',
    run: () => {
      setTimeout(() => {
        const panier = undefined as unknown as { total: number };
        // TypeError volontaire, non gérée → captée par window "error".
        console.log(panier.total);
      });
      return 'TypeError levée dans le navigateur';
    },
  },
  {
    id: 'promise',
    label: 'Promesse rejetée',
    niveau: 'Front (asynchrone)',
    run: () => {
      void Promise.reject(new Error('Échec du chargement des défis'));
      return 'Promesse rejetée sans catch';
    },
  },
  {
    id: 'manual',
    label: 'Log manuel (warn)',
    niveau: 'Front (log explicite)',
    run: () => {
      log('warn', 'Panier vide au moment du paiement (démo)');
      return 'log("warn", …) envoyé';
    },
  },
  {
    id: 'crash',
    label: 'Crash de l’API',
    niveau: 'API Python (exécution)',
    run: () => callApi('/api/demo/crash'),
  },
  {
    id: 'handled',
    label: 'Erreur gérée par l’API',
    niveau: 'API Python (métier)',
    run: () => callApi('/api/demo/handled-error'),
  },
  {
    id: '404',
    label: 'Route API inexistante',
    niveau: 'API / serveur web (404)',
    run: () => callApi('/api/route-inexistante'),
  },
  {
    id: 'sql',
    label: 'Requête SQL invalide',
    niveau: 'Base de données (requête)',
    run: () => callApi('/api/demo/sql-error'),
  },
  {
    id: 'db-auth',
    label: 'Connexion BDD refusée',
    niveau: 'Base de données (connexion)',
    run: () => callApi('/api/demo/db-auth-error'),
  },
  {
    id: 'db-health',
    label: 'Vérifier la BDD',
    niveau: 'Base de données (santé)',
    run: () => callApi('/api/db/health'),
  },
];

export function ErrorDemo() {
  const [results, setResults] = useState<Record<string, string>>({});

  async function trigger(s: Scenario) {
    setResults((r) => ({ ...r, [s.id]: '…' }));
    try {
      const out = await s.run();
      setResults((r) => ({ ...r, [s.id]: out }));
    } catch (e) {
      setResults((r) => ({ ...r, [s.id]: `Erreur réseau : ${String(e)}` }));
    }
  }

  return (
    <main
      style={{
        fontFamily: 'system-ui, sans-serif',
        maxWidth: 900,
        margin: '0 auto',
        padding: '2rem',
      }}
    >
      <h1>Démo — enregistrement des erreurs</h1>
      <p>
        Chaque bouton déclenche une vraie erreur. Elle apparaît en quelques secondes dans Grafana,
        dashboard « Logs du site », avec sa date, son composant et son message.
      </p>
      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead>
          <tr>
            <th scope="col" style={{ textAlign: 'left' }}>
              Niveau
            </th>
            <th scope="col" style={{ textAlign: 'left' }}>
              Action
            </th>
            <th scope="col" style={{ textAlign: 'left' }}>
              Résultat
            </th>
          </tr>
        </thead>
        <tbody>
          {SCENARIOS.map((s) => (
            <tr key={s.id} style={{ borderTop: '1px solid #ddd' }}>
              <td style={{ padding: '0.5rem 0' }}>{s.niveau}</td>
              <td>
                <button type="button" onClick={() => void trigger(s)}>
                  {s.label}
                </button>
              </td>
              <td aria-live="polite" style={{ fontFamily: 'monospace', fontSize: '0.85rem' }}>
                {results[s.id] ?? ''}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </main>
  );
}
