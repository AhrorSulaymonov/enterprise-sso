import React from "react";
import { Link, useLocation } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import "./Layout.css";

const Layout = ({ children }) => {
  const { user, loading, logout, hasPermission } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="loading-container">
        <div className="spinner"></div>
        <p>Loading ERP System...</p>
      </div>
    );
  }

  const navigation = [
    {
      name: "Dashboard",
      href: "/",
      icon: "📊",
    },
    {
      name: "Students",
      href: "/students",
      icon: "🎓",
      permission: { resource: "student", action: "get" },
    },
    {
      name: "Teachers",
      href: "/teachers",
      icon: "👨‍🏫",
      permission: { resource: "teacher", action: "get" },
    },
    {
      name: "Courses",
      href: "/courses",
      icon: "📚",
      permission: { resource: "course", action: "get" },
    },
  ];

  const filteredNavigation = navigation.filter(
    (item) =>
      !item.permission ||
      hasPermission(item.permission.resource, item.permission.action)
  );

  return (
    <div className="layout">
      <div className="sidebar">
        <div className="sidebar-header">
          <h2>🎓 ERP System</h2>
        </div>
        <nav className="sidebar-nav">
          {filteredNavigation.map((item) => (
            <Link
              key={item.name}
              to={item.href}
              className={`nav-link ${
                location.pathname === item.href ? "active" : ""
              }`}
            >
              <span className="nav-icon">{item.icon}</span>
              {item.name}
            </Link>
          ))}
        </nav>
        <div className="sidebar-footer">
          <div className="user-info">
            <div className="user-name">{user?.fullName || user?.username}</div>
            <div className="user-role">{user?.role?.name}</div>
          </div>
        </div>
      </div>

      <div className="main-content">
        <header className="main-header">
          <h1>Educational Resource Planning</h1>
          <div className="header-actions">
            <Link
              to={`${process.env.REACT_APP_SSO_URL}/dashboard`}
              className="portal-link"
            >
              Portal
            </Link>
            <button onClick={logout} className="logout-btn">
              Logout
            </button>
          </div>
        </header>
        <main className="main-body">{children}</main>
      </div>
    </div>
  );
};

export default Layout;
