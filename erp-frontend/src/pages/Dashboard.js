import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { studentsApi } from "../services/api";
import "./Dashboard.css";

const Dashboard = () => {
  const { user, hasPermission } = useAuth();
  const [stats, setStats] = useState({
    students: 0,
    teachers: 0,
    courses: 0,
    loading: true,
  });

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      if (hasPermission("student", "get")) {
        const response = await studentsApi.getAll({ limit: 1 });
        setStats((prev) => ({
          ...prev,
          students: response.data.pagination?.total || 0,
          loading: false,
        }));
      } else {
        setStats((prev) => ({ ...prev, loading: false }));
      }
    } catch (error) {
      console.error("Error fetching stats:", error);
      setStats((prev) => ({ ...prev, loading: false }));
    }
  };

  const cards = [
    {
      title: "Students",
      count: stats.students,
      icon: "🎓",
      color: "blue",
      link: "/students",
      permission: { resource: "student", action: "get" },
    },
    {
      title: "Teachers",
      count: stats.teachers,
      icon: "👨‍🏫",
      color: "green",
      link: "/teachers",
      permission: { resource: "teacher", action: "get" },
    },
    {
      title: "Courses",
      count: stats.courses,
      icon: "📚",
      color: "purple",
      link: "/courses",
      permission: { resource: "course", action: "get" },
    },
  ];

  const visibleCards = cards.filter((card) =>
    hasPermission(card.permission.resource, card.permission.action)
  );

  return (
    <div className="dashboard">
      <div className="dashboard-header">
        <h1>Dashboard Overview</h1>
        <p>Welcome to the ERP System, {user?.fullName || user?.username}</p>
      </div>

      <div className="stats-grid">
        {visibleCards.map((card, index) => (
          <Link
            key={index}
            to={card.link}
            className={`stat-card ${card.color}`}
          >
            <div className="stat-icon">{card.icon}</div>
            <div className="stat-content">
              <h3>{stats.loading ? "..." : card.count}</h3>
              <p>{card.title}</p>
            </div>
          </Link>
        ))}
      </div>

      <div className="dashboard-grid">
        <div className="dashboard-card">
          <h3>Your Role & Permissions</h3>
          <div className="role-info">
            <div className="role-badge">{user?.role?.name}</div>
            <div className="permissions-list">
              <h4>ERP Permissions:</h4>
              {Object.entries(user?.role?.permissions?.erp || {}).map(
                ([resource, actions]) => (
                  <div key={resource} className="permission-item">
                    <strong>{resource}:</strong> {actions.join(", ")}
                  </div>
                )
              )}
            </div>
          </div>
        </div>

        <div className="dashboard-card">
          <h3>Quick Actions</h3>
          <div className="quick-actions">
            {hasPermission("student", "create") && (
              <Link to="/students" className="action-btn">
                Add New Student
              </Link>
            )}
            {hasPermission("teacher", "create") && (
              <Link to="/teachers" className="action-btn">
                Add New Teacher
              </Link>
            )}
            {hasPermission("course", "create") && (
              <Link to="/courses" className="action-btn">
                Create New Course
              </Link>
            )}
            {!hasPermission("student", "create") &&
              !hasPermission("teacher", "create") &&
              !hasPermission("course", "create") && (
                <p className="no-actions">
                  No actions available with your current permissions
                </p>
              )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
