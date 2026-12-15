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

## Konfigurasi API & Navigasi

Frontend membutuhkan alamat backend untuk menjalankan komunikasi dengan layanan API.

Buat file `.env` (lihat `.env.example`) untuk pengembangan lokal:

```env
VITE_API_BASE_URL=http://localhost:8001
VITE_LANDING_PAGE_URL=
```

> Isi `VITE_LANDING_PAGE_URL` dengan URL Landing Page jika ingin menampilkan tombol **← Landing Page** di header.

## Panduan Singkat Penggunaan Aplikasi

1. Masuk menggunakan akun admin pada halaman login (atau lakukan **Inisialisasi Akun** jika baru pertama kali digunakan).
2. Pada halaman **Segmentasi Pelanggan**, unggah file database transaksi **Microsoft Access (`.mdb`)** dari Bengkel2.0 lalu klik **Mulai Segmentasi** *(atau gunakan tombol **Muat Cadangan (CSV/JSON)** jika ingin melihat hasil olahan sebelumnya secara offline)*.
3. Tinjau ringkasan segmen, metrik **RFM** (*Recency*, *Frequency*, *Monetary*), karakteristik tiap segmen, serta **Rekomendasi Promosi**.
4. Klik salah satu kartu segmen untuk memfilter pelanggan sasaran, salin **Template Pesan WhatsApp**, dan unduh daftar pelanggan (`.csv`) untuk promosi manual melalui WhatsApp.

## Dokumentasi Penggunaan Model AI

Model segmentasi pelanggan (RFM + Clustering) dan Chatbot AI dikelola pada layanan backend/ML terpisah. Dokumentasi perbandingan kinerja 2 model AI, sumber data, dataset, API, dan library yang digunakan dilampirkan pada repository backend/ML terkait.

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
