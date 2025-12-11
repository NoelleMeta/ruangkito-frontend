// src/App.jsx
import React from "react";
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import LoginPage from "./pages/LoginPage";
import DashboardPage from "./pages/DashboardPage";
import PersetujuanPage from "./pages/PersetujuanPage";
import RiwayatPeminjamanPage from "./pages/RiwayatPeminjamanPage";
import AdminPage from "./pages/AdminPage";
import Navbar from "./components/Navbar";
import "./App.css";

// Komponen untuk melindungi route
const PrivateRoute = ({ children }) => {
  const { token } = useAuth();
  return token ? children : <Navigate to="/" />;
};

// Komponen untuk melindungi route admin
const AdminRoute = ({ children }) => {
  const { token, user } = useAuth();
  if (!token) return <Navigate to="/" />;
  // Memeriksa apakah 'ADMIN' ada di dalam array peran pengguna
  if (!user?.role?.includes("ADMIN")) {
    return <Navigate to="/dashboard" />;
  }
  return children;
};

function App() {
  React.useEffect(() => {
    // set an initial app height CSS variable so we can avoid small viewport
    // fluctuations (eg. Windows taskbar show/hide) from changing layout size.
    // Prefer the Visual Viewport API when available because it better reflects
    // the visible area on platforms that show/hide UI chrome.
    const getHeight = () => (window.visualViewport && window.visualViewport.height) || window.innerHeight;

    const setInitial = () => {
      try {
        const h = getHeight();
        document.documentElement.style.setProperty("--app-initial-height", `${h}px`);
        // store baseline on window for use in resize logic
        window.__APP_BASE_HEIGHT = h;
      } catch (e) {
        /* ignore */
      }
    };

    setInitial();

    let timeout = null;
    const handleResizeEvent = () => {
      clearTimeout(timeout);
      timeout = setTimeout(() => {
        try {
          const newH = getHeight();
          const base = window.__APP_BASE_HEIGHT || newH;
          // update baseline only if user resized drastically (e.g., dragged window)
          // small changes (like taskbar toggles) are ignored
          if (Math.abs(newH - base) > 150) {
            document.documentElement.style.setProperty("--app-initial-height", `${newH}px`);
            window.__APP_BASE_HEIGHT = newH;
          }
        } catch (e) {
          /* ignore */
        }
      }, 120);
    };

    // Listen to both the window resize and visualViewport resize (if available)
    window.addEventListener("resize", handleResizeEvent);
    if (window.visualViewport) {
      window.visualViewport.addEventListener("resize", handleResizeEvent);
    }

    return () => {
      window.removeEventListener("resize", handleResizeEvent);
      if (window.visualViewport) {
        window.visualViewport.removeEventListener("resize", handleResizeEvent);
      }
      clearTimeout(timeout);
    };
  }, []);
  return (
    <AuthProvider>
      <Router>
        <div className="app-container">
          <KeyedNavbar />
          <main className="main-content">
            <div className="main-inner">
              <Routes>
                <Route path="/" element={<LoginPage />} />
                <Route
                  path="/dashboard"
                  element={
                    <PrivateRoute>
                      <DashboardPage />
                    </PrivateRoute>
                  }
                />
                <Route
                  path="/persetujuan"
                  element={
                    <PrivateRoute>
                      <PersetujuanPage />
                    </PrivateRoute>
                  }
                />
                <Route
                  path="/riwayat"
                  element={
                    <PrivateRoute>
                      <RiwayatPeminjamanPage />
                    </PrivateRoute>
                  }
                />
                <Route
                  path="/admin"
                  element={
                    <AdminRoute>
                      <AdminPage />
                    </AdminRoute>
                  }
                />
                {/* Tambahkan route lain di sini */}
              </Routes>
            </div>
          </main>
        </div>
      </Router>
    </AuthProvider>
  );
}

export default App;

// KeyedNavbar: ensure Navbar remounts when auth token changes to avoid
// hook-order mismatches that can occur during HMR or rapid login/logout.
function KeyedNavbar() {
  const { token } = useAuth();
  // key will be null or the token string; changing it forces remount
  return <Navbar key={token || "no-token"} />;
}
