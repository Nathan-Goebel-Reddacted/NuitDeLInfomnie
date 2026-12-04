import { useState, type FormEvent } from 'react';
import { BaseButton } from '../componant/base_button';
import { FormFeedback } from '../componant/FormFeedback';
import { SignupCredentialsFields } from '../componant/SignupCredentialsFields';
import { SignupFooter } from '../componant/SignupFooter';
import { SignupIntro } from '../componant/SignupIntro';
import { SignupNameFields } from '../componant/SignupNameFields';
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
        <SignupIntro />

        <form className="signup-form" onSubmit={handleSubmit}>
          <SignupNameFields />
          <SignupCredentialsFields />

          <BaseButton className="signup-submit" disabled={isSubmitting} type="submit">
            {isSubmitting ? 'Création du compte…' : 'Créer mon compte'}
          </BaseButton>

          <FormFeedback isError={isError} message={message} />
          {message && (
            <p
              className={`signup-feedback${isError ? ' is-error' : ''}`}
              role={isError ? 'alert' : 'status'}
            >
              {message}
            </p>
          )}
        </form>

        <SignupFooter />
      </section>
    </main>
  );
}
