export interface User {
  id: string;
  username: string;
  email: string;
  fullName?: string;
  roles?: UserRole[];
  permissions?: SystemPermissions;
  systems?: AccessibleSystem[];
}

export interface UserRole {
  system: string;
  name: string;
  permissions: Record<string, string[]>;
}

export interface SystemPermissions {
  [systemCode: string]: Record<string, string[]>;
}

export interface AccessibleSystem {
  code: string;
  name: string;
  url: string;
  icon: string;
  description: string;
}

export interface LoginCredentials {
  username: string;
  password: string;
}

export interface AuthResponse {
  success: boolean;
  user?: User;
  sessionId?: string;
  redirectUrl?: string;
  message?: string;
}

export interface ValidationResponse {
  valid: boolean;
  user?: User;
}
