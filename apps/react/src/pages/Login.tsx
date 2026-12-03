export function Login() {
  return (
    <>
      <header>
        <h2>Login</h2>
      </header>

      <main>
        <form action="/submit_login" method="post">
          <div className="container">
            <label htmlFor="username">
              <b>Username</b>
            </label>
            <input
              type="text"
              placeholder="Enter Username"
              name="username"
              id="username"
              required
            />

            <label htmlFor="password">
              <b>Password</b>
            </label>
            <input
              type="password"
              placeholder="Enter Password"
              name="password"
              id="password"
              required
            />

            <button type="submit">Login</button>
          </div>

          <div className="container">
            <button type="button" className="cancelbtn">
              Cancel
            </button>
          </div>
        </form>
      </main>
    </>
  );
}
