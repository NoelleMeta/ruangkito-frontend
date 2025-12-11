// src/pages/DashboardPage.jsx

import React, { useState } from "react";
import { useAuth } from "../context/AuthContext";
import apiClient from "../api/axios";
import { useNavigate } from "react-router-dom";
import "./DashboardPage.css";
import PeminjamanForm from "../components/PeminjamanForm";
import AvailabilityGrid from "../components/AvailabilityGrid";

// Removed inline styles in favor of CSS classes

// --- Komponen Modal ---
const Modal = ({ isOpen, onClose, title, children }) => {
  if (!isOpen) return null;
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>{title}</h2>
          <button onClick={onClose} className="modal-close">
            &times;
          </button>
        </div>
        <div className="modal-body">{children}</div>
      </div>
    </div>
  );
};

// Using imported PeminjamanForm component

// --- Komponen Dashboard Utama ---
function DashboardPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  // compute today's date string YYYY-MM-DD
  const todayString = new Date().toISOString().slice(0, 10);

  // States
  const [searchParams, setSearchParams] = useState({ date: todayString, jam_mulai: "08:00", jam_selesai: "09:00" });
  const [availabilityData, setAvailabilityData] = useState(null);
  const [loadingAvailability, setLoadingAvailability] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedRoom, setSelectedRoom] = useState(null);

  const isAdmin = user?.role?.includes("ADMIN");
  // --- Handlers ---
  const fetchAvailabilityForDate = async (date) => {
    // prevent fetching for past dates
    if (!date) return;
    if (date < todayString) {
      alert("Silakan pilih tanggal hari ini atau tanggal di masa depan.");
      return;
    }

    setLoadingAvailability(true);
    setAvailabilityData(null);
    try {
      const res = await apiClient.get("/ruangan/availability", { params: { date } });
      setAvailabilityData(res.data);
    } catch (err) {
      setAvailabilityData(null);
    } finally {
      setLoadingAvailability(false);
    }
  };

  // On mount, show today's availability immediately
  React.useEffect(() => {
    fetchAvailabilityForDate(searchParams.date);
  }, []); // run only once on mount

  const handleOpenModal = (room) => {
    setSelectedRoom(room);
    setIsModalOpen(true);
  };

  const getDayNameFromDate = (isoDate) => {
    const dayNames = ["minggu", "senin", "selasa", "rabu", "kamis", "jumat", "sabtu"];
    const d = new Date(isoDate + "T00:00:00");
    return dayNames[d.getDay()];
  };

  const handleSlotClick = (room, hour) => {
    // set searchParams: date and jam
    const [hh, mm] = hour.split(":").map(Number);
    const endH = String(hh + 1).padStart(2, "0") + ":" + String(mm).padStart(2, "0");
    setSearchParams({ ...searchParams, date: availabilityData?.date || searchParams.date, jam_mulai: hour, jam_selesai: endH });
    // prefill room selection and open modal
    handleOpenModal(room);
  };

  const handleBookingSuccess = () => {
    setIsModalOpen(false);
    setSelectedRoom(null);
    // Refresh data riwayat dan reset pencarian
    // If necessary, parent components or pages can refresh their data.
  };

  // After a booking is created (likely PENDING), refresh the availability
  // for the currently selected date so the calendar shows the updated status.
  const handleAfterBooking = () => {
    handleBookingSuccess();
    fetchAvailabilityForDate(searchParams.date);
  };

  return (
    <div className="dashboard-container">
      {/* --- HEADER --- */}
      <header className="dashboard-header">
        <div>
          <h1>Dashboard Peminjaman Ruangan</h1>
          <p>
            Selamat Datang, <strong>{user?.nama_lengkap}</strong> ({user?.role?.join(", ")})
          </p>
        </div>
      </header>

      <div className="dashboard-layout">
        <main className="dashboard-main">
          <div className="dashboard-card">
            <h3>📅 Kalender Ketersediaan Harian</h3>
            <div className="availability-controls">
              <input
                type="date"
                value={searchParams.date}
                min={todayString}
                onChange={(e) => {
                  const v = e.target.value;
                  if (v < todayString) {
                    // protect against manual input of past dates
                    alert("Tidak boleh memilih tanggal sebelum hari ini");
                    return;
                  }
                  setSearchParams({ ...searchParams, date: v });
                }}
              />
              <button className="btn btn-primary" onClick={() => fetchAvailabilityForDate(searchParams.date)} disabled={loadingAvailability}>
                {loadingAvailability ? "Memuat..." : "Tampilkan Kalender"}
              </button>
            </div>

            {availabilityData ? <AvailabilityGrid data={availabilityData} onSlotClick={handleSlotClick} /> : <p className="muted">Gunakan tombol "Tampilkan Kalender" untuk melihat ketersediaan ruangan pada tanggal terpilih.</p>}
          </div>
        </main>
      </div>

      {/* --- MODAL UNTUK FORM --- */}
      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Form Peminjaman Ruangan">
        {selectedRoom && <PeminjamanForm room={selectedRoom} searchParams={searchParams} onSuccess={handleAfterBooking} onCancel={() => setIsModalOpen(false)} />}
      </Modal>
    </div>
  );
}

export default DashboardPage;
