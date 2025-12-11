# Peminjaman Frontend

Frontend aplikasi peminjaman ruangan berbasis web. Dibangun dengan React 19, Vite, dan React Router.

## Deskripsi

Aplikasi web responsif untuk:

- **Login & Register**: Autentikasi pengguna dengan JWT
- **Dashboard**: Tampilan ringkas status peminjaman dan jadwal
- **Peminjaman Ruangan**: Form untuk mengajukan peminjaman dengan kalender interaktif
- **Riwayat Peminjaman**: Tracking riwayat peminjaman per pengguna
- **Admin Panel**: Manajemen persetujuan peminjaman (untuk admin)
- **Navbar & Navigation**: Navigasi antar halaman dengan role-based access

## Tech Stack

- **Framework**: React 19.1
- **Build Tool**: Vite 7.1
- **Routing**: React Router DOM 7.8
- **HTTP Client**: Axios 1.11
- **Styling**: CSS (+ CSS Modules)
- **Linting**: ESLint 9.33
- **Code Formatter**: Prettier 3.6

## Prerequisites

- Node.js v16 atau lebih tinggi
- npm atau yarn
- Backend server running (lihat peminjaman-backend README)

## Instalasi

1. Install dependencies:

```bash
npm install
```

2. Setup environment. Buat file `.env` di root directory:

```env
VITE_API_BASE_URL=http://localhost:5000
VITE_APP_TITLE=Peminjaman Ruangan
```

3. (Optional) Pastikan backend sudah running di `http://localhost:5000`

## Menjalankan Aplikasi

### Development Mode (dengan Hot Module Replacement)

```bash
npm run dev
```

Aplikasi akan berjalan di `http://localhost:5173`

### Production Build

```bash
npm run build
```

Output akan tersimpan di folder `dist/`

### Preview Production Build

```bash
npm run preview
```

## Struktur Direktori

```
src/
├── components/      # Reusable React components
│   ├── AdminDropdown.jsx
│   ├── AvailabilityGrid.jsx
│   ├── Modal.jsx
│   ├── Navbar.jsx
│   ├── PeminjamanForm.jsx
│   └── Toast.jsx
├── pages/           # Page components (route-based)
│   ├── AdminPage.jsx
│   ├── DashboardPage.jsx
│   ├── LoginPage.jsx
│   ├── PersetujuanPage.jsx
│   └── RiwayatPeminjamanPage.jsx
├── context/         # React Context API
│   └── AuthContext.jsx
├── api/             # API calls
│   └── axios.js
├── assets/          # Static assets
├── App.jsx          # Root component
├── main.jsx         # Entry point
├── App.css          # Global styles
└── index.css        # Base styles

public/              # Static files
```

## Pages

| Route          | Component             | Deskripsi                          |
| -------------- | --------------------- | ---------------------------------- |
| `/login`       | LoginPage             | Halaman login pengguna             |
| `/register`    | LoginPage             | Halaman register pengguna baru     |
| `/dashboard`   | DashboardPage         | Beranda dengan overview peminjaman |
| `/peminjaman`  | PeminjamanForm        | Form pengajuan peminjaman ruangan  |
| `/riwayat`     | RiwayatPeminjamanPage | History peminjaman user            |
| `/persetujuan` | PersetujuanPage       | Admin panel untuk approve/reject   |

## Features

### Authentication Context

- Manajemen login/logout global
- Token management (localStorage)
- Role-based access control

### Availability Grid

- Kalender interaktif
- Menampilkan availability ruangan per waktu
- Filter berdasarkan ruangan dan tanggal

### Peminjaman Form

- Form validation
- Multi-step form untuk input peminjaman
- Real-time availability checking

### Toast Notifications

- Success/error messages
- Auto-dismiss notifications

## Development

### Linting

```bash
npm run lint
```

### Format Code

```bash
npx prettier --write .
```

## Integrasi Backend

Frontend berkomunikasi dengan backend melalui:

- Base URL: `http://localhost:5000`
- Authentication: Bearer Token di header Authorization
- CORS: Dikonfigurasi di backend

Endpoints yang digunakan:

- `/auth/login` - Login
- `/auth/register` - Register
- `/ruangan` - Get available rooms
- `/peminjaman` - CRUD peminjaman
- `/persetujuan` - Admin approval management

## Troubleshooting

### CORS Error

Pastikan backend CORS setting sudah include frontend URL:

```javascript
// Backend
cors({
  origin: ["http://localhost:5173", "http://127.0.0.1:5173"],
  // ...
});
```

### Vite Port Sudah Terpakai

```bash
npm run dev -- --port 3000
```

### Clear Cache & Rebuild

```bash
rm -r node_modules dist
npm install
npm run build
```

## Deployment

### Build untuk Production

```bash
npm run build
```

### Deploy ke Static Hosting

- Gunakan folder `dist/` sebagai static root
- Set backend API URL di `.env` atau config
- Pastikan backend accessible dari client

## Kontributor

Dibuat sebagai bagian dari proyek Magang

## License

MIT
