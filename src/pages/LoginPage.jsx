// src/pages/LoginPage.jsx
import React, { useState } from "react";
import { useAuth } from "../context/AuthContext";
import { useNavigate } from "react-router-dom";
import "./LoginPage.css"; // Akan dibuat setelah ini

function LoginPage() {
  const [nomorInduk, setNomorInduk] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    const success = await login(nomorInduk, password);
    if (success) {
      navigate("/dashboard"); // Arahkan ke dashboard setelah login berhasil
    } else {
      setError("Nomor Induk atau Password salah.");
    }
  };

  return (
    <div className="login-container">
      <div className="login-card">
        <div className="login-header">
          <h2>Peminjaman Ruangan</h2>
          <p>Silahkan login untuk melanjutkan</p>
        </div>
        <form onSubmit={handleSubmit} className="login-form">
          <div className="form-group">
            <label htmlFor="nomorInduk">Nomor Induk</label>
            <input id="nomorInduk" type="text" value={nomorInduk} onChange={(e) => setNomorInduk(e.target.value)} placeholder="Masukkan nomor induk" required />
          </div>
          <div className="form-group">
            <label htmlFor="password">Password</label>
            <input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Masukkan password" required />
          </div>
          <button type="submit" className="login-button">
            Masuk
          </button>
          {error && <p className="error-message">{error}</p>}
        </form>
      </div>
    </div>
  );
}

export default LoginPage;
