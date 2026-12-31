# SideNote

A private, browser-based psychiatric medication side-effect journal built for **HackTheCure** (Healthcare Access & Equity track). Inspired by the problem tackled by *Sidekick* (3rd place, 2025 Pfizer Digital Hackathon).

## What It Does
- **Log Check-In:** Record a date, optional medication label, symptom (quick chips or custom text), intensity (`Mild`, `Moderate`, `Strong`), and optional note in seconds.
- **Chronological Timeline:** Review all entries in order, toggle oldest/newest first, and filter by any symptom to immediately highlight its **first logged date**.
- **Appointment Summary:** View symptom counts and first logged dates side-by-side, then print a clean 1-page care-team summary sheet.
- **Local-first privacy:** All entries stay inside your browser (`localStorage`). No login or server upload required.

## Scope Note
SideNote records personal observations only. It does not determine what caused a symptom, diagnose any condition, or provide medication advice. Always consult a qualified clinician before making treatment changes.

## Run Locally
```bash
npm install
npm run dev
```

Build for production:
```bash
npm run build
```

See [DEMO.md](DEMO.md) for the 30-second recorded demo script.
