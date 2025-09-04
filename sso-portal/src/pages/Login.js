import React, { useState, useEffect } from "react";
import axios from "../config/axios";
import "./Login.css";

const Login = () => {
  const [credentials, setCredentials] = useState({
    username: "",
    password: "",
  });
  const [loading, setLoading] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);
  const [error, setError] = useState("");
  const [redirectUrl, setRedirectUrl] = useState("");

  useEffect(() => {
    // Clear any stale data on login page load
    const urlParams = new URLSearchParams(window.location.search);
    const isLogout = urlParams.get("logout") === "true";

    if (isLogout) {
      // Clear everything if coming from logout
      localStorage.clear();
      sessionStorage.clear();

      // Clear all cookies
      document.cookie.split(";").forEach(function (c) {
        document.cookie = c
          .replace(/^ +/, "")
          .replace(
            /=.*/,
            "=;expires=" + new Date().toUTCString() + ";path=/;domain=localhost"
          );
      });

      // Remove logout param from URL
      window.history.replaceState({}, document.title, "/");
    }

    // Get redirect URL
    const redirect = urlParams.get("redirect");
    if (redirect) {
      setRedirectUrl(redirect);
    }

    // Check existing session
    checkExistingSession();
  }, []);

  const checkExistingSession = async () => {
    try {
      setCheckingSession(true);

      const response = await axios.get("/api/auth/validate");

      if (response.data.valid && response.data.user) {
        console.log("Valid session found");
        // Save to localStorage with correct structure
        localStorage.setItem("sso_user", JSON.stringify(response.data.user));

        // Redirect to dashboard
        if (redirectUrl) {
          window.location.href = redirectUrl;
        } else {
          window.location.href = "/dashboard";
        }
      }
    } catch (error) {
      console.log("No existing session");
      // Clear any stale localStorage
      localStorage.removeItem("sso_user");
    } finally {
      setCheckingSession(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const response = await axios.post("/api/auth/login", credentials);

      if (response.data.success) {
        console.log("Login successful:", response.data);

        // Login response'da user + systems kelishi kerak
        const userData = {
          ...response.data.user,
          sessionId: response.data.sessionId,
          // Systems kelsa, qo'shish
          systems: response.data.user.systems || [],
        };

        // Save complete user data to localStorage
        localStorage.setItem("sso_user", JSON.stringify(userData));

        // Redirect
        if (response.data.redirectUrl || redirectUrl) {
          window.location.href = response.data.redirectUrl || redirectUrl;
        } else {
          window.location.href = "/dashboard";
        }
      }
    } catch (error) {
      console.error("Login error:", error);
      setError(
        error.response?.data?.message ||
          "Login failed. Please check your credentials."
      );
      // Clear any stale data on error
      localStorage.removeItem("sso_user");
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    setCredentials({
      ...credentials,
      [e.target.name]: e.target.value,
    });
    if (error) setError("");
  };

  if (checkingSession) {
    return (
      <div className="login-container">
        <div className="login-card">
          <div className="loading-state">
            <div className="spinner"></div>
            <p>Checking authentication...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="login-container">
      <div className="login-card">
        <div className="login-header">
          <h1>🏢 Enterprise SSO</h1>
          <p>Single Sign-On Portal</p>
          {redirectUrl && (
            <div className="redirect-info">
              Redirecting to: <strong>{new URL(redirectUrl).hostname}</strong>
            </div>
          )}
        </div>

        <form onSubmit={handleSubmit} className="login-form">
          <div className="form-group">
            <label>Username or Email</label>
            <input
              type="text"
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
            <label>Password</label>
            <input
              type="password"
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
          <h3>Test Accounts:</h3>
          <p>
            <strong>Super Admin:</strong> superadmin / Admin123!
          </p>
          <p>
            <strong>ERP Admin:</strong> erpadmin / Admin123!
          </p>
        </div>
      </div>
    </div>
  );
};

export default Login;
