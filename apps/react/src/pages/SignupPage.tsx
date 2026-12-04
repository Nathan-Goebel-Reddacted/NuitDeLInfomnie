import { useState, type FormEvent } from 'react';
import { BaseButton } from '../componant/base_button';
import { FormFeedback } from '../componant/FormFeedback';
import { SignupCredentialsFields } from '../componant/SignupCredentialsFields';
import { SignupIntro } from '../componant/SignupIntro';
import { SignupNameFields } from '../componant/SignupNameFields';
import { AuthLayout } from '../components/Layout/AuthLayout';
import { ApiError } from '../lib/api';
import { useAuth } from '../lib/auth';
import { useAtlas } from '../lib/data';
import { Link, navigate, useLocation } from '../lib/router';
import { usePageTitle } from '../lib/usePageTitle';
import { destinationSure } from './LoginPage';

const FORCES = [
  { label: 'Trop court : 8 caractères minimum', couleur: '#dc2626' },
  { label: 'Mot de passe faible', couleur: '#f97316' },
  { label: 'Mot de passe correct', couleur: '#ca8a04' },
  { label: 'Mot de passe solide', couleur: '#15803d' },
  { label: 'Mot de passe très solide', couleur: '#15803d' },
];

function force(motDePasse: string): number {
  if (motDePasse.length < 8) return 0;
  let score = 1;
  if (motDePasse.length >= 12) score += 1;
  if (/[a-z]/.test(motDePasse) && /[A-Z]/.test(motDePasse)) score += 1;
  if (/\d/.test(motDePasse) && /[^A-Za-z0-9]/.test(motDePasse)) score += 1;
  return Math.min(score, 4);
}

const AVANTAGES = [
  {
    titre: '177 pays couverts',
    texte: 'Un niveau de risque par catégorie, calculé à partir d’indices officiels.',
  },
  {
    titre: 'Des conseils concrets',
    texte: 'Transmission des maladies, réflexes face aux catastrophes, espèces à éviter.',
  },
  {
    titre: 'Des sources vérifiables',
    texte: 'Chaque fiche renvoie vers l’OMS, INFORM (Commission européenne) et GBIF.',
  },
];

export function SignupPage() {
  usePageTitle('Créer un compte');
  const { user, register } = useAuth();
  const { atlas } = useAtlas();
  const { search } = useLocation();
  const retour = destinationSure(search.get('retour'));
  const [message, setMessage] = useState('');
  const [isError, setIsError] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [niveau, setNiveau] = useState<number | null>(null);
  const japon = atlas?.parCode.get('JPN');

  function handleInput(event: FormEvent<HTMLFormElement>) {
    const champ = event.target as HTMLInputElement;
    if (champ.name === 'password') setNiveau(champ.value ? force(champ.value) : null);
  }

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
    try {
      await register({
        first_name: String(formData.get('first-name') ?? ''),
        last_name: String(formData.get('last-name') ?? ''),
        email: String(formData.get('email') ?? ''),
        password,
      });
      navigate(retour);
    } catch (error) {
      setIsSubmitting(false);
      if (!(error instanceof ApiError)) throw error;
      setIsError(true);
      setMessage(error.message);
    }
  }

  return (
    <AuthLayout
      variant="brand"
      aside={
        <>
          <h2>Préparez chaque voyage en connaissant les risques.</h2>
          <ul className="auth__benefits">
            {AVANTAGES.map((avantage) => (
              <li key={avantage.titre}>
                <span className="auth__check" aria-hidden="true">
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="#ffffff"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="m5 12 5 5 9-10" />
                  </svg>
                </span>
                <div>
                  <h3>{avantage.titre}</h3>
                  <p>{avantage.texte}</p>
                </div>
              </li>
            ))}
          </ul>
          {japon?.danger?.zone && (
            <div className="auth__photo">
              <img
                src={japon.danger.zone.image.fichier}
                alt={`${japon.danger.zone.nom} (${japon.nom})`}
              />
              <span>
                {japon.nom} · {japon.danger.zone.nom}
              </span>
            </div>
          )}
        </>
      }
    >
      {user ? (
        <div className="auth-form auth-done">
          <h1>Bienvenue {user.first_name} !</h1>
          <p>Votre compte est prêt.</p>
          <Link to={retour} className="btn btn--primary btn--large">
            Explorer la carte
          </Link>
        </div>
      ) : (
        <form
          className="auth-form"
          onSubmit={handleSubmit}
          onInput={handleInput}
          aria-labelledby="signup-title"
        >
          <SignupIntro />
          <SignupNameFields />
          <SignupCredentialsFields />
          <div className="strength" id="force-mot-de-passe" aria-live="polite">
            <div className="strength__bars" aria-hidden="true">
              {[1, 2, 3, 4].map((barre) => (
                <span
                  key={barre}
                  style={
                    niveau !== null && barre <= Math.max(niveau, 1)
                      ? { background: FORCES[niveau].couleur }
                      : undefined
                  }
                />
              ))}
            </div>
            <p style={{ color: niveau !== null ? FORCES[niveau].couleur : '#6b7099' }}>
              {niveau !== null ? FORCES[niveau].label : '8 caractères minimum'}
            </p>
          </div>
          <FormFeedback isError={isError} message={message} />
          <p className="auth-form__privacy">
            Consultez comment vos données sont utilisées dans la{' '}
            <Link to="/confidentialite">politique de confidentialité</Link>.
          </p>
          <BaseButton className="auth-form__submit" disabled={isSubmitting} type="submit">
            {isSubmitting ? 'Création du compte…' : 'Créer mon compte'}
          </BaseButton>
          <p className="auth-form__switch">
            <Link to="/">← Retour à l'accueil</Link>
          </p>
        </form>
      )}
    </AuthLayout>
  );
}
