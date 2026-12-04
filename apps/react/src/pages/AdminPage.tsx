import { useState } from 'react';
import './AdminPage.css';

type Level = 'error' | 'warning' | 'info';

type LogEntry = {
  ts: string;
  service: string;
  level: Level;
  message: string;
};

const LABELS: Record<Level, string> = { error: 'Erreur', warning: 'Avertissement', info: 'Info' };

// Données d'exemple (pas d'API) : à remplacer par un fetch quand le backend existera.
const LOGS: LogEntry[] = [
  {
    ts: '2026-12-04T01:52:10+01:00',
    service: 'python',
    level: 'error',
    message: 'unhandled error on GET /api/demo/crash',
  },
  {
    ts: '2026-12-04T01:51:42+01:00',
    service: 'python',
    level: 'error',
    message: "SQL error: Table 'app.table_qui_nexiste_pas' doesn't exist",
  },
  {
    ts: '2026-12-04T01:50:03+01:00',
    service: 'react',
    level: 'warning',
    message: 'Panier vide au moment du paiement (démo)',
  },
  {
    ts: '2026-12-04T01:49:15+01:00',
    service: 'python',
    level: 'warning',
    message: 'GET /api/route-inexistante 404',
  },
  {
    ts: '2026-12-04T01:48:30+01:00',
    service: 'python',
    level: 'info',
    message: 'GET /api/health 200',
  },
];

export function AdminPage() {
  const [level, setLevel] = useState<Level | ''>('');
  const entries = level ? LOGS.filter((log) => log.level === level) : LOGS;

  return (
    <main className="admin-page">
      <h1>Logs du site</h1>
      <p className="admin-description">Logs collectés par Grafana Loki.</p>

      <div className="admin-actions">
        <select
          aria-label="Niveau"
          onChange={(e) => setLevel(e.target.value as Level | '')}
          value={level}
        >
          <option value="">Tous les niveaux</option>
          <option value="error">Erreurs</option>
          <option value="warning">Avertissements</option>
          <option value="info">Infos</option>
        </select>
      </div>

      <table className="admin-table">
        <thead>
          <tr>
            <th scope="col">Heure</th>
            <th scope="col">Niveau</th>
            <th scope="col">Service</th>
            <th scope="col">Message</th>
          </tr>
        </thead>
        <tbody>
          {entries.map((entry) => (
            <tr key={entry.ts}>
              <td>{new Date(entry.ts).toLocaleString('fr-FR')}</td>
              <td>
                <span className={`admin-badge is-${entry.level}`}>{LABELS[entry.level]}</span>
              </td>
              <td>{entry.service}</td>
              <td>{entry.message}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {entries.length === 0 && <p>Aucun log.</p>}
    </main>
  );
}
