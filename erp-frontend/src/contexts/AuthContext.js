import React, { createContext, useContext, useState, useEffect } from "react";
import axios from "axios";

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkAuthStatus();
  }, []);

  const checkAuthStatus = async () => {
    try {
      const response = await axios.get(
        `${process.env.REACT_APP_AUTH_URL}/api/auth/validate`,
        { withCredentials: true }
      );

      if (response.data.valid) {
        // Check if user has ERP permissions
        const erpPermissions = response.data.user?.role?.permissions?.erp;

        if (!erpPermissions || Object.keys(erpPermissions).length === 0) {
          // User has no ERP access
          alert("You do not have access to ERP system");
          redirectToPortal();
        } else {
          setUser(response.data.user);
        }
      } else {
        redirectToLogin();
      }
    } catch (error) {
      console.log("Not authenticated");
      redirectToLogin();
    } finally {
      setLoading(false);
    }
  };

  const redirectToLogin = () => {
    const currentUrl = window.location.href;
    const ssoUrl = `${
      process.env.REACT_APP_SSO_URL
    }?redirect=${encodeURIComponent(currentUrl)}`;
    window.location.href = ssoUrl;
  };

  const redirectToPortal = () => {
    window.location.href = process.env.REACT_APP_SSO_URL + "/dashboard";
  };

  const logout = async () => {
    console.log("ERP Logout initiated");

    try {
      await axios.post(
        `${process.env.REACT_APP_AUTH_URL}/api/auth/logout`,
        {},
        { withCredentials: true }
      );
    } catch (error) {
      console.error("Logout error:", error);
    } finally {
      // Clear all local data
      localStorage.clear();
      sessionStorage.clear();
      setUser(null);

      // Redirect to SSO with logout flag
      window.location.href = `${process.env.REACT_APP_SSO_URL}/?logout=true`;
    }
  };

  const hasPermission = (resource, action) => {
    if (!user || !user.role || !user.role.permissions) return false;

    // Check ERP-specific permissions
    const erpPermissions = user.role.permissions.erp || {};
    const resourcePermissions = erpPermissions[resource] || [];

    return resourcePermissions.includes(action);
  };

  const value = {
    user,
    loading,
    logout,
    hasPermission,
    checkAuthStatus,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
