import {
  Fragment,
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import { ApiError, apiRequest } from '../../lib/api';
import './ChatWidget.css';

interface Message {
  id: number;
  auteur: 'moi' | 'ia';
  texte: string;
  erreur?: boolean;
}

interface ChatResponse {
  reply: string;
  session_id: string;
}

const STOCKAGE = 'epivigile-chat';
const MAX_CARACTERES = 2000;
const SUGGESTIONS = [
  'Comment rendre de l’eau potable ?',
  'Que faire face à une brûlure ?',
  'Quel numéro appeler en Thaïlande ?',
  'Je suis perdu sans GPS, que faire ?',
];

function lireStockage(): { messages: Message[]; session: string | null } {
  try {
    const brut = sessionStorage.getItem(STOCKAGE);
    if (brut) return JSON.parse(brut) as { messages: Message[]; session: string | null };
  } catch {
    sessionStorage.removeItem(STOCKAGE);
  }
  return { messages: [], session: null };
}

function messageErreur(error: unknown): string {
  if (!(error instanceof ApiError)) throw error;
  if (error.status === 404) return 'L’assistant n’est pas activé sur ce serveur.';
  if (error.status === 429) return 'Trop de questions d’un coup. Patientez une minute.';
  if (error.status === 504) return 'L’assistant met trop de temps à répondre. Réessayez.';
  if (error.status >= 500) return 'L’assistant est indisponible pour le moment.';
  return error.message;
}

function enLigne(texte: string): ReactNode[] {
  return texte.split(/(\*\*[^*]+\*\*|https?:\/\/[^\s)]+)/g).map((morceau, index) => {
    if (morceau.startsWith('**') && morceau.endsWith('**')) {
      return <strong key={index}>{morceau.slice(2, -2)}</strong>;
    }
    if (/^https?:\/\//.test(morceau)) {
      return (
        <a key={index} href={morceau} target="_blank" rel="noreferrer">
          {morceau}
        </a>
      );
    }
    return <Fragment key={index}>{morceau}</Fragment>;
  });
}

