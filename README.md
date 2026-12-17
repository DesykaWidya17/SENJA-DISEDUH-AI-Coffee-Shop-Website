# ☕ SENJA DISEDUH — AI-Powered Coffee Shop System
> **“Sejenak nikmati senja sambil nyeduh kopi”**

Website manajemen dan pemesanan coffee shop modern bertema **Holographic Sunset & Anti-Gravity Floating UI**, dibangun menggunakan pendekatan **Prompt Engineering Metode R-C-T-F (Role, Context, Task, Format)** dari modul *From Prompt to AI-Powered Business*.

## ✨ Fitur Utama Sistem
1. **Laman Pembeli (Customer Portal)**
   - **Beranda & Hero Mengambang (Anti-Gravity Animation)** bernuansa warna Hologram Senja.
   - **73 Varian Menu Lengkap** dengan label **★ Best Seller**:
     - **28 Varian Coffee** (Nusantara, Asian, Europe, Francis, Fusion)
     - **10 Varian Juice & Milk**
     - **10 Varian Mocktail**
     - **15 Makanan Berat** (Asian/Indonesia, Europe, Francis)
     - **10 Makanan Ringan** (Asian/Indonesia, Europe, Francis)
   - **Laman Pemesanan & Keranjang Real-Time** yang langsung terhubung ke Kasir, Buku Kas Finance, dan Pengurangan Stok Logistik.
2. **Chatbot WhatsApp API dengan Sistem Looping (Anti-Dead-End)**
   - Terintegrasi dengan **Meta WhatsApp Cloud API (`/api/webhook/whatsapp`)** dan **Google Gemini AI**.
   - **Mekanisme Looping Otomatis**: AI Concierge tidak pernah mengakhiri chat secara pasif; setiap balasan selalu disertai pertanyaan lanjutan relevan hingga seluruh kebutuhan pelanggan tercukupi.
3. **Laman Admin, Kasir POS, Finance & Logistik**
   - **Terminal Kasir (POS)**: Input pesanan cepat, hitung PB1 10%, kelola antrean order Web & WhatsApp.
   - **Finance (Pemasukan & Pengeluaran)**: Pencatatan arus kas otomatis maupun manual.
   - **Stok & Logistik**: Pemantauan stok bahan baku real-time dengan peringatan restock otomatis.
4. **Ruang Diskusi Multi-Agent AI Team & Laporan Manager**
   - Kolaborasi **Finance Agent, Logistics Agent, Sales Agent, Social Media & WA Lead Agent**, dan **AI Manager Orchestrator**.
   - Menghasilkan **Laporan Harian, Mingguan, dan Bulanan** yang siap disetor ke Manager.
5. **Executive Dashboard Manager & Staff Inti**
   - Visualisasi KPI omzet, pengeluaran, laba bersih, valuasi stok, grafik tren penjualan, dan funnel prospek pelanggan dari Sosmed & WA.

---

## 🚀 Cara Menjalankan di VS Code
1. **Ekstrak file ZIP** ini dan buka foldernya di **VS Code** (`File > Open Folder`).
2. Buka Terminal di VS Code (`Ctrl + ~`), lalu install dependencies:
   ```bash
   npm install
   ```
3. Salin file `.env.example` menjadi `.env`:
   ```bash
   cp .env.example .env
   ```
   *(Isi `GEMINI_API_KEY` dan token Meta WhatsApp Cloud API jika ingin menghubungkan nomor WA produksi).*
4. Jalankan aplikasi (Frontend + Backend API sekaligus):
   ```bash
   npm start
   ```
5. Buka browser ke `http://localhost:5173`.

---
## 🤖 Chatbot Architecture (RAG)
Chatbot pada project ini menggunakan pendekatan **Retrieval-Augmented Generation (RAG)**, sehingga jawaban yang dihasilkan bersumber langsung dari basis pengetahuan (dokumen/database) yang telah disediakan, bukan melalui integrasi Meta Developer.

### Alur Kerja Singkat:
1. **Indexing:** Dokumen/data sumber dipecah (*chunking*), diubah menjadi *embedding* (vektor), dan disimpan ke dalam *vector database*.
2. **Retrieval:** Saat pengguna mengirim pertanyaan, sistem mencari potongan informasi paling relevan dari *vector database*.
3. **Generation:** Konteks yang ditemukan digabungkan dengan pertanyaan pengguna lalu dikirim ke LLM untuk menghasilkan jawaban yang akurat dan sesuai konteks.


## 🐙 Cara Push ke GitHub
```bash
git init
git add .
git commit -m "Initial commit: SENJA DISEDUH AI Coffee Shop Website"
git branch -M main
git remote add origin https://github.com/USERNAME_KAMU/senja-diseduh-web.git
git push -u origin main
```
