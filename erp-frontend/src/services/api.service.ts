import axios, { AxiosInstance } from "axios";
import { Student, PaginationResponse, CreateStudentDto } from "../types";

const api: AxiosInstance = axios.create({
  baseURL: process.env.REACT_APP_API_URL || "http://localhost:3001",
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
  getAll: (params: { page?: number; limit?: number; search?: string } = {}) =>
    api.get<PaginationResponse<Student>>("/api/student", { params }),

  getById: (id: string) => api.get<Student>(`/api/student/${id}`),

  getMyProfile: () => api.get<Student>("/api/student/my-profile"),

  create: (data: CreateStudentDto) => api.post<Student>("/api/student", data),

  update: (id: string, data: Partial<CreateStudentDto>) =>
    api.patch<Student>(`/api/student/${id}`, data),

  delete: (id: string) => api.delete(`/api/student/${id}`),
};

export default api;
