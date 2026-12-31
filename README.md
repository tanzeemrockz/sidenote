# HeatRx

Pre-heatwave pharmacist review queue and printable follow-up checklist built for **HackTheCure** (Environmental Development track).

## What It Does
- Displays a 7-day sample weather forecast with three switchable scenarios (**Mild Week**, **Heat Advisory**, and **Extreme Heat**).
- Dynamically updates the synthetic pharmacist review queue based on active heat alert levels.
- Lets pharmacists open supporting official guidance references (CDC, FDA, WHO) inside an accessible source drawer.
- Exports a clean, black-and-white printable **Pre-Heatwave Action Checklist** containing only the cases marked for follow-up.

## Scope & Safety Note
HeatRx uses labeled **sample forecasts** and **synthetic cases** to demonstrate how heatwave alerts can organize pharmacy review tasks. It does not calculate patient-specific risk scores, storage thresholds, or medication-change advice.

## Run Locally
```bash
npm install
npm run dev
```

Build for production:
```bash
npm run build
```

See [DEMO.md](DEMO.md) for the 45-second recorded demo script.
