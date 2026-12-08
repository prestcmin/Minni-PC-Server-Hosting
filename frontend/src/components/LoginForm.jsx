import { useState } from "react";

import { login } from "../services/api";

function LoginForm({
  onLogin,
  initialError = "",
}) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(initialError);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();

    setError("");
    setSubmitting(true);

    try {
      const result = await login(
        username,
        password,
      );

      onLogin(result.user);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="login-page">
      <section className="login-panel">
        <p className="eyebrow">MINNI-PC HOSTING</p>

        <h1>Sign in</h1>

        <p className="page-description">
          Sign in to manage your game servers.
        </p>

        {error && (
          <p
  className="error-message"
  role="alert"
>
  {error}
</p>
        )}

        <form
          className="login-form"
          onSubmit={handleSubmit}
        >
          <label className="form-group">
            <span>Username</span>

            <input
              type="text"
              value={username}
              onChange={(event) =>
                setUsername(event.target.value)
              }
              autoComplete="username"
              required
            />
          </label>

          <label className="form-group">
            <span>Password</span>

            <input
              type="password"
              value={password}
              onChange={(event) =>
                setPassword(event.target.value)
              }
              autoComplete="current-password"
              required
            />
          </label>

          <button
            className="primary-button"
            type="submit"
            disabled={submitting}
          >
            {submitting ? "Signing in..." : "Sign in"}
          </button>
        </form>
      </section>
    </main>
  );
}

export default LoginForm;
