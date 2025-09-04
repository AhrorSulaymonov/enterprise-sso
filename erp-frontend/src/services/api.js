import axios from "axios";

const API_BASE_URL = process.env.REACT_APP_API_URL || "http://localhost:3001";

// Create axios instance
const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  timeout: 10000,
});

// Response interceptor for auth errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      const currentUrl = window.location.href;
      const loginUrl = `${
        process.env.REACT_APP_SSO_URL
      }?redirect=${encodeURIComponent(currentUrl)}`;
      window.location.href = loginUrl;
    }
    return Promise.reject(error);
  }
);

// Students API
export const studentsApi = {
  getAll: (params = {}) => api.get("/api/student", { params }),
  getById: (id) => api.get(`/api/student/${id}`),
  getMyProfile: () => api.get("/api/student/my-profile"),
  create: (data) => api.post("/api/student", data),
  update: (id, data) => api.patch(`/api/student/${id}`, data),
  delete: (id) => api.delete(`/api/student/${id}`),
};

export default api;
