# AGROVIA

**"Every Farmer's Voice. Every Fair Price."**

AGROVIA is an India-first, voice-first agricultural market companion designed for small and marginal farmers. It helps answer one practical question: **"Is this trader's offer fair, and what will I actually receive?"**

## Key Principles

- **Zero fabricated prices**: Every external price or MSP figure carries a strict freshness/provenance status (`LIVE`, `CACHED`, `STALE`, `SAMPLE`, `UNAVAILABLE`). Missing data shows `UNAVAILABLE`, never a guessed number.
- **Deterministic decimal-safe math**: All currency and unit conversions (`kg`, `quintal`, `tonne`, `bag`, `khandi`) use `decimal.js` with `ROUND_HALF_UP` paise-level accounting. Local bag/khandi weights are never assumed.
- **Confirm before calculating**: Spoken or typed numbers, units, and deductions are displayed in an editable confirmation card and explicitly confirmed before calculation.
- **Farmer stays in control**: Comparisons against Agmarknet mandi rates and Government of India MSP never tell the farmer to accept or reject an offer; MSP is always labeled as a government reference/procurement price, not a guaranteed local selling price.
- **Privacy & guest-first**: Works with zero login, stores no raw voice audio, keeps all API keys on the server, and includes a one-tap **Delete My Data** control.

## Monorepo Structure

```text
mandimitra-ai 2/
├── client/        # React 19 + Vite + Tailwind v4 + Lucide PWA (te / hi / en)
├── server/        # Express API, 6-tool orchestrating agent, Agmarknet & MSP providers
├── shared/        # Shared Zod schemas, decimal-safe calculator, multilingual parser, security helpers
├── data/          # Curated official msp.json + 36 multilingual parser evaluation fixtures
├── tests/         # Vitest unit, integration, React UI, offline/demo, and security test suites
└── docs/          # Testing report, deployment guide, security checklist, and 3-minute demo script
```

## Quick Start

```powershell
# 1. Install dependencies
npm install

# 2. Configure environment (optional; guest mode & deterministic parser/calculator work with empty keys)
Copy-Item .env.example .env

# 3. Typecheck, build all workspaces, and run tests
npm run typecheck
npm run build
npm test

# 4. Run parser evaluation across 36 te/hi/en/mixed fixtures
npm run eval:parser

# 4. Start backend and frontend dev servers
npm run dev:server   # http://localhost:4000
npm run dev:client   # http://localhost:5173
```

## Updating Curated MSP Data

```powershell
npm run msp:update -- --crop "Paddy" --season "Kharif 2026-27" --price 2441 --title "CCEA MSP Kharif 2026-27" --url "https://desagri.gov.in/document-category/minimum-support-prices/" --effectiveDate 2026-10-01
```

## Documentation

- [Testing Report](docs/testing-report.md)
- [Deployment Guide](docs/deployment.md)
- [Security Checklist](docs/security-checklist.md)
- [3-Minute Demo Script](docs/demo-script.md)

## Full Description

AGROVIA is a voice-first, multilingual agricultural market companion that helps small Indian farmers determine if a trader's offer is fair. The platform addresses the real-world challenges farmers face: information asymmetry (deductions and unit conversions that are hard to verify), language barriers (many digital tools are English-first), low trust in digital prices (missing source/date/freshness), connectivity and device constraints in rural areas, and the need for transparent decision support rather than black-box advice.

### The Problem Farmers Face

- **Information asymmetry**: Traders' offers include deductions and unit conversions that are difficult to verify on the spot.
- **Language barriers**: Many digital agricultural tools are English-first or text-heavy, making them difficult for Telugu and Hindi speakers.
- **Low trust in digital prices**: Missing source, date, or freshness information makes it hard to trust price data.
- **Connectivity and device constraints**: Rural users may have unstable internet, limited typing comfort, or devices where voice features behave differently.
- **Risky black-box advice**: Farmers need transparent decision support, not an app that silently guesses numbers or tells them what to do.

### AGROVIA's Solution

AGROVIA provides a voice-first, multilingual workflow:

