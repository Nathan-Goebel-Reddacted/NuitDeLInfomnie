import { type FormEvent, useRef, useState } from 'react';
import { ask } from '../lib/assistant';
import { useAtlas } from '../lib/data';
import { useOnline } from '../lib/useOnline';
import { usePageTitle } from '../lib/usePageTitle';
import './AssistantPage.css';

interface Message {
  role: 'user' | 'assistant';
  text: string;
  offline?: boolean;
}

export function AssistantPage() {
  usePageTitle('Assistant');
  const { atlas } = useAtlas();
  const online = useOnline();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const sessionId = useRef<string | null>(null);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const prompt = input.trim();
    if (!prompt || busy) return;
    setInput('');
    setMessages((prev) => [...prev, { role: 'user', text: prompt }]);
    setBusy(true);
    try {
      const { turn, sessionId: sid } = await ask(prompt, sessionId.current, atlas);
      sessionId.current = sid;
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', text: turn.text, offline: turn.offline },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', text: 'Une erreur est survenue. Réessaie dans un instant.' },
      ]);
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="assistant">
      <div className="assistant__head">
        <h1>Assistant de survie</h1>
        <span
          className={`assistant__status assistant__status--${online ? 'online' : 'offline'}`}
          aria-live="polite"
        >
          {online ? 'En ligne' : 'Hors connexion'}
        </span>
      </div>

      <div className="assistant__log" role="log" aria-live="polite">
        {messages.length === 0 && (
          <p className="assistant__hint">
            Décris ta situation : un geste de secours, les risques d'un pays, un numéro d'urgence.
            L'assistant répond même hors connexion pour l'essentiel.
          </p>
        )}
        {messages.map((message, index) => (
          <div key={index} className={`assistant__msg assistant__msg--${message.role}`}>
            <p className="assistant__text">{message.text}</p>
            {message.offline && <span className="assistant__badge">Réponse hors connexion</span>}
          </div>
        ))}
      </div>

      <form className="assistant__form" onSubmit={submit}>
        <input
          type="text"
          className="assistant__input"
          value={input}
          onChange={(event) => setInput(event.target.value)}
          placeholder="Ta question…"
          aria-label="Votre question"
        />
        <button type="submit" className="btn btn--primary" disabled={busy || !input.trim()}>
          {busy ? '…' : 'Envoyer'}
        </button>
      </form>
    </main>
  );
}
