import { Link } from '../lib/router';
import { usePageTitle } from '../lib/usePageTitle';
import './support.css';

const QUESTIONS = [
  {
    question: "D'où viennent les niveaux de risque ?",
    reponse:
      "De sources officielles et ouvertes : l'indice INFORM Risk 2026 de la Commission européenne pour le niveau global, les épidémies et les catastrophes naturelles, l'Observatoire mondial de la santé (OMS) pour la pollution de l'air, l'eau insalubre et le paludisme, et GBIF pour les observations d'espèces dangereuses.",
  },
  {
    question: 'Que signifient les quatre niveaux ?',
    reponse:
      "Faible, modéré, élevé et très élevé. Pour les indices INFORM (notés sur 10), le niveau faible correspond à un score inférieur à 3,5 et le niveau très élevé à un score d'au moins 6,5. Chaque fiche pays affiche la valeur exacte de chaque indicateur.",
  },
  {
    question: 'Comment voir le détail d’un pays ?',
    reponse:
      'Sur la carte, cliquez sur un pays pour ouvrir son résumé à droite, puis sur « Voir la fiche complète ». Un double-clic ouvre directement la fiche. Vous pouvez aussi utiliser la recherche au-dessus de la carte.',
  },
  {
    question: 'Pourquoi certains pays sont en bleu clair ?',
    reponse:
      "Le bleu clair signifie « pas de données » pour la catégorie choisie : certains territoires (Groenland, Taïwan, Kosovo…) ne figurent pas dans l'indice INFORM.",
  },
  {
    question: 'À quoi sert le compte ?',
    reponse:
      'Le compte vous identifie sur EpiVigile. La carte, les fiches et la bibliothèque restent accessibles sans compte.',
  },
  {
    question: 'Ces informations remplacent-elles un avis médical ?',
    reponse:
      'Non. Elles sont générales et indicatives. Avant un départ, consultez un médecin ou un centre de vaccinations internationales et la page « Conseils aux voyageurs » du ministère des Affaires étrangères.',
  },
];

export function SupportPage() {
  usePageTitle('Aide');
  return (
    <main className="container support">
      <header className="support__head">
        <p className="eyebrow">Centre d'aide</p>
        <h1>Questions fréquentes</h1>
        <p>Tout ce qu'il faut savoir pour lire la carte et les fiches pays.</p>
      </header>

      <section className="support__faq" aria-label="Questions fréquentes">
        {QUESTIONS.map((item) => (
          <details key={item.question} className="card">
            <summary>{item.question}</summary>
            <p>{item.reponse}</p>
          </details>
        ))}
      </section>

      <section className="support__links">
        <h2>Pour aller plus loin</h2>
        <div className="support__grid">
          <a
            className="card support__link"
            href="https://www.diplomatie.gouv.fr/fr/conseils-aux-voyageurs/"
            target="_blank"
            rel="noreferrer"
          >
            <strong>Conseils aux voyageurs</strong>
            <span>Ministère de l'Europe et des Affaires étrangères ↗</span>
          </a>
          <a
            className="card support__link"
            href="https://www.who.int/health-topics/travel-and-health"
            target="_blank"
            rel="noreferrer"
          >
            <strong>Voyages et santé</strong>
            <span>Organisation mondiale de la santé ↗</span>
          </a>
          <Link className="card support__link" to="/carte">
            <strong>Explorer la carte</strong>
            <span>Les 5 catégories de dangers, pays par pays →</span>
          </Link>
        </div>
      </section>
    </main>
  );
}
