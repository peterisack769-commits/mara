# Mara

**Mara** is a free, open-source, cross-platform multi-market paper trading terminal built for **Web**, **Desktop (Windows, macOS, Linux)**, **Mobile (Android & iOS)**, and **CLI**.

> Paper trading only — all balances, positions, and fills use virtual funds.

## Features

- **Crypto Spot** — Market & limit orders across major cryptocurrencies with live market feed + automatic offline simulation fallback.
- **Perpetuals (Up to 100x)** — Isolated-margin Long/Short contracts on Crypto & Forex with live liquidation price calculation, Take-Profit / Stop-Loss auto-triggers, and automatic liquidation.
- **Forex & Metals** — Trade major & regional currency pairs (`EUR/USD`, `GBP/USD`, `USD/JPY`, `USD/KES`, `AUD/USD`, `USD/CHF`) plus Gold (`XAU/USD`) and Silver (`XAG/USD`).
- **Equities** — Zero-risk simulated stock desk with intraday candlestick charting.
- **Prediction Markets** — Binary YES/NO outcome shares, implied probability bars, payout previews, and simulated market resolution.
- **Unified Portfolio & Ledger** — Real-time cross-market equity, realized/unrealized PnL, win rate, CSV trade export, and JSON account backup/restore.
- **Mara CLI** — Built-in command terminal inside the app *and* a standalone terminal CLI (`apps/cli/mara.mjs`).
- **Risk & Liquidation Lab** — Interactive position sizing, R:R ratio, and leverage liquidation calculator.

---

## Project Structure

```text
mara/
├── packages/
│   └── core/          # Shared TypeScript trading engines, market feeds & CLI parser
└── apps/
    ├── web/           # React + Vite + TypeScript PWA (also powers Desktop & Mobile)
    ├── desktop/       # Electron + electron-builder (Windows, macOS, Linux)
    ├── mobile/        # Capacitor wrapper (Android & iOS)
    └── cli/           # Standalone Node.js CLI
```

---

## Quick Start (On Your Laptop)

Prerequisites: **Node.js 20+** and **npm 10+**.

```bash
git clone https://github.com/peterisack769-commits/mara.git
cd mara
npm install
npm run build
```

### 1. Run as a Web App

```bash
npm run dev
```

To produce a static web bundle (ready for any static host or PWA install):

```bash
npm run build:web
# Output: apps/web/dist/
```

### 2. Package the Desktop App (Windows / macOS / Linux)

```bash
# Run desktop app in development mode
npm run dev:desktop

# Build installers for your current OS
npm run dist:desktop

# Or target a specific OS:
npm run dist:win     # Windows (.exe NSIS installer & portable)
npm run dist:mac     # macOS (.dmg & .zip)
npm run dist:linux   # Linux (.AppImage & .deb)
```

Packaged installers are written to `apps/desktop/dist/`.

### 3. Package the Phone App (Android & iOS)

First-time native project initialization (run once on your laptop):

```bash
# For Android (requires Android Studio / Android SDK)
npm run add:android --workspace=@mara/mobile
npm run mobile:android

# For iOS (requires macOS + Xcode)
npm run add:ios --workspace=@mara/mobile
npm run mobile:ios
```

Whenever you update the web UI, sync it into the mobile apps with:

```bash
npm run mobile:sync
```

Then build your signed `.apk` / `.aab` inside Android Studio or `.ipa` inside Xcode.

### 4. Run the Standalone Mara CLI

```bash
node apps/cli/mara.mjs help
node apps/cli/mara.mjs markets forex
node apps/cli/mara.mjs buy BTC 1000
node apps/cli/mara.mjs long ETH 500 10x
node apps/cli/mara.mjs status
```

---

## License

MIT — see [LICENSE](./LICENSE).
