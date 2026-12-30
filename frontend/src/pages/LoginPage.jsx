import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";

export default function LoginPage() {
  const { login } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    try {
      await login(email, password);
      navigate("/");
    } catch (err) {
      setError(err.response?.data?.message || "Login failed");
    }
  };

  return (
    <div className="login-wrap">
      <section className="login-brand">
        <img src="/assets/logo.png.jpg" alt="Vavuniya Vipulanantha College logo" />
        <h1>Vavuniya Vipulanantha College</h1>
        <p>Sports Meet Manager</p>
        <div className="login-house-strip" aria-hidden="true">
          <i className="house-red" />
          <i className="house-yellow" />
          <i className="house-green" />
          <i className="house-blue" />
        </div>
      </section>

      <section className="login-side">
        <button type="button" className="btn ghost small login-theme-toggle" onClick={toggleTheme}>
          {theme === "light" ? "Dark theme" : "Light theme"}
        </button>

        <form onSubmit={submit} className="login-card">
          <h2>Admin Login</h2>
          <p className="muted">Sign in to manage the sports meet.</p>

          <label htmlFor="username">Username</label>
          <input id="username" type="text" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Enter username" required />

          <label htmlFor="password">Password</label>
          <input id="password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Enter password" required />

          {error && <p className="error" role="alert">{error}</p>}
          <button className="btn" type="submit">Sign In</button>
          <p className="login-designer-credit">Software Designer - S.Kapilash</p>
        </form>
      </section>
    </div>
  );
}
