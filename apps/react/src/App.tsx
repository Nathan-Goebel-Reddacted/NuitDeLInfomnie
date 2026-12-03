export function App() {
  return (
    <main style={{ fontFamily: 'sans-serif', padding: '2rem' }}>
      <h1>Centre d'aide</h1>

      <section>
        <h2>Questions fréquentes</h2>

        <details>
          <summary>Comment réinitialiser mon mot de passe ?</summary>
          <p>Cliquez sur « Mot de passe oublié » sur la page de connexion.</p>
        </details>

        <details>
          <summary>Comment modifier mes informations ?</summary>
          <p>Rendez-vous dans les paramètres de votre compte.</p>
        </details>

        <details>
          <summary>Comment nous contacter ?</summary>
          <p>Vous pouvez nous contacter avec le formulaire ci-dessous.</p>
        </details>
      </section>

      <section>
        <h2>Nous contacter</h2>

        <form>
          <label htmlFor="nom">Nom</label>
          <br />
          <input type="text" id="nom" />
          <br />
          <br />

          <label htmlFor="email">Email</label>
          <br />
          <input type="email" id="email" />
          <br />
          <br />

          <label htmlFor="message">Message</label>
          <br />
          <textarea id="message" rows={4} />
          <br />
          <br />

          <button type="submit">Envoyer</button>
        </form>
      </section>

      <footer>
        <p>© Support</p>
      </footer>
    </main>
  );
}
