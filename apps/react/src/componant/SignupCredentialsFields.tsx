import { BaseTextBox } from './base_textbox';

export function SignupCredentialsFields() {
  return (
    <>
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
        aria-describedby="force-mot-de-passe"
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
    </>
  );
}
