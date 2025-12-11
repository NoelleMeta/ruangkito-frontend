// src/pages/RiwayatPeminjamanPage.jsx
import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import apiClient from "../api/axios";
import "./RiwayatPeminjamanPage.css";

function RiwayatPeminjamanPage() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchBookings = async () => {
      try {
        // Endpoint ini perlu dibuat di backend
        const response = await apiClient.get("/peminjaman/saya");
        setBookings(response.data);
      } catch (error) {
        console.error("Gagal mengambil riwayat:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchBookings();
  }, []);

  const getStatusStyle = (status) => {
    switch (status) {
      case "DISETUJUI":
        return { color: "green", fontWeight: "bold" };
      case "DITOLAK":
        return { color: "red", fontWeight: "bold" };
      default:
        return { color: "orange", fontWeight: "bold" };
    }
  };

  return (
    <div className="riwayat-container">
      <div className="riwayat-header">
        <h2>Riwayat Peminjaman</h2>
      </div>

      {loading ? (
        <div className="loading-container">
          <p>Memuat data...</p>
        </div>
      ) : (
        <div className="table-container">
          <table className="riwayat-table">
            <thead>
              <tr>
                <th>Ruangan</th>
                <th>Tujuan</th>
                <th>Mata Kuliah</th>
                <th>Waktu</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {bookings.length > 0 ? (
                bookings.map((book) => (
                  <tr key={book.id}>
                    <td>{book.ruangan.nama_ruangan}</td>
                    <td>{book.tujuan}</td>
                    <td>
                      {book.jenisPeminjaman === "JAM_PENGGANTI" && book.matkulPengganti ? (
                        <span className="matkul-pengganti">
                          {book.matkulPengganti} ({book.dosenPengampu})
                        </span>
                      ) : (
                        <span>-</span>
                      )}
                    </td>
                    <td>
                      {book.waktuMulaiLocal
                        ? book.waktuMulaiLocal
                        : new Intl.DateTimeFormat(undefined, { year: "numeric", month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "UTC" }).format(new Date(book.waktuMulai))}
                    </td>
                    <td>
                      <span className={`status-badge status-${book.statusPeminjaman.toLowerCase()}`}>{book.statusPeminjaman}</span>
                    </td>
                  </tr>
                ))
              ) : (
                <tr className="empty-row">
                  <td colSpan="4">Anda belum pernah melakukan peminjaman.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default RiwayatPeminjamanPage;
