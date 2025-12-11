// src/pages/AdminPage.jsx
import React, { useEffect, useMemo, useState } from "react";
import { useLocation } from "react-router-dom";
import { useNavigate } from "react-router-dom";
import apiClient from "../api/axios";
import { useAuth } from "../context/AuthContext";
import "./AdminPage.css";

// (Header tab buttons removed — sidebar already provides admin navigation)

const AdminPage = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [activeTab, setActiveTab] = useState("users");

  // Users state
  const [users, setUsers] = useState([]);
  // Form input untuk role sekarang adalah string, akan di-parse sebelum submit
  const [formUser, setFormUser] = useState({ nomor_induk: "", nama_lengkap: "", password: "", role: "MAHASISWA", jurusanId: "" });

  // Ruangan state
  const [ruangan, setRuangan] = useState([]);
  const [formRuangan, setFormRuangan] = useState({ kode_ruangan: "", nama_ruangan: "", jenis_ruangan: "Kelas" });
  // Jadwal state
  const [jadwalSipil, setJadwalSipil] = useState([]);
  const [jadwalTK, setJadwalTK] = useState([]);
  const [jadwalIF, setJadwalIF] = useState([]);
  const [allJadwal, setAllJadwal] = useState([]);
  const [jurusanList, setJurusanList] = useState([]);
  const [selectedJurusan, setSelectedJurusan] = useState("");
  const [formJadwal, setFormJadwal] = useState({ kode_matkul: "", hari: "", nama_matkul: "", dosen_pengampu: "", sks: 0, mulai: "", selesai: "", ruanganId: "", jurusanId: "" });
  const [bulkJson, setBulkJson] = useState("");
  const [uploadReplace, setUploadReplace] = useState(false);
  const [editJadwal, setEditJadwal] = useState(null);
  const [editUser, setEditUser] = useState(null);
  const [editRuangan, setEditRuangan] = useState(null);

  useEffect(() => {
    fetchUsers();
    fetchRuangan();
    fetchJurusan();
    // check query param tab
    const params = new URLSearchParams(location.search);
    const tab = params.get("tab");
    if (tab === "users" || tab === "ruangan" || tab === "jadwal") setActiveTab(tab);
    // load jadwal when admin opens the page
    fetchGroupedJadwal();
  }, []);

  const fetchGroupedJadwal = async () => {
    try {
      // fetch all jadwal and group client-side so we can filter by selected jurusan
      const res = await apiClient.get("/admin/jadwal");
      const all = res.data || [];
      const filtered = selectedJurusan ? all.filter((j) => j.jurusanId === Number(selectedJurusan)) : all;
      setAllJadwal(all);
      setJadwalSipil(filtered.filter((j) => j.jurusanId === 1));
      setJadwalTK(filtered.filter((j) => j.jurusanId === 2));
      setJadwalIF(filtered.filter((j) => j.jurusanId === 3));
    } catch (err) {
      console.error("Gagal mengambil jadwal", err);
    }
  };

  const fetchJurusan = async () => {
    try {
      const res = await apiClient.get("/admin/jurusan");
      setJurusanList(res.data || []);
    } catch (err) {
      console.error("Gagal mengambil jurusan", err);
    }
  };

  // react to query param changes so sidebar dropdown navigation works without full reload
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const tab = params.get("tab");
    if (tab === "users" || tab === "ruangan" || tab === "jadwal") {
      setActiveTab(tab);
      if (tab === "jadwal") {
        // refresh jadwal when switching to jadwal tab via query
        fetchGroupedJadwal();
      }
    }
  }, [location.search]);

  // re-fetch jadwal when jurusan selection changes
  useEffect(() => {
    if (activeTab === "jadwal") fetchGroupedJadwal();
  }, [selectedJurusan]);

  const fetchUsers = async () => {
    const res = await apiClient.get("/admin/users");
    setUsers(res.data);
  };

  const fetchRuangan = async () => {
    const res = await apiClient.get("/admin/ruangan");
    setRuangan(res.data);
  };

  const getRuanganName = (id) => {
    const r = ruangan.find((x) => x.id === id);
    return r ? r.nama_ruangan : (id ?? "-");
  };

  const getJurusanName = (id) => {
    const j = jurusanList.find((x) => x.id === id);
    return j ? j.nama_jurusan : (id ?? "-");
  };

  const handleSubmitUser = async (e) => {
    e.preventDefault();
    // Mengubah string role menjadi array
    const roles = formUser.role.split(",").map((r) => r.trim().toUpperCase());
    const payload = {
      ...formUser,
      role: roles,
      jurusanId: formUser.jurusanId ? Number(formUser.jurusanId) : null,
    };
    await apiClient.post("/admin/users", payload);
    setFormUser({ nomor_induk: "", nama_lengkap: "", password: "", role: "MAHASISWA", jurusanId: "" });
    fetchUsers();
  };

  const handleDeleteUser = async (id) => {
    await apiClient.delete(`/admin/users/${id}`);
    fetchUsers();
  };

  const handleSubmitRuangan = async (e) => {
    e.preventDefault();
    await apiClient.post("/admin/ruangan", formRuangan);
    setFormRuangan({ kode_ruangan: "", nama_ruangan: "", jenis_ruangan: "Kelas" });
    fetchRuangan();
  };

  const handleDeleteRuangan = async (id) => {
    await apiClient.delete(`/admin/ruangan/${id}`);
    fetchRuangan();
  };

  const isAdmin = useMemo(() => user && user.role?.includes("ADMIN"), [user]);
  if (!isAdmin)
    return (
      <div className="container">
        <div className="card">
          <h3>Akses khusus ADMIN</h3>
        </div>
      </div>
    );

  return (
    <div className="container">
      <div className="header">
        <div>
          <div>
            <h2>🛠️ Admin Panel</h2>
            <p style={{ margin: "5px 0", color: "#666", fontSize: "14px" }}>
              Selamat datang, <strong>{user?.nama_lengkap}</strong> ({user?.role?.join(", ")})
            </p>
          </div>
        </div>
        {/* tabs removed — use sidebar navigation instead */}
      </div>

      {activeTab === "users" && (
        <div className="grid">
          <section className="card">
            <h3>Tambah User</h3>
            <form className="form" onSubmit={handleSubmitUser}>
              <div className="row">
                <input placeholder="Nomor Induk" value={formUser.nomor_induk} onChange={(e) => setFormUser({ ...formUser, nomor_induk: e.target.value })} required />
                <input placeholder="Nama Lengkap" value={formUser.nama_lengkap} onChange={(e) => setFormUser({ ...formUser, nama_lengkap: e.target.value })} required />
              </div>
              <div className="row">
                <input placeholder="Password" type="password" value={formUser.password} onChange={(e) => setFormUser({ ...formUser, password: e.target.value })} required />
                <input placeholder="Role (e.g. DOSEN,KAPRODI)" value={formUser.role} onChange={(e) => setFormUser({ ...formUser, role: e.target.value })} required />
              </div>
              <div className="row">
                <select value={formUser.jurusanId} onChange={(e) => setFormUser({ ...formUser, jurusanId: e.target.value })}>
                  <option value="">-- Pilih Jurusan (opsional) --</option>
                  {jurusanList.map((j) => (
                    <option key={j.id} value={j.id}>
                      {j.nama_jurusan}
                    </option>
                  ))}
                </select>
                <button type="submit" className="primary">
                  Tambah
                </button>
              </div>
            </form>
          </section>

          <section className="card">
            <h3>Daftar Users</h3>
            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>Nomor Induk</th>
                    <th>Nama Lengkap</th>
                    <th>Role</th>
                    <th>Jurusan ID</th>
                    <th>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => (
                    <tr key={u.id}>
                      <td>{u.nomor_induk}</td>
                      <td>{u.nama_lengkap}</td>
                      <td>{Array.isArray(u.role) ? u.role.join(", ") : u.role}</td>
                      <td>{u.jurusanId ? getJurusanName(u.jurusanId) : "-"}</td>
                      <td>
                        <div style={{ display: "flex", gap: 8 }}>
                          <button className="primary" onClick={() => setEditUser({ ...u, role: Array.isArray(u.role) ? u.role.join(",") : u.role })}>
                            Edit
                          </button>
                          <button className="danger" onClick={() => handleDeleteUser(u.id)}>
                            Hapus
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {activeTab === "jadwal" && (
        <div className="jadwal-layout">
          <section className="card div1">
            <h3>Update Mata Kuliah / Import</h3>
            <p style={{ marginBottom: 8, color: "#444" }}>Gunakan form di bawah untuk menambahkan satu jadwal, atau paste array JSON untuk bulk upsert.</p>
            <div style={{ marginBottom: 8 }}>
              <label style={{ marginRight: 8 }}>Pilih Jurusan untuk dikelola:</label>
              <select
                value={selectedJurusan}
                onChange={(e) => {
                  setSelectedJurusan(e.target.value);
                  setFormJadwal({ ...formJadwal, jurusanId: e.target.value });
                }}
              >
                <option value="">-- Semua Jurusan --</option>
                {jurusanList.map((j) => (
                  <option key={j.id} value={j.id}>
                    {j.nama_jurusan}
                  </option>
                ))}
              </select>
            </div>
            <form
              className="form"
              onSubmit={async (e) => {
                e.preventDefault();
                try {
                  const payload = { ...formJadwal, sks: Number(formJadwal.sks), ruanganId: formJadwal.ruanganId ? Number(formJadwal.ruanganId) : null, jurusanId: formJadwal.jurusanId ? Number(formJadwal.jurusanId) : null };
                  await apiClient.post("/admin/jadwal", payload);
                  setFormJadwal({ kode_matkul: "", hari: "", nama_matkul: "", dosen_pengampu: "", sks: 0, mulai: "", selesai: "", ruanganId: "", jurusanId: "" });
                  fetchGroupedJadwal();
                } catch (err) {
                  console.error(err);
                }
              }}
            >
              <div className="row">
                <input placeholder="Kode Matkul" value={formJadwal.kode_matkul} onChange={(e) => setFormJadwal({ ...formJadwal, kode_matkul: e.target.value })} />
                <input placeholder="Nama Matkul" value={formJadwal.nama_matkul} onChange={(e) => setFormJadwal({ ...formJadwal, nama_matkul: e.target.value })} />
              </div>
              <div className="row">
                <input placeholder="Dosen Pengampu" value={formJadwal.dosen_pengampu} onChange={(e) => setFormJadwal({ ...formJadwal, dosen_pengampu: e.target.value })} />
                <input placeholder="SKS" type="number" value={formJadwal.sks} onChange={(e) => setFormJadwal({ ...formJadwal, sks: e.target.value })} />
              </div>
              <div className="row">
                <input placeholder="Mulai (08:00)" value={formJadwal.mulai} onChange={(e) => setFormJadwal({ ...formJadwal, mulai: e.target.value })} />
                <input placeholder="Selesai (10:00)" value={formJadwal.selesai} onChange={(e) => setFormJadwal({ ...formJadwal, selesai: e.target.value })} />
              </div>
              <div className="row">
                <select value={formJadwal.ruanganId} onChange={(e) => setFormJadwal({ ...formJadwal, ruanganId: e.target.value })}>
                  <option value="">-- Pilih Ruangan --</option>
                  {ruangan.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.nama_ruangan} ({r.kode_ruangan})
                    </option>
                  ))}
                </select>
                <select value={formJadwal.jurusanId} onChange={(e) => setFormJadwal({ ...formJadwal, jurusanId: e.target.value })}>
                  <option value="">-- Pilih Jurusan --</option>
                  {jurusanList.map((j) => (
                    <option key={j.id} value={j.id}>
                      {j.nama_jurusan}
                    </option>
                  ))}
                </select>
              </div>
              <div className="row">
                <button className="primary" type="submit">
                  Tambah Mata Kuliah
                </button>
                <button
                  type="button"
                  className="primary"
                  onClick={() => {
                    setFormJadwal({ kode_matkul: "", hari: "", nama_matkul: "", dosen_pengampu: "", sks: 0, mulai: "", selesai: "", ruanganId: "", jurusanId: "" });
                  }}
                >
                  Reset
                </button>
              </div>
            </form>

            <hr />
            <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
              <button className="primary" onClick={() => fetchGroupedJadwal()}>
                Refresh
              </button>
            </div>
            <hr />
            <h4>Import via CSV</h4>
            <p style={{ color: "#666", marginBottom: 8 }}>Pilih file CSV berformat sama dengan template lalu upload.</p>
            <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <input type="file" id="csvfile" accept=".csv" />
              <label style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <input type="checkbox" checked={uploadReplace} onChange={(e) => setUploadReplace(e.target.checked)} /> Replace jurusan
              </label>
              <button
                className="primary"
                onClick={async () => {
                  const input = document.getElementById("csvfile");
                  if (!input || !input.files || input.files.length === 0) return alert("Pilih file CSV terlebih dahulu");
                  const file = input.files[0];
                  const form = new FormData();
                  form.append("file", file);
                  form.append("replace", uploadReplace ? "true" : "false");
                  try {
                    await apiClient.post("/admin/jadwal/upload", form, { headers: { "Content-Type": "multipart/form-data" } });
                    input.value = null;
                    setUploadReplace(false);
                    fetchGroupedJadwal();
                    alert("Upload selesai");
                  } catch (err) {
                    console.error(err);
                    alert("Upload gagal");
                  }
                }}
              >
                Upload CSV
              </button>
            </div>
          </section>

          <div className="bottom-list">
            <section className="card" style={{ width: "100%" }}>
              <h4>Daftar mata kuliah jurusan {selectedJurusan ? (jurusanList.find((j) => j.id === Number(selectedJurusan)) || {}).nama_jurusan : "(Semua Jurusan)"}</h4>
              <div className="table-wrapper">
                <table>
                  <thead>
                    <tr>
                      <th>Kode</th>
                      <th>Nama Matkul</th>
                      <th>Dosen</th>
                      <th>SKS</th>
                      <th>Hari</th>
                      <th>Jam</th>
                      <th>Ruangan</th>
                      <th>Jurusan</th>
                      <th style={{ width: 140 }}>Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(selectedJurusan ? allJadwal.filter((j) => j.jurusanId === Number(selectedJurusan)) : allJadwal).map((j) => (
                      <tr key={j.id}>
                        <td>{j.kode_matkul || "-"}</td>
                        <td>{j.nama_matkul}</td>
                        <td>{j.dosen_pengampu || "-"}</td>
                        <td>{j.sks ?? "-"}</td>
                        <td>{j.hari || "-"}</td>
                        <td>
                          {j.mulai || "-"} - {j.selesai || "-"}
                        </td>
                        <td>{getRuanganName(j.ruanganId)}</td>
                        <td>{getJurusanName(j.jurusanId)}</td>
                        <td style={{ textAlign: "right" }}>
                          <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
                            <button className="primary" onClick={() => setEditJadwal(j)}>
                              Edit
                            </button>
                            <button
                              className="danger"
                              onClick={async () => {
                                if (!confirm("Hapus mata kuliah ini?")) return;
                                try {
                                  await apiClient.delete(`/admin/jadwal/${j.id}`);
                                  fetchGroupedJadwal();
                                } catch (err) {
                                  console.error(err);
                                  alert("Hapus gagal");
                                }
                              }}
                            >
                              Hapus
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        </div>
      )}

      {/* Konten untuk tab Ruangan (tidak berubah) */}
      {activeTab === "ruangan" && (
        <div className="grid">
          <section className="card">
            <h3>Tambah Ruangan</h3>
            <form className="form" onSubmit={handleSubmitRuangan}>
              <div className="row">
                <input placeholder="Kode Ruangan" value={formRuangan.kode_ruangan} onChange={(e) => setFormRuangan({ ...formRuangan, kode_ruangan: e.target.value })} />
                <input placeholder="Nama Ruangan" value={formRuangan.nama_ruangan} onChange={(e) => setFormRuangan({ ...formRuangan, nama_ruangan: e.target.value })} />
              </div>
              <div className="row">
                <select value={formRuangan.jenis_ruangan} onChange={(e) => setFormRuangan({ ...formRuangan, jenis_ruangan: e.target.value })}>
                  <option>Kelas</option>
                  <option>Lab</option>
                </select>
                <button type="submit" className="primary">
                  Tambah
                </button>
              </div>
            </form>
          </section>

          <section className="card">
            <h3>Daftar Ruangan</h3>
            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>Kode</th>
                    <th>Nama</th>
                    <th>Jenis</th>
                    <th>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {ruangan.map((r) => (
                    <tr key={r.id}>
                      <td>{r.kode_ruangan}</td>
                      <td>{r.nama_ruangan}</td>
                      <td>{r.jenis_ruangan}</td>
                      <td>
                        <div style={{ display: "flex", gap: 8 }}>
                          <button className="primary" onClick={() => setEditRuangan(r)}>
                            Edit
                          </button>
                          <button className="danger" onClick={() => handleDeleteRuangan(r.id)}>
                            Hapus
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* Edit modal for full jadwal editing */}
      {editJadwal && (
        <div className="modal-overlay">
          <div className="modal">
            <h3>Edit Mata Kuliah</h3>
            <form
              className="form"
              onSubmit={async (e) => {
                e.preventDefault();
                try {
                  const payload = {
                    kode_matkul: editJadwal.kode_matkul,
                    hari: editJadwal.hari,
                    nama_matkul: editJadwal.nama_matkul,
                    dosen_pengampu: editJadwal.dosen_pengampu,
                    sks: Number(editJadwal.sks) || 0,
                    mulai: editJadwal.mulai,
                    selesai: editJadwal.selesai,
                    ruanganId: editJadwal.ruanganId ? Number(editJadwal.ruanganId) : null,
                    jurusanId: editJadwal.jurusanId ? Number(editJadwal.jurusanId) : null,
                  };
                  await apiClient.put(`/admin/jadwal/${editJadwal.id}`, payload);
                  setEditJadwal(null);
                  fetchGroupedJadwal();
                } catch (err) {
                  console.error(err);
                  alert("Update gagal");
                }
              }}
            >
              <div className="row">
                <input placeholder="Kode Matkul" value={editJadwal.kode_matkul || ""} onChange={(e) => setEditJadwal({ ...editJadwal, kode_matkul: e.target.value })} />
                <input placeholder="Nama Matkul" value={editJadwal.nama_matkul || ""} onChange={(e) => setEditJadwal({ ...editJadwal, nama_matkul: e.target.value })} />
              </div>
              <div className="row">
                <input placeholder="Dosen Pengampu" value={editJadwal.dosen_pengampu || ""} onChange={(e) => setEditJadwal({ ...editJadwal, dosen_pengampu: e.target.value })} />
                <input placeholder="SKS" type="number" value={editJadwal.sks || 0} onChange={(e) => setEditJadwal({ ...editJadwal, sks: e.target.value })} />
              </div>
              <div className="row">
                <input placeholder="Mulai (08:00)" value={editJadwal.mulai || ""} onChange={(e) => setEditJadwal({ ...editJadwal, mulai: e.target.value })} />
                <input placeholder="Selesai (10:00)" value={editJadwal.selesai || ""} onChange={(e) => setEditJadwal({ ...editJadwal, selesai: e.target.value })} />
              </div>
              <div className="row">
                <select value={editJadwal.ruanganId ?? ""} onChange={(e) => setEditJadwal({ ...editJadwal, ruanganId: e.target.value })}>
                  <option value="">-- Pilih Ruangan --</option>
                  {ruangan.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.nama_ruangan} ({r.kode_ruangan})
                    </option>
                  ))}
                </select>
                <select value={editJadwal.jurusanId ?? ""} onChange={(e) => setEditJadwal({ ...editJadwal, jurusanId: e.target.value })}>
                  <option value="">-- Pilih Jurusan --</option>
                  {jurusanList.map((j) => (
                    <option key={j.id} value={j.id}>
                      {j.nama_jurusan}
                    </option>
                  ))}
                </select>
              </div>
              <div className="row">
                <button type="submit" className="primary">
                  Simpan
                </button>
                <button type="button" className="danger" onClick={() => setEditJadwal(null)}>
                  Batal
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit modal for User */}
      {editUser && (
        <div className="modal-overlay">
          <div className="modal">
            <h3>Edit User</h3>
            <form
              className="form"
              onSubmit={async (e) => {
                e.preventDefault();
                try {
                  const roles = editUser.role ? editUser.role.split(",").map((r) => r.trim().toUpperCase()) : [];
                  const payload = {
                    nomor_induk: editUser.nomor_induk,
                    nama_lengkap: editUser.nama_lengkap,
                    role: roles,
                    jurusanId: editUser.jurusanId ? Number(editUser.jurusanId) : null,
                  };
                  // include password only if provided
                  if (editUser.password) payload.password = editUser.password;
                  await apiClient.put(`/admin/users/${editUser.id}`, payload);
                  setEditUser(null);
                  fetchUsers();
                } catch (err) {
                  console.error(err);
                  alert("Update user gagal");
                }
              }}
            >
              <div className="row">
                <input placeholder="Nomor Induk" value={editUser.nomor_induk || ""} onChange={(e) => setEditUser({ ...editUser, nomor_induk: e.target.value })} />
                <input placeholder="Nama Lengkap" value={editUser.nama_lengkap || ""} onChange={(e) => setEditUser({ ...editUser, nama_lengkap: e.target.value })} />
              </div>
              <div className="row">
                <input placeholder="Password (biarkan kosong jika tidak ingin mengganti)" type="password" value={editUser.password || ""} onChange={(e) => setEditUser({ ...editUser, password: e.target.value })} />
                <input placeholder="Role (e.g. DOSEN,KAPRODI)" value={editUser.role || ""} onChange={(e) => setEditUser({ ...editUser, role: e.target.value })} />
              </div>
              <div className="row">
                <select value={editUser.jurusanId ?? ""} onChange={(e) => setEditUser({ ...editUser, jurusanId: e.target.value })}>
                  <option value="">-- Pilih Jurusan (opsional) --</option>
                  {jurusanList.map((j) => (
                    <option key={j.id} value={j.id}>
                      {j.nama_jurusan}
                    </option>
                  ))}
                </select>
                <div>
                  <button type="submit" className="primary">
                    Simpan
                  </button>
                  <button type="button" className="danger" onClick={() => setEditUser(null)} style={{ marginLeft: 8 }}>
                    Batal
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit modal for Ruangan */}
      {editRuangan && (
        <div className="modal-overlay">
          <div className="modal">
            <h3>Edit Ruangan</h3>
            <form
              className="form"
              onSubmit={async (e) => {
                e.preventDefault();
                try {
                  const payload = {
                    kode_ruangan: editRuangan.kode_ruangan,
                    nama_ruangan: editRuangan.nama_ruangan,
                    jenis_ruangan: editRuangan.jenis_ruangan,
                  };
                  await apiClient.put(`/admin/ruangan/${editRuangan.id}`, payload);
                  setEditRuangan(null);
                  fetchRuangan();
                } catch (err) {
                  console.error(err);
                  alert("Update ruangan gagal");
                }
              }}
            >
              <div className="row">
                <input placeholder="Kode Ruangan" value={editRuangan.kode_ruangan || ""} onChange={(e) => setEditRuangan({ ...editRuangan, kode_ruangan: e.target.value })} />
                <input placeholder="Nama Ruangan" value={editRuangan.nama_ruangan || ""} onChange={(e) => setEditRuangan({ ...editRuangan, nama_ruangan: e.target.value })} />
              </div>
              <div className="row">
                <select value={editRuangan.jenis_ruangan || "Kelas"} onChange={(e) => setEditRuangan({ ...editRuangan, jenis_ruangan: e.target.value })}>
                  <option>Kelas</option>
                  <option>Lab</option>
                </select>
                <div>
                  <button type="submit" className="primary">
                    Simpan
                  </button>
                  <button type="button" className="danger" onClick={() => setEditRuangan(null)} style={{ marginLeft: 8 }}>
                    Batal
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminPage;
