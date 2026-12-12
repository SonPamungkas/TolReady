# 🚗 TolReady — Smart Toll Planner & Auto Top-Up Assistant

**DevFest 2026 Surabaya Build**  
🌐 **Live Demo (Google Cloud Run):** https://tolready-650589762853.asia-southeast2.run.app/

## 📌 Masalah yang Diselesaikan
Pengendara tol di Indonesia sering tidak mengetahui total tarif tol secara pasti untuk perjalanan jarak jauh dan lupa mengisi saldo e-toll. Hal ini memicu antrean panjang di gerbang tol. Karena kartu e-toll di Indonesia bersifat *card-based*, saldo hasil top-up juga harus di-*update* (tap NFC) sebelum masuk tol.

## ✨ Fitur Utama
- **Manajemen Kartu E-Toll & Safety Buffer:** Simpan jenis kartu (Mandiri e-Money, BCA Flazz, BRI Brizzi, BNI TapCash), estimasi saldo, dan saldo pengaman.
- **Kalkulator Rute & Tarif Tol:** Mendukung rute populer Surabaya & Trans Jawa (Golongan I–V) lengkap dengan tampilan peta interaktif.
- **Auto Top-Up (Pending Balance) & Konfirmasi NFC:** Otomatis menghitung kekurangan saldo (`Tarif Tol + Saldo Pengaman`), memicu pengisian ke *Pending Balance*, dan menyediakan konfirmasi *Tap NFC* sebelum berangkat.
- **Integrasi Google Maps Navigation:** Satu klik untuk membuka rute langsung di aplikasi Google Maps.
- **Penyimpanan Cloud Firestore:** Menyimpan pengaturan kartu dan riwayat transaksi secara persisten di Google Cloud.

## 🛠️ Tech Stack
- **Backend:** Node.js, Express.js
- **Frontend:** HTML5, Tailwind CSS, Vanilla JavaScript
- **Peta & Navigasi:** Google Maps Platform (JS API + Deep Link) dengan Smart Fallback Leaflet + OSRM
- **Database:** Google Cloud Firestore
- **Infrastruktur:** Docker, Google Cloud Run (`asia-southeast2`)

## 🚀 Cara Menjalankan Secara Lokal
```bash
npm install
npm start


Aplikasi akan berjalan di http://localhost:8080.

☁️ Cara Deploy ke Google Cloud Run

gcloud run deploy tolready \
  --source . \
  --region asia-southeast2 \
  --allow-unauthenticated


