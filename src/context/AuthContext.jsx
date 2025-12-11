// src/context/AuthContext.jsx
import React, { createContext, useState, useContext, useEffect } from "react";
import apiClient from "../api/axios";

const AuthContext = createContext(null);

// Fungsi helper untuk memastikan role selalu array
const normalizeUser = (userData) => {
  if (userData && userData.role && !Array.isArray(userData.role)) {
    // Jika role bukan array (misalnya string), ubah menjadi array dengan satu elemen
    return { ...userData, role: [userData.role] };
  }
  return userData;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem("token"));

  useEffect(() => {
    if (token) {
      try {
        const decodedToken = JSON.parse(atob(token.split(".")[1]));

        // Gunakan normalizer untuk memastikan role adalah array
        const normalizedUser = normalizeUser({
          id: decodedToken.id,
          nama_lengkap: decodedToken.nama_lengkap,
          nomor_induk: decodedToken.nomor_induk,
          role: decodedToken.role,
          angkatan: decodedToken.angkatan,
          jurusanId: decodedToken.jurusanId,
        });
        setUser(normalizedUser);

        // Set token di header untuk semua request
        apiClient.defaults.headers.common["Authorization"] = `Bearer ${token}`;
        console.log("Token set in headers:", token);
      } catch (error) {
        console.error("Invalid token", error);
        logout();
      }
    } else {
      // Hapus header Authorization jika tidak ada token
      delete apiClient.defaults.headers.common["Authorization"];
      console.log("Token removed from headers");
    }
  }, [token]);

  const login = async (nomor_induk, password) => {
    try {
      const response = await apiClient.post("/auth/login", { nomor_induk, password });
      const { token, user: apiUser } = response.data;

      localStorage.setItem("token", token);
      setToken(token);

      // Gunakan normalizer sebelum menyimpan user ke state
      const normalizedUser = normalizeUser(apiUser);
      setUser(normalizedUser);

      apiClient.defaults.headers.common["Authorization"] = `Bearer ${token}`;
      return true;
    } catch (error) {
      console.error("Login failed:", error);
      return false;
    }
  };

  const logout = () => {
    localStorage.removeItem("token");
    setUser(null);
    setToken(null);
    delete apiClient.defaults.headers.common["Authorization"];
  };

  return <AuthContext.Provider value={{ user, token, login, logout }}>{children}</AuthContext.Provider>;
};

export const useAuth = () => useContext(AuthContext);
