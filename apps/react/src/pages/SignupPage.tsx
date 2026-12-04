import { useState, type FormEvent } from 'react';
import { BaseButton } from '../componant/base_button';
import { BaseTextBox } from '../componant/base_textbox';
import './SignupPage.css';

export function SignupPage() {
  const [message, setMessage] = useState('');
  const [isError, setIsError] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const formData = new FormData(event.currentTarget);
    const password = String(formData.get('password') ?? '');
    const confirmation = String(formData.get('password-confirmation') ?? '');

    if (password !== confirmation) {
      setIsError(true);
      setMessage('Les mots de passe ne correspondent pas.');
      return;
    }

    setIsSubmitting(true);
    setIsError(false);
    setMessage('');

    let response: Response;
    try {
      response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          first_name: formData.get('first-name'),
          last_name: formData.get('last-name'),
          email: formData.get('email'),
          password,
        }),
      });
    } catch (error) {
      setIsSubmitting(false);
      if (error instanceof TypeError) {
        setIsError(true);
        setMessage("Impossible de joindre l'API. Vérifiez que le backend est démarré.");
        return;
      }
      throw error;
    }

    setIsSubmitting(false);
    const result = (await response.json()) as { detail?: unknown };
    if (!response.ok) {
      setIsError(true);
      setMessage(
        typeof result.detail === 'string'
          ? result.detail
          : 'Vérifiez les informations saisies puis réessayez.',
      );
      return;
    }

    setIsError(false);
    setMessage('Compte créé. Vous êtes maintenant connecté.');
  }

  return (
    <main className="signup-page">
      <section className="signup-card" aria-labelledby="signup-title">
        <div className="signup-mark" aria-hidden="true">
          N
        </div>
        <p className="signup-eyebrow">Bienvenue</p>
        <h1 id="signup-title">Créez votre compte</h1>
        <p className="signup-description">
          Inscrivez-vous pour commencer. Cela ne prend qu'un instant.
        </p>

        <form className="signup-form" onSubmit={handleSubmit}>
          <div className="signup-name-fields">
            <BaseTextBox
              autoComplete="given-name"
              id="first-name"
              label="Prénom"
              name="first-name"
              placeholder="Camille"
              required
            />
            <BaseTextBox
              autoComplete="family-name"
              id="last-name"
              label="Nom"
              name="last-name"
              placeholder="Martin"
              required
            />
          </div>

          <BaseTextBox
            autoComplete="email"
            id="email"
            label="Adresse e-mail"
            name="email"
            placeholder="vous@exemple.fr"
            required
            type="email"
          />

          <BaseTextBox
            autoComplete="new-password"
            id="password"
            label="Mot de passe"
            minLength={8}
            name="password"
            placeholder="8 caractères minimum"
            required
            type="password"
          />

          <BaseTextBox
            autoComplete="new-password"
            id="password-confirmation"
            label="Confirmer le mot de passe"
            minLength={8}
            name="password-confirmation"
            placeholder="Saisissez à nouveau votre mot de passe"
            required
            type="password"
          />

          <BaseButton className="signup-submit" disabled={isSubmitting} type="submit">
            {isSubmitting ? 'Création du compte…' : 'Créer mon compte'}
          </BaseButton>

          {message && (
            <p
              className={`signup-feedback${isError ? ' is-error' : ''}`}
              role={isError ? 'alert' : 'status'}
            >
              {message}
            </p>
          )}
        </form>

        <p className="signup-login">
          Vous avez déjà un compte ? <span>Connectez-vous prochainement.</span>
        </p>
      </section>
    </main>
  );
}
