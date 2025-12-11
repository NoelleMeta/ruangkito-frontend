// src/pages/PersetujuanPage.jsx
import React, { useState, useEffect } from "react";
import apiClient from "../api/axios";
import { Link } from "react-router-dom";
import "./PersetujuanPage.css";
import Toast from "../components/Toast";

function PersetujuanPage() {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  // Toast state
  const [toast, setToast] = useState({ visible: false, message: "", type: "success" });

  const fetchRequests = async () => {
    try {
      const response = await apiClient.get("/persetujuan/pending");
      setRequests(response.data);
    } catch (err) {
      setError("Gagal memuat data persetujuan.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRequests();
  }, []);

  const handleAction = async (persetujuanId, status) => {
    if (!window.confirm(`Apakah Anda yakin ingin ${status === "DISETUJUI" ? "menyetujui" : "menolak"} permintaan ini?`)) {
      return;
    }

    // Optimistically update local requests list so UI immediately reflects
    setRequests((prev) => prev.map((r) => (r.id === persetujuanId ? { ...r, status } : r)));

    try {
      await apiClient.put(`/persetujuan/${persetujuanId}`, { status });
      setToast({ visible: true, message: `Permintaan berhasil ${status === "DISETUJUI" ? "disetujui" : "ditolak"}.`, type: "success" });
      // auto-hide toast
      setTimeout(() => setToast((t) => ({ ...t, visible: false })), 3000);
    } catch (err) {
      alert("Gagal memproses permintaan.");
      // revert optimistic update
      setRequests((prev) => prev.map((r) => (r.id === persetujuanId ? { ...r, status: r.status || "PENDING" } : r)));
      console.error(err);
    }
  };

  // Helper: format ISO datetime using UTC so the displayed hour matches the value
  // stored in the database (prevents client-local timezone shifting)
  function formatDateTimeUTC(iso) {
    if (!iso) return "";
    try {
      const d = new Date(iso);
      return new Intl.DateTimeFormat(undefined, {
        year: "numeric",
        month: "numeric",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        timeZone: "UTC",
      }).format(d);
    } catch (e) {
      return new Date(iso).toString();
    }
  }

  if (loading)
    return (
      <div className="persetujuan-container">
        <div className="loading-container">Memuat data...</div>
      </div>
    );

  if (error)
    return (
      <div className="persetujuan-container">
        <div className="error-message">{error}</div>
      </div>
    );

  return (
    <div className="persetujuan-container">
      <Toast visible={toast.visible} message={toast.message} type={toast.type} />
      <div className="persetujuan-header">
        <h2>Permintaan Persetujuan</h2>
      </div>

      {requests.length === 0 ? (
        <div className="empty-state">
          <p>Tidak ada permintaan persetujuan yang tertunda.</p>
        </div>
      ) : (
        <div className="table-container">
          <table className="persetujuan-table">
            <thead>
              <tr>
                <th>Peminjam</th>
                <th>Ruangan</th>
                <th>Tujuan</th>
                <th>Mata Kuliah</th>
                <th>Waktu</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {requests.map((req) => (
                <tr key={req.id}>
                  <td>{req.peminjaman.peminjam.nama_lengkap}</td>
                  <td>{req.peminjaman.ruangan.nama_ruangan}</td>
                  <td>{req.peminjaman.tujuan}</td>
                  <td>
                    {req.peminjaman.jenisPeminjaman === "JAM_PENGGANTI" && req.peminjaman.matkulPengganti ? (
                      <span className="matkul-pengganti">
                        {req.peminjaman.matkulPengganti} ({req.peminjaman.dosenPengampu})
                      </span>
                    ) : (
                      <span>-</span>
                    )}
                  </td>
                  <td>
                    <div className="waktu-container">
                      <div>{req.peminjaman.waktuMulaiLocal ? req.peminjaman.waktuMulaiLocal : formatDateTimeUTC(req.peminjaman.waktuMulai)}</div>
                      <div>hingga</div>
                      <div>{req.peminjaman.waktuSelesaiLocal ? req.peminjaman.waktuSelesaiLocal : formatDateTimeUTC(req.peminjaman.waktuSelesai)}</div>
                    </div>
                  </td>
                  <td>
                    <div className="action-buttons">
                      {req.status === "DISETUJUI" ? (
                        <span className="status-label status-disetujui">Disetujui</span>
                      ) : req.status === "DITOLAK" ? (
                        <span className="status-label status-ditolak">Ditolak</span>
                      ) : (
                        <>
                          <button className="approve-button" onClick={() => handleAction(req.id, "DISETUJUI")}>
                            Setujui
                          </button>
                          <button className="reject-button" onClick={() => handleAction(req.id, "DITOLAK")}>
                            Tolak
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default PersetujuanPage;