1. **Speak or type** the crop, quantity, location, and trader's offer in Telugu, Hindi, or English.
2. **Confirm** — AGROVIA shows what it understood in an editable confirmation card. Farmers can correct numbers, units, or deductions before calculation.
3. **Calculate** — A deterministic calculator (using `decimal.js` with `ROUND_HALF_UP`) computes gross amount, deductions, and net payment in rupees and paise.
4. **Compare** — The offer is compared against verified mandi prices (Agmarknet via server proxy) and government MSP reference data. Every price shows its status: LIVE, CACHED, STALE, SAMPLE, or UNAVAILABLE.
5. **Listen** — Results can be read aloud where text-to-speech is available; text remains visible as a fallback.
6. **Save** — Every calculation is saved locally. Users can review history, search previous calculations, and continue after going offline.

### Key Features

#### 🗣️ Multilingual Voice Assistant
- Voice-based interaction in Telugu, Hindi, and English.
- Text-based farmer queries as alternative input.
- Speech recognition and speech output through browser Web Speech APIs.
- Graceful fallback to text input when STT/TTS are unavailable.

#### 📊 Mandi Market Prices
- Access agricultural market price information via server proxy (Agmarknet).
- View market-price data with freshness and source-status indicators.
- Distinguish between: LIVE (fresh), CACHED (recent), STALE (old), SAMPLE (demo), UNAVAILABLE (no data).
- Missing data is always marked honestly — never fabricated.

#### 🌾 Minimum Support Price (MSP)
- Explore government MSP reference prices by crop and season.
- Understand that MSP is a government reference/procurement price, not a guaranteed local selling price.
- View available MSP data with disclaimer and source information.
- Comparison clearly labeled: BELOW MSP / AT MSP / ABOVE MSP / MSP UNAVAILABLE.

#### 💰 Smart Crop Price Calculator
- Enter crop and quantity details (supported units: kg, quintal, tonne, bag, khandi).
- Enter trader-offered prices per unit.
- Calculate transaction values with deductions.
- Review deductions and calculations before confirmation.
- Deterministic `decimal.js` math — never rounded guesses.

#### ⚖️ Fair Price Evaluation
- Compare trader offers against available mandi and MSP references.
- Understand estimated transaction values (gross, deductions, net).
- Identify whether an offer is below, at, or above the available MSP reference.
- Farmer retains final decision-making authority.

#### 📜 Transaction History
- Review previously evaluated transactions.
- Access saved calculation information (crop, quantity, offer, deductions, net payment).
- Manage stored application data (delete all, search, reopen).
- History persists across browser sessions via IndexedDB and LocalStorage.

#### 🔐 Authentication and Guest Mode
- User registration and login (Supabase-backed or in-memory fallback).
- Remember-me functionality.
- Guest access — use the app without creating an account.
- Backend authentication available when configured.
- Users can manage their stored data at any time.

#### 🌐 Multilingual Interface
- Full support for Telugu, Hindi, and English.
- All UI copy, error messages, and instructions translated.
- Language persists across sessions (when auth is enabled).
- i18n using `react-i18next`.

#### 📱 Offline-Friendly Experience
- Offline status awareness — banner shown when offline.
- Local data persistence via IndexedDB and LocalStorage.
- Demo mode for exploring application functionality without any server configuration.
- Calculator and history work offline; mandi/MSP data requires online or cached data.

### Technology Stack

| Category | Technologies |
|---|---|
| **Frontend** | React 19, Vite 6, Tailwind CSS v4, Lucide React icons |
| **Programming Language** | TypeScript (full project) |
| **Build Tool** | Vite 6 (dev server + production build) |
| **Styling** | Tailwind CSS v4, Lucide React icons |
| **Backend** | Node.js, Express 4 |
| **Shared Logic** | TypeScript shared package (`@mandimitra/shared`) |
| **Voice Technology** | Web Speech APIs, custom voice adapters (STT/TTS) |
| **Testing** | Vitest + Testing Library (50+ tests) |
| **Data Storage** | IndexedDB, LocalStorage (offline/history) |
| **Package Management** | npm (pnpm-compatible) |
| **Containerization** | Docker + Nginx (optional) |

### Monorepo Layout

