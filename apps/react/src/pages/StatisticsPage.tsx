import { useCallback, useEffect, useState } from 'react';
import {
  audiencePageLabels,
  fetchAudienceStatistics,
  type AudienceStatistics,
} from '../lib/analytics';
import { usePageTitle } from '../lib/usePageTitle';
import './StatisticsPage.css';

const pageLabels = audiencePageLabels();

export function StatisticsPage() {
  usePageTitle('Statistiques de fréquentation');
  const [statistics, setStatistics] = useState<AudienceStatistics | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setStatistics(await fetchAudienceStatistics());
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Erreur inconnue.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return (
    <main className="container statistics-page">
      <header className="statistics-page__header">
        <div>
          <p className="eyebrow">Mesure d’audience sans identifiant</p>
          <h1>Statistiques de fréquentation</h1>
        </div>
        <button className="btn btn--secondary" type="button" onClick={() => void refresh()}>
          Actualiser
        </button>
      </header>
      <p className="statistics-page__explanation">
        Compteurs agrégés par page, sans cookie ni identifiant de visiteur. Les données affichées
        couvrent la période conservée, sur les 25 derniers mois maximum. Une visite peut prendre
        quelques secondes à apparaître.
      </p>

      {loading && <p role="status">Chargement des statistiques…</p>}
      {error && (
        <p className="alert" role="alert">
          Les statistiques sont momentanément indisponibles : {error}
        </p>
      )}
      {statistics && !loading && (
        <>
          <div className="statistics-page__meta">
            <span>Conservation depuis le {statistics.retention_cutoff}</span>
            <span>
              Mise à jour :{' '}
              {new Date(statistics.generated_at).toLocaleString('fr-FR', { timeZone: 'UTC' })} UTC
            </span>
          </div>
          <div className="statistics-page__table-wrap">
            <table className="statistics-page__table">
              <thead>
                <tr>
                  <th scope="col">Page</th>
                  <th scope="col">Aujourd’hui (UTC)</th>
                  <th scope="col">Total conservé</th>
                </tr>
              </thead>
              <tbody>
                {Object.entries(pageLabels).map(([page, label]) => {
                  const record = statistics.pages.find((entry) => entry.page === page);
                  return (
                    <tr key={page}>
                      <th scope="row">{label}</th>
                      <td>{record?.today ?? 0}</td>
                      <td>{record?.views ?? 0}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </main>
  );
}
