// src/components/Navbar.jsx
import React, { useState, useEffect } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import "./Navbar.css";
import AdminDropdown from "./AdminDropdown";
import apiClient from "../api/axios";
import Toast from "./Toast";

function Navbar() {
  const { user, logout } = useAuth();
  const [collapsed, setCollapsed] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  // Keep the Navbar mounted even on the login page to avoid hook-order
  // remount issues during HMR and rapid login/logout. We'll hide it visually
  // instead of returning early.
  const showNavbar = location.pathname !== "/";

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  // keep a body class in sync so other layout parts can react to collapsed state
  useEffect(() => {
    try {
      if (collapsed) document.body.classList.add("sidebar-collapsed");
      else document.body.classList.remove("sidebar-collapsed");
    } catch (e) {
      // ignore if running in non-browser environment
    }
    return () => {
      try {
        document.body.classList.remove("sidebar-collapsed");
      } catch (e) {}
    };
  }, [collapsed]);

  const isAdmin = user?.role?.includes("ADMIN");
  const approverRoles = ["KAPRODI", "DOSEN", "KETUA_KELAS"];
  const isApprover = user?.role?.some((r) => approverRoles.includes(r));

  // Pending approvals badge + toast
  const [pendingCount, setPendingCount] = useState(0);
  const [toast, setToast] = useState({ visible: false, message: "", type: "success" });

  useEffect(() => {
    let mounted = true;
    let lastCount = pendingCount;

    const fetchPending = async () => {
      try {
        const res = await apiClient.get("/persetujuan/pending");
        // res.data may be array or object; expect array
        const items = Array.isArray(res.data) ? res.data : [];
        // count items with status PENDING (fallback: if status missing, assume PENDING)
        const count = items.filter((it) => !it.status || it.status === "PENDING").length;
        if (!mounted) return;
        setPendingCount(count);
        if (lastCount !== undefined && count > lastCount) {
          const diff = count - lastCount;
          setToast({ visible: true, message: `${diff} permintaan persetujuan baru`, type: "success" });
          setTimeout(() => setToast((t) => ({ ...t, visible: false })), 3000);
        }
        lastCount = count;
      } catch (err) {
        // ignore silently
      }
    };

    // only poll if the user is an approver or admin
    if (isApprover || isAdmin) {
      fetchPending();
      const id = setInterval(fetchPending, 15000); // poll every 15s
      return () => {
        mounted = false;
        clearInterval(id);
      };
    }
  }, [isApprover, isAdmin]);

  return (
    <>
      {/* external toggle so sidebar can fully hide */}
      <div style={{ display: showNavbar ? undefined : "none" }} className={"sidebar-toggle-outside " + (collapsed ? "collapsed" : "open")}>
        <button className="sidebar-toggle" aria-label={collapsed ? "Buka sidebar" : "Tutup sidebar"} onClick={() => setCollapsed((s) => !s)} title={collapsed ? "Buka sidebar" : "Tutup sidebar"}>
          {collapsed ? ">" : "<"}
        </button>
      </div>

      <aside style={{ display: showNavbar ? undefined : "none" }} className={collapsed ? "sidebar collapsed" : "sidebar"}>
        <div className="sidebar-top">
          <div className="brand">
            <Link to="/dashboard">Peminjaman Ruangan</Link>
          </div>

          <nav className="sidebar-nav">
            <Link to="/dashboard" className={location.pathname === "/dashboard" ? "active" : ""}>
              Dashboard
            </Link>

            {isApprover && (
              <Link to="/persetujuan" className={location.pathname === "/persetujuan" ? "active" : ""}>
                Persetujuan
                {pendingCount > 0 && <span className="badge">{pendingCount}</span>}
              </Link>
            )}

            <Link to="/riwayat" className={location.pathname === "/riwayat" ? "active" : ""}>
              Riwayat
            </Link>

            {isAdmin && <AdminDropdown activePath={location.pathname} collapsed={collapsed} />}
          </nav>
        </div>

        <div className="sidebar-bottom">
          <div className="user-info">
            <div className="user-name">{user?.nama_lengkap}</div>
            <div className="user-role">{user?.role?.join(", ")}</div>
          </div>
          <button onClick={handleLogout} className="logout-button">
            Logout
          </button>
        </div>
      </aside>
      <Toast visible={toast.visible} message={toast.message} type={toast.type} />
    </>
  );
}

export default Navbar;

// ...existing code...
