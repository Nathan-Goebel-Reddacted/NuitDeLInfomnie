import { useState, type FormEvent } from 'react';
import { BaseButton } from '../componant/base_button';
import { BaseTextBox } from '../componant/base_textbox';
import { FormFeedback } from '../componant/FormFeedback';
import { AuthLayout } from '../components/Layout/AuthLayout';
import { WorldMapSvg } from '../components/WorldMap/WorldMapSvg';
import { ApiError } from '../lib/api';
import { useAuth } from '../lib/auth';
import { useAtlas } from '../lib/data';
import { Link, navigate, useLocation } from '../lib/router';
import { usePageTitle } from '../lib/usePageTitle';

export function destinationSure(retour: string | null): string {
  return retour && retour.startsWith('/') && !retour.startsWith('//') ? retour : '/carte';
}

export function LoginPage() {
  usePageTitle('Connexion');
  const { user, login, logout } = useAuth();
  const { atlas } = useAtlas();
  const { search } = useLocation();
  const retour = destinationSure(search.get('retour'));
  const [message, setMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    setIsSubmitting(true);
    setMessage('');
    try {
      await login(String(formData.get('email') ?? ''), String(formData.get('password') ?? ''));
      navigate(retour);
    } catch (error) {
      setIsSubmitting(false);
      if (!(error instanceof ApiError)) throw error;
      setMessage(error.message);
    }
  }

  return (
    <AuthLayout
      variant="dark"
      aside={
        <>
          {atlas && (
            <div className="auth__map">
              <WorldMapSvg
                pays={atlas.pays}
                categorie="global"
                label="Carte du monde des risques"
              />
            </div>
          )}
          <h2>Retrouvez votre espace EpiVigile.</h2>
          <p>
            Risques sanitaires, catastrophes naturelles, environnement et faune : tout ce qu'il faut
            savoir avant de partir, au même endroit.
          </p>
        </>
      }
    >
      {user ? (
        <div className="auth-form auth-done">
          <h1>Vous êtes connecté</h1>
          <p>
            Bonjour {user.first_name}, vous êtes connecté avec {user.email}.
          </p>
          <Link to={retour} className="btn btn--primary btn--large">
            Continuer vers la carte
          </Link>
          <button type="button" className="btn btn--ghost" onClick={() => void logout()}>
            Se déconnecter
          </button>
        </div>
      ) : (
        <form className="auth-form" onSubmit={handleSubmit} aria-labelledby="login-title">
          <header className="auth-form__intro">
            <h1 id="login-title">Se connecter</h1>
            <p>
              Pas encore de compte ? <Link to="/inscription">Créer un compte</Link>
            </p>
          </header>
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
            autoComplete="current-password"
            id="password"
            label="Mot de passe"
            name="password"
            placeholder="Votre mot de passe"
            required
            type="password"
          />
          <FormFeedback isError message={message} />
          <p className="auth-form__privacy">
            La connexion utilise un cookie strictement nécessaire. En savoir plus dans la{' '}
            <Link to="/confidentialite">politique de confidentialité</Link>.
          </p>
          <BaseButton className="auth-form__submit" disabled={isSubmitting} type="submit">
            {isSubmitting ? 'Connexion…' : 'Se connecter'}
          </BaseButton>
          <p className="auth-form__switch">
            <Link to="/">← Retour à l'accueil</Link>
          </p>
        </form>
      )}
    </AuthLayout>
  );
}
