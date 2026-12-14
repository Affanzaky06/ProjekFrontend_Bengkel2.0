# Bengkel2.0 – Frontend

Frontend aplikasi **Bengkel2.0** dibangun menggunakan React.js dan Vite. Aplikasi ini berfungsi sebagai antarmuka pengguna untuk mengakses sistem pengelolaan data pelanggan dan hasil segmentasi pelanggan bengkel.

Frontend berkomunikasi dengan backend melalui REST API yang dibangun menggunakan FastAPI.

## Teknologi yang Digunakan

- **React.js** – Membangun antarmuka dan komponen aplikasi.
- **Vite** – Menjalankan development server dan melakukan proses build aplikasi.
- **JavaScript** – Bahasa pemrograman utama frontend.
- **CSS** – Mengatur tampilan dan tata letak aplikasi.
- **ESLint** – Membantu menjaga konsistensi dan kualitas kode.
- **FastAPI** – Backend yang menyediakan layanan API untuk frontend.

## Fitur Aplikasi

- Autentikasi pengguna melalui halaman login.
- Inisialisasi akun untuk mengakses aplikasi.
- Mengakses layanan backend melalui REST API.
- Menampilkan hasil segmentasi pelanggan.
- Menampilkan karakteristik dari setiap segmen pelanggan.
- Menyediakan informasi dan rekomendasi promosi berdasarkan hasil segmentasi.

## Struktur Proyek

```text
Frontend/
├── public/             # Aset statis
├── src/
│   ├── components/     # Komponen antarmuka React
│   ├── services/       # Layanan komunikasi dengan API
│   ├── App.jsx         # Komponen utama aplikasi
│   └── main.jsx        # Entry point aplikasi
├── .env.example        # Contoh konfigurasi environment
├── index.html          # HTML utama
├── package.json        # Dependensi dan scripts proyek
├── vite.config.js      # Konfigurasi Vite
└── README.md           # Dokumentasi proyek
```

## Persyaratan

Pastikan perangkat telah memiliki:

- Node.js
- npm
- Git

## Instalasi dan Menjalankan Proyek

Clone repository:

```bash
git clone https://github.com/FiernazIngga/ProjekFrontend_Bengkel2.0.git
```

Masuk ke direktori proyek:

```bash
cd ProjekFrontend_Bengkel2.0
```

Instal dependensi:

```bash
npm install
```

Jalankan development server:

```bash
npm run dev
```

## Konfigurasi API

Frontend membutuhkan alamat backend untuk menjalankan komunikasi dengan layanan API.

Buat file `.env` untuk pengembangan lokal:

```env
VITE_API_BASE_URL=http://localhost:8001
```

Untuk deployment, konfigurasi `.env.production` menggunakan:

```env
VITE_API_BASE_URL=/bengkel2
```

Konfigurasi produksi tersebut menggunakan Nginx sebagai reverse proxy untuk meneruskan permintaan API ke backend FastAPI.

## Build untuk Produksi

Jalankan perintah:

```bash
npm run build
```

Vite akan menghasilkan folder `dist/` yang berisi file hasil build dan siap disajikan oleh web server.

Untuk melihat hasil build secara lokal:

```bash
npm run preview
```

## Deployment

Frontend di-deploy secara terpisah dari backend.

Alur deployment:

1. Source code dikembangkan dan dikelola melalui GitHub.
2. Vite melakukan build pada perangkat pengembang.
3. Folder `dist/` dipindahkan ke VPS.
4. Nginx menyajikan file frontend kepada pengguna.
5. Frontend berkomunikasi dengan backend FastAPI melalui REST API.

**Lokasi deployment frontend:**

```text
/var/www/sites/bengkel2/
```

**Alamat aplikasi:**

```text
http://95.135.92.218/bengkel2-app/
```

---

**Bengkel2.0 – Frontend Application**
