# ParkMate — Smart Parking Management System (v2)

ParkMate is a React + TypeScript + Tailwind CSS + Vite + Capacitor mobile-first web and Android application for managing college campus parking.

## Key Features
- **Role-Based Registration & Login**:
  - **Student & Faculty**: Must register and sign in using ONLY configured official college email domains (`@college.edu`, `@psgitech.ac.in`, `@edu.in`).
  - **Visitor**: Must register and sign in using a personal email address (e.g., `@gmail.com`, `@yahoo.com`, `@outlook.com`); college email domains are rejected for Visitor accounts.
  - Salted SHA-256 password hashing (never stored in plaintext) and password show/hide toggle.
- **Role-Based Booking Rules**:
  - **Student & Faculty**: Free campus parking with **no arrival time, no exit/departure time, and no hours**.
  - **Visitor**: Arrival time, departure time, auto-calculated hours, ₹5/hour fee, and a **Simulated Payment** screen (demo only; no real money or payment credentials).
- **Vehicle Number Tracking per Slot**:
  - Every Student, Faculty, and Visitor enters their **Vehicle Number** (e.g., `TN 38 AB 1234`) when booking.
  - The Vehicle Number is saved directly on the booked slot, displayed right on the slot card and zone booking list, embedded in the QR code, and printed on the downloadable offline ticket.
- **Offline QR Parking Ticket**: Scannable QR code with the **Slot Number clearly displayed below the QR code** along with the Vehicle Number, high-res PNG download, and local persistence.

## Environment Configuration
Copy `.env.example` to `.env` to customize college domains or the visitor rate:
```env
VITE_COLLEGE_EMAIL_DOMAINS=college.edu,psgitech.ac.in,edu.in
VITE_VISITOR_HOURLY_RATE=5
VITE_APP_NAME=ParkMate
```

## Run Locally or in GitHub Codespaces
```bash
npm install
npm run dev
```

## Build for Production (Web / Vercel)
```bash
npm run build
```

## Build Android App (Capacitor)
```bash
npm install
npm run build
npx cap add android
npx cap sync android
npx cap open android
```