function Contenu({ texte }: { texte: string }) {
  return (
    <>
      {texte
        .trim()
        .split(/\n{2,}/)
        .map((paragraphe, index) => (
          <p key={index}>
            {paragraphe.split('\n').map((ligne, i) => (
              <Fragment key={i}>
                {i > 0 && <br />}
                {enLigne(ligne.replace(/^#{1,6}\s+/, ''))}
              </Fragment>
            ))}
          </p>
        ))}
    </>
  );
}

function IconeBulle() {
  return (
    <svg
      width="26"
      height="26"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M21 12a8 8 0 0 1-11.6 7.1L4 20.5l1.4-4.9A8 8 0 1 1 21 12Z" />
      <path d="M8.5 12h.01M12 12h.01M15.5 12h.01" />
    </svg>
  );
}

export function ChatWidget() {
  const initial = useRef(lireStockage());
  const compteur = useRef(
    initial.current.messages.reduce((max, message) => Math.max(max, message.id), 0),
  );
  const [ouvert, setOuvert] = useState(false);
  const [messages, setMessages] = useState<Message[]>(initial.current.messages);
  const [session, setSession] = useState<string | null>(initial.current.session);
  const [saisie, setSaisie] = useState('');
  const [attente, setAttente] = useState(false);
  const champ = useRef<HTMLTextAreaElement>(null);
  const fil = useRef<HTMLDivElement>(null);
  const bouton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    sessionStorage.setItem(STOCKAGE, JSON.stringify({ messages, session }));
  }, [messages, session]);

  useEffect(() => {
    fil.current?.scrollTo({ top: fil.current.scrollHeight, behavior: 'smooth' });
  }, [messages, attente, ouvert]);

  useEffect(() => {
    if (ouvert) champ.current?.focus();
  }, [ouvert]);

  const fermer = () => {
    setOuvert(false);
    bouton.current?.focus();
  };

  const envoyer = async (texte: string) => {
    const question = texte.trim();
    if (!question || attente) return;
    setSaisie('');
    setMessages((liste) => [...liste, { id: ++compteur.current, auteur: 'moi', texte: question }]);
    setAttente(true);
    try {
      const reponse = await apiRequest<ChatResponse>('/api/ai/chat', {
        method: 'POST',
        json: { prompt: question, session_id: session },
      });
      setSession(reponse.session_id);
      setMessages((liste) => [
        ...liste,
        { id: ++compteur.current, auteur: 'ia', texte: reponse.reply },
      ]);
    } catch (error) {
      setMessages((liste) => [
        ...liste,
        { id: ++compteur.current, auteur: 'ia', texte: messageErreur(error), erreur: true },
      ]);
    } finally {
      setAttente(false);
      champ.current?.focus();
    }
  };

  const soumettre = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void envoyer(saisie);
  };

  const touche = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      void envoyer(saisie);
    }
  };

  const recommencer = () => {
    setMessages([]);
    setSession(null);
    champ.current?.focus();
  };

  return (
    <div className="chat">
      {ouvert && (
        <section
          className="chat__panel"
          role="dialog"
          aria-labelledby="chat-titre"
          onKeyDown={(event) => event.key === 'Escape' && fermer()}
        >
          <header className="chat__head">
            <span className="chat__avatar" aria-hidden="true">
              <IconeBulle />
            </span>
            <div className="chat__title">
              <h2 id="chat-titre">Assistant EpiVigile</h2>
              <p>
                <span className="chat__status" aria-hidden="true" />
                Urgence, survie et premiers secours
              </p>
            </div>
            {messages.length > 0 && (
              <button
                type="button"
                className="chat__icon-btn"
                onClick={recommencer}
                aria-label="Nouvelle conversation"
                title="Nouvelle conversation"
              >
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
                  <path d="M3 3v5h5" />
                </svg>
              </button>
            )}
            <button
              type="button"
              className="chat__icon-btn"
              onClick={fermer}
              aria-label="Fermer l’assistant"
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <path d="M6 6l12 12M18 6 6 18" />
              </svg>
            </button>
          </header>

          <div className="chat__log" ref={fil} role="log" aria-live="polite" aria-busy={attente}>
            {messages.length === 0 && (
              <div className="chat__welcome">
                <p className="chat__bubble chat__bubble--ia">
                  Bonjour ! Je peux vous aider en situation d’urgence : premiers secours, eau et
                  abri, orientation sans GPS ou numéros des secours selon le pays.
                </p>
                <p className="chat__hint">Quelques idées pour commencer :</p>
                <ul className="chat__suggestions">
                  {SUGGESTIONS.map((suggestion) => (
                    <li key={suggestion}>
                      <button type="button" onClick={() => void envoyer(suggestion)}>
                        {suggestion}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {messages.map((message) => (
              <div
                key={message.id}
                className={`chat__bubble chat__bubble--${message.auteur}${message.erreur ? ' is-error' : ''}`}
              >
                <span className="visually-hidden">
                  {message.auteur === 'moi' ? 'Vous : ' : 'Assistant : '}
                </span>
                {message.auteur === 'ia' ? <Contenu texte={message.texte} /> : message.texte}
              </div>
            ))}
            {attente && (
              <div className="chat__bubble chat__bubble--ia chat__typing">
                <span className="visually-hidden">L’assistant écrit…</span>
                <span aria-hidden="true" />
                <span aria-hidden="true" />
                <span aria-hidden="true" />
              </div>
            )}
          </div>

          <form className="chat__form" onSubmit={soumettre}>
            <label htmlFor="chat-saisie" className="visually-hidden">
              Votre question
            </label>
            <textarea
              id="chat-saisie"
              ref={champ}
              rows={1}
              value={saisie}
              maxLength={MAX_CARACTERES}
              placeholder="Posez votre question…"
              onChange={(event) => setSaisie(event.target.value)}
              onKeyDown={touche}
            />
            <button
              type="submit"
              className="chat__send"
              disabled={attente || !saisie.trim()}
              aria-label="Envoyer"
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
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </button>
          </form>
          <p className="chat__disclaimer">
            Réponses générées par une IA, à vérifier. Urgence vitale : appelez le{' '}
            <strong>112</strong>.
          </p>
        </section>
      )}

      <button
        ref={bouton}
        type="button"
        className={`chat__launcher${ouvert ? ' is-open' : ''}`}
        aria-expanded={ouvert}
        aria-label={ouvert ? 'Fermer l’assistant' : 'Ouvrir l’assistant'}
        onClick={() => (ouvert ? fermer() : setOuvert(true))}
      >
        {ouvert ? (
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <path d="M6 9l6 6 6-6" />
          </svg>
        ) : (
          <IconeBulle />
        )}
      </button>
    </div>
  );
}
