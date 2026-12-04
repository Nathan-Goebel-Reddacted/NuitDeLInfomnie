import { Link } from '../lib/router';

export function SignupIntro() {
  return (
    <header className="auth-form__intro">
      <h1 id="signup-title">Créez votre compte</h1>
      <p>
        Déjà inscrit ? <Link to="/connexion">Se connecter</Link>
      </p>
    </header>
  );
}
