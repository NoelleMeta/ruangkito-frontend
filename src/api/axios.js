// src/api/axios.js
import axios from "axios";

const apiClient = axios.create({
  baseURL: "http://localhost:5000/api", // URL dasar backend Anda
  // Pastikan tidak ada duplikasi '/api/' dalam permintaan
});

// Interceptor untuk menambahkan token ke setiap request
apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
      console.log("Request with token:", config.url);
    } else {
      console.log("Request without token:", config.url);
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Interceptor untuk menangani response error
apiClient.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    if (error.response && error.response.status === 401) {
      console.log("401 Unauthorized error detected", error.config.url);
      // Jika token expired atau invalid, hapus token dan redirect ke login
      if (window.location.pathname !== "/") {
        console.log("Redirecting to login page due to 401 error");
        localStorage.removeItem("token");
        window.location.href = "/";
      }
    }
    return Promise.reject(error);
  }
);

export default apiClient;
