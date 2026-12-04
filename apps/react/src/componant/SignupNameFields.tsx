import { BaseTextBox } from './base_textbox';

export function SignupNameFields() {
  return (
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
  );
}
