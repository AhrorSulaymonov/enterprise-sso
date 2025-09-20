import axios from "../config/axios";
import {
  LoginCredentials,
  AuthResponse,
  ValidationResponse,
  User,
} from "../types";

class AuthService {
  async login(credentials: LoginCredentials): Promise<AuthResponse> {
    const response = await axios.post<AuthResponse>(
      "/api/auth/login",
      credentials
    );
    return response.data;
  }

  async validate(): Promise<ValidationResponse> {
    const response = await axios.get<ValidationResponse>("/api/auth/validate");
    return response.data;
  }

  async logout(): Promise<void> {
    await axios.post("/api/auth/logout");
  }

  saveUser(user: User): void {
    localStorage.setItem("sso_user", JSON.stringify(user));
  }

  getUser(): User | null {
    const userStr = localStorage.getItem("sso_user");
    if (userStr) {
      try {
        return JSON.parse(userStr);
      } catch {
        return null;
      }
    }
    return null;
  }

  clearUser(): void {
    localStorage.removeItem("sso_user");
  }

  clearAllData(): void {
    localStorage.clear();
    sessionStorage.clear();

    // Clear cookies
    document.cookie.split(";").forEach((c) => {
      document.cookie = c
        .replace(/^ +/, "")
        .replace(
          /=.*/,
          `=;expires=${new Date().toUTCString()};path=/;domain=localhost`
        );
    });
  }
}

export default new AuthService();
