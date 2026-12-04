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

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const formData = new FormData(event.currentTarget);
    const password = formData.get('password');
    const confirmation = formData.get('password-confirmation');

    if (password !== confirmation) {
      setIsError(true);
      setMessage('Les mots de passe ne correspondent pas.');
      return;
    }

    setIsError(false);
    setMessage("Le formulaire est valide, mais l'inscription n'est pas encore connectée.");
  }

  return (
    <main className="signup-page">
      <section className="signup-card" aria-labelledby="signup-title">
        <SignupIntro />

        <form className="signup-form" onSubmit={handleSubmit}>
          <SignupNameFields />
          <SignupCredentialsFields />

          <BaseButton className="signup-submit" type="submit">
            Créer mon compte
          </BaseButton>

          <FormFeedback isError={isError} message={message} />
        </form>

        <SignupFooter />
      </section>
    </main>
  );
}
