// src/components/PeminjamanForm.jsx
import React, { useState, useEffect, useRef } from "react";
import apiClient from "../api/axios";
import { useAuth } from "../context/AuthContext";
import "./PeminjamanForm.css";

function PeminjamanForm({ room, searchParams, onSuccess, onCancel }) {
  const { user } = useAuth();
  const [formData, setFormData] = useState({
    jenisPeminjaman: "LAINNYA",
    tujuan: "",
    matkulPengganti: "",
    dosenPengampu: "",
  });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [selectedEnd, setSelectedEnd] = useState(searchParams.jam_selesai || "");
  const [endOptions, setEndOptions] = useState([]);

  // State untuk mata kuliah
  const [mataKuliahOptions, setMataKuliahOptions] = useState([]);
  const [loading, setLoading] = useState(false);

  // Fungsi untuk mendapatkan jurusanId dari user yang login
  const getUserJurusanId = () => {
    if (!user || !user.jurusanId) return null;
    return user.jurusanId;
  };

  // Fungsi untuk mengambil semua data mata kuliah berdasarkan jurusan
  const fetchMataKuliah = async () => {
    if (!user) {
      console.log("User tidak tersedia");
      return;
    }

    const jurusanId = getUserJurusanId();
    if (!jurusanId) {
      console.log("Tidak dapat mendapatkan jurusanId dari user", user);
      return;
    }

    console.log("Fetching mata kuliah untuk jurusanId:", jurusanId);
    setLoading(true);
    try {
      // Pastikan token ada di localStorage
      const token = localStorage.getItem("token");
      if (!token) {
        console.error("Token tidak tersedia");
        setError("Sesi login Anda telah berakhir. Silakan login kembali.");
        return;
      }

      // Log token untuk debugging
      console.log("Token being used:", token ? token.substring(0, 20) + "..." : "No token");

      // Tambahkan header Authorization secara eksplisit untuk mengatasi masalah 403 Forbidden
      console.log("Requesting URL:", apiClient.defaults.baseURL + "/jadwal-kuliah/mata-kuliah");

      // Perbaikan: Menggunakan URL yang benar dan memastikan token dikirim dengan benar
      console.log("Requesting with token:", token);

      const response = await apiClient({
        method: "get",
        url: "/jadwal-kuliah/mata-kuliah",
        params: {
          jurusanId: jurusanId,
        },
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });

      if (response.data && response.data.data) {
        console.log("Mata kuliah berhasil diambil:", response.data.data.length);
        setMataKuliahOptions(response.data.data);
      } else {
        console.log("Tidak ada data mata kuliah yang diterima");
        setMataKuliahOptions([]);
      }
    } catch (error) {
      console.error("Error fetching mata kuliah:", error);
      if (error.response && error.response.status === 401) {
        setError("Sesi login Anda telah berakhir. Silakan login kembali.");
      } else {
        setError("Gagal mengambil data mata kuliah. Silakan coba lagi.");
      }
      setMataKuliahOptions([]);
    } finally {
      setLoading(false);
    }
  };

  // Tidak perlu lagi menangani klik di luar daftar saran karena kita menggunakan dropdown

  // Memuat semua mata kuliah saat komponen dimuat
  useEffect(() => {
    if (formData.jenisPeminjaman === "JAM_PENGGANTI") {
      console.log("Jenis peminjaman adalah JAM_PENGGANTI, fetching mata kuliah...");
      fetchMataKuliah();
    }
  }, [formData.jenisPeminjaman, user]); // Tambahkan user sebagai dependency

  // Helper: determine if a slot value represents an available slot
  const isSlotAvailable = (slotValue) => {
    if (typeof slotValue === "boolean") return slotValue === true;
    if (!slotValue) return true; // undefined -> assume available
    const s = String(slotValue).toUpperCase();
    if (s === "DITOLAK" || s === "REJECTED") return true; // treated as free
    // PENDING or DISETUJUI are not available
    return false;
  };

  // Compute selectable end times based on room.slots and searchParams.jam_mulai
  useEffect(() => {
    const { jam_mulai } = searchParams || {};
    if (!room || !room.slots || !jam_mulai) {
      setEndOptions([]);
      return;
    }

    const parseHour = (h) => parseInt(h.split(":")[0], 10);
    const pad = (n) => String(n).padStart(2, "0") + ":00";

    const startH = parseHour(jam_mulai);
    const options = [];

    // For each candidate end hour hh (e.g., 15 means end at 15:00),
    // ensure all hour slots from startH .. hh-1 are available. That way
    // choosing end=19:00 is allowed when the last occupied slot starts at 19:00
    // (i.e., room is free until 18:59).
    for (let hh = startH + 1; hh <= 21; hh++) {
      // check that every hour slot from startH up to hh-1 is available
      let allFree = true;
      for (let h = startH; h <= hh - 1; h++) {
        const checkHour = pad(h);
        const slotVal = room.slots ? room.slots[checkHour] : undefined;
        if (!isSlotAvailable(slotVal)) {
          allFree = false;
          break;
        }
      }
      if (allFree) {
        options.push(pad(hh));
      } else {
        // stop at first hour where the continuous block is broken
        break;
      }
    }

    setEndOptions(options);
    // if current selectedEnd is not in options, pick the first option
    if (!options.includes(selectedEnd)) {
      setSelectedEnd(options[0] || "");
    }
  }, [room, searchParams.jam_mulai]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));

    // Jika memilih mata kuliah, isi otomatis dosen pengampu
    if (name === "matkulPengganti") {
      const selectedMatkul = mataKuliahOptions.find((mk) => mk.nama_matkul === value);
      if (selectedMatkul) {
        setFormData((prev) => ({
          ...prev,
          dosenPengampu: selectedMatkul.dosen_pengampu,
        }));
      }
    }
  };

  // Fungsi untuk memilih saran mata kuliah
  // Tidak perlu lagi handleSelectSuggestion karena kita menggunakan dropdown

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);

    // Validasi tambahan untuk jam pengganti
    if (formData.jenisPeminjaman === "JAM_PENGGANTI" && (!formData.matkulPengganti || !formData.dosenPengampu)) {
      setError("Mata kuliah pengganti dan dosen pengampu wajib diisi untuk jam pengganti");
      setSubmitting(false);
      return;
    }

    // Validasi tujuan hanya jika bukan JAM_PENGGANTI
    if (formData.jenisPeminjaman !== "JAM_PENGGANTI" && !formData.tujuan) {
      setError("Tujuan peminjaman wajib diisi");
      setSubmitting(false);
      return;
    }

    // Gunakan tanggal yang dipilih di kalender (searchParams.date). Jika tidak
    // tersedia, fallback ke hari ini.
    const bookingDate = searchParams.date || new Date().toISOString().split("T")[0];
    const waktuMulai = `${bookingDate}T${searchParams.jam_mulai}:00.000Z`;
    const akhir = selectedEnd || searchParams.jam_selesai;
    const waktuSelesai = `${bookingDate}T${akhir}:00.000Z`;

    const payload = {
      ruanganId: room.id,
      tujuan: formData.jenisPeminjaman === "JAM_PENGGANTI" ? "Jam Pengganti Mata Kuliah" : formData.tujuan,
      jenisPeminjaman: formData.jenisPeminjaman,
      waktuMulai,
      waktuSelesai,
      matkulPengganti: formData.jenisPeminjaman === "JAM_PENGGANTI" ? formData.matkulPengganti : null,
      dosenPengampu: formData.jenisPeminjaman === "JAM_PENGGANTI" ? formData.dosenPengampu : null,
    };

    try {
      // Perbaikan URL endpoint peminjaman
      await apiClient.post("/peminjaman", payload); // Perbaikan di sini
      alert("Permintaan peminjaman berhasil dibuat!");
      onSuccess(); // Panggil fungsi onSuccess untuk menutup modal dan refresh
    } catch (err) {
      setError(err.response?.data?.message || "Gagal membuat permintaan.");
      console.error(err);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form className="peminjaman-form" onSubmit={handleSubmit}>
      <div className="form-header">
        <div className="form-info">
          <div className="info-item">
            <span className="info-label">Ruangan:</span>
            <span className="info-value">{room.nama_ruangan}</span>
          </div>
          <div className="info-item">
            <span className="info-label">Waktu:</span>
            <span className="info-value">
              {searchParams.hari}, {searchParams.jam_mulai} - {selectedEnd || searchParams.jam_selesai}
            </span>
          </div>
        </div>
      </div>

      <div className="form-body">
        <div className="form-group">
          <label htmlFor="jenisPeminjaman">Jenis Peminjaman:</label>
          <select id="jenisPeminjaman" name="jenisPeminjaman" value={formData.jenisPeminjaman} onChange={handleChange} className="form-select">
            <option value="LAINNYA">Lainnya (Organisasi, dll)</option>
            <option value="JAM_PENGGANTI">Jam Pengganti</option>
          </select>
        </div>

        {formData.jenisPeminjaman === "JAM_PENGGANTI" && (
          <div className="conditional-fields">
            <div className="form-group">
              <label htmlFor="matkulPengganti">Mata Kuliah Pengganti:</label>
              <select id="matkulPengganti" name="matkulPengganti" value={formData.matkulPengganti} onChange={handleChange} className="form-select" required disabled={loading}>
                <option value="">-- Pilih Mata Kuliah --</option>
                {loading ? (
                  <option disabled>Memuat data...</option>
                ) : mataKuliahOptions.length > 0 ? (
                  mataKuliahOptions.map((matkul) => (
                    <option key={matkul.id} value={matkul.nama_matkul}>
                      {matkul.nama_matkul} ({matkul.kode_matkul})
                    </option>
                  ))
                ) : (
                  <option disabled>Tidak ada mata kuliah tersedia</option>
                )}
              </select>
              {error && <div className="error-message dropdown-error">{error}</div>}
            </div>
            <div className="form-group">
              <label htmlFor="dosenPengampu">Dosen Pengampu:</label>
              <input type="text" id="dosenPengampu" name="dosenPengampu" value={formData.dosenPengampu} onChange={handleChange} className="form-input" placeholder="Otomatis terisi sesuai mata kuliah" required readOnly />
            </div>
          </div>
        )}

        <div className="form-group">
          <label htmlFor="tujuan">Tujuan Peminjaman: {formData.jenisPeminjaman === "JAM_PENGGANTI" && "(Otomatis Terisi)"}</label>
          <textarea
            id="tujuan"
            name="tujuan"
            value={formData.jenisPeminjaman === "JAM_PENGGANTI" ? "Jam Pengganti Mata Kuliah" : formData.tujuan}
            onChange={handleChange}
            className="form-textarea"
            required={formData.jenisPeminjaman !== "JAM_PENGGANTI"}
            disabled={formData.jenisPeminjaman === "JAM_PENGGANTI"}
            rows="3"
          />
        </div>

        {/* Pemilihan jam selesai yang terbatas berdasarkan ketersediaan */}
        <div className="form-group">
          <label htmlFor="jamSelesai">Pilih Jam Selesai:</label>
          {endOptions.length > 0 ? (
            <select id="jamSelesai" name="jamSelesai" value={selectedEnd} onChange={(e) => setSelectedEnd(e.target.value)} className="form-select">
              {endOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          ) : (
            <div className="muted">Tidak ada slot akhir yang tersedia setelah jam mulai.</div>
          )}
        </div>

        {error && <div className="error-message">{error}</div>}
      </div>

      <div className="form-actions">
        <button type="button" className="btn-cancel" onClick={onCancel}>
          Batal
        </button>
        <button type="submit" className="btn-submit" disabled={submitting}>
          {submitting ? "Mengirim..." : "Kirim Permintaan"}
        </button>
      </div>
    </form>
  );
}

export default PeminjamanForm;
