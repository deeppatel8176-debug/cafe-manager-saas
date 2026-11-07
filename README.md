# Pie Cafe Manager — POS & Restaurant Management System

A comprehensive **Indian Cafe POS & Management System** built with **Next.js 15**, **Supabase**, and **Tailwind CSS** — inspired by Petpooja.

## ✨ Features

- 🛒 **POS Terminal** (F2 shortcut) — Fast order entry with variants, addons, discounts
- 👨‍🍳 **Kitchen Display System (KDS)** — Real-time KOT tracking
- 🧾 **GST Invoicing** — Thermal 80mm receipt printing + PDF generation
- 📱 **WhatsApp Bill Sharing** — Cloud PDF auto-upload to Supabase Storage
- 🍽️ **Table Management** — Live occupancy, section-wise seating
- 📦 **Inventory & BOM** — Stock tracking with low-stock alerts
- 📊 **Reports & GST** — Sales analytics, tax summaries
- 💰 **Daily Expenses** — Log and track operational costs
- ⚙️ **Settings** — Cafe profile, GST rates, invoice prefix, printer config

## 🚀 Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 15 (App Router) |
| Database | Supabase (PostgreSQL) |
| Styling | Tailwind CSS v4 |
| State | Zustand |
| PDF | jsPDF + html2canvas |
| Icons | Lucide React |

## 🛠️ Setup

1. **Clone the repository**
   ```bash
   git clone https://github.com/deeppatel8176-debug/pie-cafe-manager.git
   cd pie-cafe-manager
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure environment variables**
   ```bash
   cp .env.example .env.local
   # Edit .env.local with your Supabase credentials
   ```

4. **Run the development server**
   ```bash
   npm run dev
   ```

5. **Open** [http://localhost:3000](http://localhost:3000)

## 🔑 Environment Variables

Create a `.env.local` file with:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
```

## 📄 License

Private — All rights reserved.
