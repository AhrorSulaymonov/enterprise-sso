import axios from "axios";

// Create axios instance
const axiosInstance = axios.create({
  baseURL: process.env.REACT_APP_AUTH_API || "http://localhost:4000",
  timeout: 10000,
});

// MUHIM: Har bir so'rovda cookie'larni yuborish
axiosInstance.defaults.withCredentials = true;

// Request interceptor
axiosInstance.interceptors.request.use(
  (config) => {
    // Force withCredentials for all requests
    config.withCredentials = true;
    console.log("Request:", config.method.toUpperCase(), config.url);
    return config;
  },
  (error) => {
    console.error("Request error:", error);
    return Promise.reject(error);
  }
);

// Response interceptor
axiosInstance.interceptors.response.use(
  (response) => {
    console.log("Response:", response.status, response.config.url);
    return response;
  },
  (error) => {
    console.error("Response error:", error.response?.status, error.config?.url);
    return Promise.reject(error);
  }
);

export default axiosInstance;