```
mandimitra-ai 2/
├── client/                    # React 19 + Vite PWA frontend
│   ├── public/                # PWA assets (manifest, icons, service worker)
│   └── src/
│       ├── components/        # App, auth, landing, UI, results, history, settings
│       ├── data/              # Demo scenario data
│       ├── i18n/              # en/hi/te translations and landing strings
│       ├── types/             # Navigation/settings types
│       ├── utils/             # Auth client, evaluate offer, storage, IndexedDB, Supabase client
│       ├── voice/             # Voice manager, adapters, types, VoicePage
│       └── main.tsx
│
├── server/                    # Express + TypeScript API
│   └── src/
│       ├── agent/             # Orchestrator and tool wiring
│       ├── auth/              # Auth routes, password/session, user stores
│       ├── db/                # Supabase client/repository/types
│       ├── eval/              # Parser evaluation script
│       ├── llm/               # LLM provider (Groq/deterministic)
│       ├── providers/         # Agmarknet and MSP providers
│       ├── scripts/           # MSP update script
│       └── voice/             # Cloud voice adapter
│
├── shared/                    # Shared domain logic and contracts
│   └── src/
│       ├── calculator/        # Decimal-safe transaction calculator
│       ├── parser/            # Multilingual parser and dictionaries
│       ├── schemas/           # Zod schemas for tools/data/MSP
│       └── security/          # Prompt-injection guard helpers
│
├── data/                      # Curated MSP data and fixtures
│   └── msp.json               # Official MSP entries with source URLs
│
├── docs/                      # Documentation files
│   ├── testing-report.md
│   ├── deployment.md
│   ├── security-checklist.md
│   └── demo-script.md
│
├── tests/                     # Vitest test suites
│   ├── calculator.test.ts
│   ├── parser.test.ts
│   ├── agent.test.ts
│   ├── security.test.ts
│   ├── marketAndMsp.test.ts
│   ├── authApi.test.ts
│   ├── serverApi.test.ts
│   ├── offlineAndDemo.test.tsx
│   ├── dashboard.test.tsx
│   ├── authUi.test.tsx
│   └── voiceAndFlow.test.tsx
│
├── package.json               # Root workspace config (shared / server / client)
├── package-lock.json
├── tsconfig.base.json
├── vite.config.ts
└── vitest.config.ts
```

### Quick Start Commands

```powershell
# Install dependencies (shared + server + client)
npm install

# Typecheck all packages
npm run typecheck

# Build all workspaces
npm run build

# Run all 50 tests (11 test files)
npm test

# Evaluate parser across 36 multilingual fixtures
npm run eval:parser

# Start backend dev server (http://localhost:4000)
npm run dev:server

# Start frontend dev server (http://localhost:5173)
npm run dev:client
```

### Updating MSP Data

```powershell
# Add/update MSP entry for a crop
npm run msp:update `
  --crop "Paddy" `
  --season "Kharif 2026-27" `
  --price 2441 `
  --title "CCEA MSP Kharif 2026-27" `
  --url "https://desagri.gov.in/document-category/minimum-support-prices/" `
  --effectiveDate 2026-10-01
```

### Available Scripts

| Script | Description |
|---|---|
| `npm install` | Install all workspace dependencies |
| `npm run typecheck` | Run `tsc -b shared server client` |
| `npm run build` | Build all packages (`vite build` + `tsc -b`) |
| `npm test` | Run `vitest run` (50 tests across 11 files) |
| `npm run eval:parser` | Run parser evaluation across 36 te/hi/en fixtures |
| `npm run dev:server` | Start Express API server (`tsx watch server/src/server.ts`) |
| `npm run dev:client` | Start Vite dev server (`npm run dev --workspace=client`) |
| `npm run msp:update` | Update MSP catalog entry from CLI |
| `npm run eval:parser` | Re-run parser evaluation across all language fixtures |

### Verified Local Results

| Check | Result |
|---|---|
| TypeScript typecheck | Passes (`npm run typecheck`) |
| Vitest | **11 test files passed, 50 tests passed** |
| Production build | Passes (`npm run build`) |

### GitHub Repository

`https://github.com/ranjithkumar1437/agrovia`

### Contact & Support

- **Developer**: Ranjith Kumar
- **GitHub**: [@ranjithkumar1437](https://github.com/ranjithkumar1437)
- **Project**: AGROVIA — [GitHub Repository](https://github.com/ranjithkumar1437/agrovia)
- **Tagline**: Every Farmer's Voice. Every Fair Price.

---

<div align="center">

# AGROVIA

**"Every Farmer's Voice. Every Fair Price."**

Built with ❤️ for Indian Farmers.

</div>