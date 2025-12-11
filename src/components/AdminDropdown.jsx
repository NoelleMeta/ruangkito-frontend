import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import "./Navbar.css";

export default function AdminDropdown({ activePath, collapsed }) {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const go = (tab) => {
    if (tab === "overview") navigate("/admin");
    else navigate(`/admin?tab=${tab}`);
    setOpen(false);
  };

  return (
    <div className="admin-dropdown">
      <div role="button" tabIndex={0} className={open ? "admin-toggle open" : "admin-toggle"} onClick={() => setOpen(!open)} onKeyDown={() => setOpen(!open)}>
        {collapsed ? "ADM" : "Admin"}
      </div>
      {open && (
        <div className="admin-menu">
          <button className="nav-link" onClick={() => go("users")}>
            Users
          </button>
          <button className="nav-link" onClick={() => go("ruangan")}>
            Ruangan
          </button>
          <button className="nav-link" onClick={() => go("jadwal")}>
            Jadwal
          </button>
        </div>
      )}
    </div>
  );
}
