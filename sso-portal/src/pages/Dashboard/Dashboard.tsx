import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import authService from "../../services/auth.service";
import Loader from "../../components/Loader/Loader";
import { User } from "../../types";
import "./Dashboard.scss";

const Dashboard: React.FC = () => {
  const navigate = useNavigate();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    fetchUserInfo();
  }, []);

  const fetchUserInfo = async (): Promise<void> => {
    try {
      setLoading(true);


      const response = await authService.validate();

   
      if (response.valid && response.user) {
        setUser(response.user);
        authService.saveUser(response.user);
      } else {
        throw new Error("Invalid session");
      }
    } catch (error) {

      const cachedUser = authService.getUser();

      if (cachedUser) {
        setUser(cachedUser);
      } else {
        navigate("/");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async (): Promise<void> => {
    try {
      await authService.logout();
    } catch (error) {
      // Continue with logout
    } finally {
      authService.clearAllData();
      window.location.href = "/?logout=true";
    }
  };

  if (loading) {
    return <Loader message="Loading dashboard..." />;
  }

  if (!user) {
    return (
      <div className="error-state">
        <h2>Unable to load user data</h2>
        <button onClick={() => navigate("/")} className="btn-primary">
          Return to Login
        </button>
      </div>
    );
  }

  const systems = user.systems || [];
  const permissions = user.permissions || {};

  return (
    <div className="dashboard">
      <header className="dashboard-header">
        <div className="header-content">
          <div className="header-left">
            <h1>🏢 Enterprise Portal</h1>
          </div>
          <div className="header-right">
            <div className="user-info">
              <span className="user-name">
                {user.fullName || user.username}
              </span>
              <div className="user-roles">
                {user.roles?.map((role) => (
                  <span
                    key={`${role.system}-${role.name}`}
                    className="role-badge"
                  >
                    {role.system.toUpperCase()}: {role.name}
                  </span>
                ))}
              </div>
            </div>
            <button onClick={handleLogout} className="logout-btn">
              Logout
            </button>
          </div>
        </div>
      </header>

      <main className="dashboard-main">
        <section className="welcome-section">
          <h2>Welcome, {user.fullName || user.username}!</h2>
          <p>
            {systems.length > 0
              ? "Access your authorized systems below"
              : "You currently have no system access. Please contact your administrator."}
          </p>
        </section>

        {systems.length > 0 && (
          <section className="systems-section">
            <h3>Available Systems</h3>
            <div className="systems-grid">
              {systems.map((system) => (
                <a
                  key={system.code}
                  href={system.url}
                  className={`system-card system-${system.code}`}
                >
                  <div className="system-icon">{system.icon}</div>
                  <div className="system-content">
                    <h4>{system.name}</h4>
                    <p>{system.description}</p>
                    <span className="system-link">Access System →</span>
                  </div>
                </a>
              ))}
            </div>
          </section>
        )}

        <section className="permissions-section">
          <h3>Your Permissions</h3>
          {Object.keys(permissions).length > 0 ? (
            <div className="permissions-grid">
              {Object.entries(permissions).map(([system, resources]) => (
                <div key={system} className="permission-card">
                  <h4>{system.toUpperCase()}</h4>
                  <div className="resources">
                    {Object.entries(resources).map(([resource, actions]) => (
                      <div key={resource} className="resource-item">
                        <span className="resource-name">{resource}</span>
                        <div className="actions">
                          {(actions as string[]).map((action) => (
                            <span key={action} className="action-tag">
                              {action}
                            </span>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="no-permissions">
              <p>No permissions assigned</p>
            </div>
          )}
        </section>
      </main>
    </div>
  );
};

export default Dashboard;
