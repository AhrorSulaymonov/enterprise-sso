import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  ReactNode,
} from "react";
import axios from "axios";
import { User } from "../types";

interface AuthContextType {
  user: User | null;
  loading: boolean;
  logout: () => Promise<void>;
  hasPermission: (resource: string, action: string) => boolean;
  checkAuthStatus: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return context;
};

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    checkAuthStatus();
  }, []);

  const checkAuthStatus = async (): Promise<void> => {
    try {
      const response = await axios.get(
        `${process.env.REACT_APP_AUTH_URL}/api/auth/validate`,
        { withCredentials: true }
      );

      if (response.data.valid) {
        // Check if user has ERP permissions
        const erpPermissions = response.data.user?.permissions?.erp;

        if (!erpPermissions || Object.keys(erpPermissions).length === 0) {
          alert("You do not have access to ERP system");
          redirectToPortal();
        } else {
          setUser({
            id: response.data.user.id,
            username: response.data.user.username,
            sessionId: response.data.user.sessionId,
            erpPermissions: erpPermissions,
          });
        }
      } else {
        redirectToLogin();
      }
    } catch (error) {
      redirectToLogin();
    } finally {
      setLoading(false);
    }
  };

  const redirectToLogin = (): void => {
    const currentUrl = window.location.href;
    const ssoUrl = `${
      process.env.REACT_APP_SSO_URL
    }?redirect=${encodeURIComponent(currentUrl)}`;
    window.location.href = ssoUrl;
  };

  const redirectToPortal = (): void => {
    window.location.href = `${process.env.REACT_APP_SSO_URL}/dashboard`;
  };

  const logout = async (): Promise<void> => {
    try {
      await axios.post(
        `${process.env.REACT_APP_AUTH_URL}/api/auth/logout`,
        {},
        { withCredentials: true }
      );
    } catch (error) {
    } finally {
      localStorage.clear();
      sessionStorage.clear();
      setUser(null);
      window.location.href = `${process.env.REACT_APP_SSO_URL}/?logout=true`;
    }
  };

  const hasPermission = (resource: string, action: string): boolean => {
    if (!user || !user.erpPermissions) return false;
    const resourcePermissions = user.erpPermissions[resource] || [];
    return resourcePermissions.includes(action);
  };

  const value: AuthContextType = {
    user,
    loading,
    logout,
    hasPermission,
    checkAuthStatus,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
