import React, { useState, useEffect } from "react";
import axios from "../config/axios";
import "./Dashboard.css";

const Dashboard = () => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchUserInfo();
  }, []);

  const fetchUserInfo = async () => {
    try {
      setLoading(true);
      setError(null);

      // /api/auth/validate endpoint'ni ishlatamiz (u ishlayapti)
      const response = await axios.get("/api/auth/validate");

      if (response.data.valid && response.data.user) {
        console.log("Got user from server:", response.data.user);
        setUser(response.data.user);
        // Update localStorage
        localStorage.setItem("sso_user", JSON.stringify(response.data.user));
        // Clear any previous errors
        setError(null);
      } else {
        // Not valid, check localStorage
        throw new Error("Invalid session");
      }
    } catch (error) {
      console.error("Error fetching user info:", error);

      // Try localStorage as fallback
      const cachedUser = localStorage.getItem("sso_user");
      if (cachedUser) {
        try {
          const parsedUser = JSON.parse(cachedUser);
          console.log("Using cached user data:", parsedUser);
          setUser(parsedUser);
          // Don't show error if we have cached data
          // setError('Unable to refresh user data. Using cached information.');
        } catch (parseError) {
          console.error("Error parsing cached user:", parseError);
          // Redirect to login if no valid data
          window.location.href = "/";
        }
      } else {
        // No cached data, must login
        console.log("No user data available, redirecting to login");
        window.location.href = "/";
      }
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    console.log("Logging out...");

    try {
      // Call logout endpoint
      await axios.post("/api/auth/logout");
      console.log("Logout successful");
    } catch (error) {
      console.error("Logout error:", error);
    } finally {
      // ALWAYS clear everything
      console.log("Clearing local data...");

      // Clear localStorage
      localStorage.clear();
      sessionStorage.clear();

      // Clear cookies manually (backup)
      document.cookie.split(";").forEach(function (c) {
        document.cookie = c
          .replace(/^ +/, "")
          .replace(
            /=.*/,
            "=;expires=" + new Date().toUTCString() + ";path=/;domain=localhost"
          );
      });

      // Force redirect to login
      window.location.href = "/?logout=true";
    }
  };

  // Get accessible systems
  const getAccessibleSystems = () => {
    const systems = [];
    const permissions = user?.role?.permissions || {};

    if (permissions.erp && Object.keys(permissions.erp).length > 0) {
      systems.push({
        name: "ERP System",
        url: "http://localhost:5001",
        icon: "📊",
        description: "Enterprise Resource Planning",
        color: "erp",
      });
    }

    if (permissions.crm && Object.keys(permissions.crm).length > 0) {
      systems.push({
        name: "CRM System",
        url: "http://localhost:5002",
        icon: "👥",
        description: "Customer Relationship Management",
        color: "crm",
      });
    }

    if (permissions.hrm && Object.keys(permissions.hrm).length > 0) {
      systems.push({
        name: "HRM System",
        url: "http://localhost:5003",
        icon: "👨‍💼",
        description: "Human Resource Management",
        color: "hrm",
      });
    }

    return systems;
  };

  if (loading) {
    return (
      <div className="loading">
        <div className="spinner"></div>
        <p>Loading dashboard...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="error-state">
        <h2>Unable to load user data</h2>
        <button
          onClick={() => (window.location.href = "/")}
          className="btn-primary"
        >
          Return to Login
        </button>
      </div>
    );
  }

  const accessibleSystems = getAccessibleSystems();

  return (
    <div className="dashboard">
      <header className="dashboard-header">
        <div className="header-content">
          <h1>🏢 Enterprise Portal</h1>
          <div className="user-info">
            <span className="user-name">
              {user?.fullName || user?.username}
            </span>
            <span className="user-role">{user?.role?.name}</span>
            <button onClick={handleLogout} className="logout-btn">
              Logout
            </button>
          </div>
        </div>
      </header>

      {error && <div className="warning-banner">{error}</div>}

      <main className="dashboard-main">
        <div className="welcome-section">
          <h2>Welcome, {user?.fullName || user?.username}!</h2>
          <p>
            {accessibleSystems.length > 0
              ? "Access your authorized systems below"
              : "You currently have no system access. Please contact your administrator."}
          </p>
        </div>

        {accessibleSystems.length > 0 && (
          <div className="systems-grid">
            {accessibleSystems.map((system) => (
              <a
                key={system.name}
                href={system.url}
                className={`system-card ${system.color}`}
              >
                <div className="system-icon">{system.icon}</div>
                <div className="system-content">
                  <h3>{system.name}</h3>
                  <p>{system.description}</p>
                  <span className="system-access">Access →</span>
                </div>
              </a>
            ))}
          </div>
        )}

        <div className="permissions-section">
          <h3>Your Permissions</h3>
          {Object.keys(user?.role?.permissions || {}).length > 0 ? (
            <div className="permissions-grid">
              {Object.entries(user?.role?.permissions || {}).map(
                ([service, resources]) => (
                  <div key={service} className="permission-card">
                    <h4>{service.toUpperCase()}</h4>
                    {Object.entries(resources || {}).map(
                      ([resource, actions]) => (
                        <div key={resource} className="resource-permissions">
                          <span className="resource-name">{resource}:</span>
                          <div className="actions">
                            {(actions || []).map((action) => (
                              <span key={action} className="action-tag">
                                {action}
                              </span>
                            ))}
                          </div>
                        </div>
                      )
                    )}
                  </div>
                )
              )}
            </div>
          ) : (
            <p className="no-permissions">No permissions assigned</p>
          )}
        </div>
      </main>
    </div>
  );
};

export default Dashboard;
