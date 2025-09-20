import React, { useState, useEffect, FormEvent, ChangeEvent } from "react";
import { useNavigate } from "react-router-dom";
import authService from "../../services/auth.service";
import Loader from "../../components/Loader/Loader";
import { LoginCredentials } from "../../types";
import "./Login.scss";

const Login: React.FC = () => {
  const navigate = useNavigate();
  const [credentials, setCredentials] = useState<LoginCredentials>({
    username: "",
    password: "",
  });
  const [loading, setLoading] = useState<boolean>(false);
  const [checkingSession, setCheckingSession] = useState<boolean>(true);
  const [error, setError] = useState<string>("");
  const [redirectUrl, setRedirectUrl] = useState<string>("");

  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const isLogout = urlParams.get("logout") === "true";

    if (isLogout) {
      authService.clearAllData();
      window.history.replaceState({}, document.title, "/");
    }

    const redirect = urlParams.get("redirect");
    if (redirect) {
      setRedirectUrl(redirect);
    }

    checkExistingSession();
  }, []);

  const checkExistingSession = async (): Promise<void> => {
    try {
      setCheckingSession(true);
      const response = await authService.validate();

      if (response.valid && response.user) {
        authService.saveUser(response.user);

        if (redirectUrl) {
          window.location.href = redirectUrl;
        } else {
          navigate("/dashboard");
        }
      }
    } catch (error) {
      authService.clearUser();
    } finally {
      setCheckingSession(false);
    }
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>): Promise<void> => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {

      const response = await authService.login(credentials);

      if (response.success && response.user) {

        authService.saveUser(response.user);

        if (response.redirectUrl || redirectUrl) {
          window.location.href = response.redirectUrl || redirectUrl;
        } else {
          navigate("/dashboard");
        }
      }
    } catch (error: any) {
      setError(
        error.response?.data?.message ||
          "Login failed. Please check your credentials."
      );
      authService.clearUser();
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e: ChangeEvent<HTMLInputElement>): void => {
    const { name, value } = e.target;
    setCredentials((prev) => ({ ...prev, [name]: value }));
    if (error) setError("");
  };

  if (checkingSession) {
    return <Loader message="Checking authentication..." />;
  }

  return (
    <div className="login-container">
      <div className="login-card">
        <div className="login-header">
          <div className="logo">🏢</div>
          <h1>Enterprise SSO</h1>
          <p>Single Sign-On Portal</p>
          {redirectUrl && (
            <div className="redirect-info">
              <span>Redirecting to:</span>
              <strong>{new URL(redirectUrl).hostname}</strong>
            </div>
          )}
        </div>

        <form onSubmit={handleSubmit} className="login-form">
          <div className="form-group">
            <label htmlFor="username">Username or Email</label>
            <input
              type="text"
              id="username"
              name="username"
              value={credentials.username}
              onChange={handleChange}
              required
              disabled={loading}
              placeholder="Enter username or email"
              autoComplete="username"
            />
          </div>

          <div className="form-group">
            <label htmlFor="password">Password</label>
            <input
              type="password"
              id="password"
              name="password"
              value={credentials.password}
              onChange={handleChange}
              required
              disabled={loading}
              placeholder="Enter password"
              autoComplete="current-password"
            />
          </div>

          {error && <div className="error-message">{error}</div>}

          <button type="submit" disabled={loading} className="login-button">
            {loading ? "Signing in..." : "Sign In"}
          </button>
        </form>

        <div className="test-accounts">
          <h3>Test Accounts</h3>
          <div className="account-info">
            <span className="label">Super Admin:</span>
            <span className="value">superadmin / [check .env]</span>
          </div>
          <div className="account-info">
            <span className="label">ERP Admin:</span>
            <span className="value">erpadmin / [check .env]</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
