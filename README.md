# 🌾 AGROVIA

### Every Farmer's Voice. Every Fair Price.

AGROVIA is a voice-first, multilingual assistant that helps small Indian farmers check a trader's offer, compare it with verified market prices and government Minimum Support Prices (MSP), and calculate their net payment — all in their local language.

**Tagline:** Every Farmer's Voice. Every Fair Price.

**Target:** Small and marginal farmers who need quick clarity on trader offers, language-friendly interfaces, and trustworthy price data with source transparency.

---

## 📖 About the Project

### The Problem

Farmers often face these challenges in real-world selling situations:

- **Information asymmetry:** Traders' offers include deductions and unit conversions that are hard to verify on the spot.
- **Language barriers:** Many digital tools are English-first or text-heavy, making them difficult for Telugu and Hindi speakers.
- **Low trust in digital prices:** Missing source, date, or freshness information makes it hard to trust price data.
- **Connectivity and device constraints:** Rural users may have unstable internet, limited typing comfort, or devices where voice features behave differently.
- **Risky black-box advice:** Farmers need transparent decision support, not an app that silently guesses numbers or tells them what to do.

### Our Solution

AGROVIA provides a simple voice-first flow: the farmer speaks or types the offer details, reviews an editable confirmation card, gets a deterministic calculation, and sees market/MSP comparisons with clear data status labels. The interface is designed to be multilingual, guest-friendly, and transparent about what data is live, cached, stale, sample, or unavailable.

**Key Goals:**
- Help farmers understand the value of their crops before selling.
- Provide multilingual support (Telugu, Hindi, English) from the start.
- Show data provenance (source, date, status) on every price displayed.
- Keep the final decision with the farmer — the app informs, it does not dictate.

---

## 🎯 Problem Statement

- Farmers often receive trader offers with deductions and unit conversions that are hard to verify on the spot.
- Language barriers make many digital tools difficult for Telugu and Hindi speakers.
- Missing source/date/freshness information makes it hard to trust price data.
- Rural users may have unstable internet, limited typing comfort, or devices where voice features behave differently.
- Farmers need transparent decision support, not black-box advice that silently guesses numbers.

---

## 💡 Our Solution

AGROVIA provides a voice-first, multilingual workflow:

1. **Speak or type** the crop, quantity, location, and trader's offer in Telugu, Hindi, or English.
2. **Confirm** — AGROVIA shows what it understood in an editable confirmation card. Farmers can correct numbers, units, or deductions before calculation.
3. **Calculate** — A deterministic calculator (using `decimal.js` with `ROUND_HALF_UP`) computes gross amount, deductions, and net payment in rupees and paise.
4. **Compare** — The offer is compared against verified mandi prices (Agmarknet) and government MSP reference data. Every price shows its status: LIVE, CACHED, STALE, SAMPLE, or UNAVAILABLE.
5. **Listen** — Results can be read aloud where text-to-speech is available; text remains visible as a fallback.
6. **Save** — Every calculation is saved locally. Users can review history, search previous calculations, and continue after going offline.

**Design Principles:**
- **Zero fabricated prices:** Every price carries a clear freshness and provenance status.
- **Accurate calculations:** `decimal.js` with `ROUND_HALF_UP` for paise-level accounting.
- **Farmer confirmation:** Important inputs are displayed for confirmation before any calculation.
- **Farmer stays in control:** The app provides information and comparisons, not compulsory selling recommendations.
- **Privacy and guest-first:** Farmers can explore the application without creating an account. Data is stored locally on the device.

---

## 🚀 Key Features

### 🗣️ 1. Multilingual Voice Assistant
- Voice-based interaction in Telugu, Hindi, and English.
- Text-based farmer queries as alternative input.
- Speech recognition and speech output through browser Web Speech APIs.
- Graceful fallback to text input when STT/TTS are unavailable.

### 📊 2. Mandi Market Prices
- Access agricultural market price information via server proxy.
- View market-price data with freshness and source-status indicators.
- Distinguish between: LIVE (fresh), CACHED (recent), STALE (old), SAMPLE (demo), UNAVAILABLE (no data).
- Missing data is always marked honestly — never fabricated.

### 🌾 3. Minimum Support Price (MSP)
- Explore government MSP reference prices by crop and season.
- Understand that MSP is a government reference/procurement price, not a guaranteed local selling price.
- View available MSP data with disclaimer and source information.
- Comparison clearly labeled: BELOW MSP / AT MSP / ABOVE MSP / MSP UNAVAILABLE.

### 💰 4. Smart Crop Price Calculator
- Enter crop and quantity details (supported units: kg, quintal, tonne, bag, khandi).
- Enter trader-offered prices per unit.
- Calculate transaction values with deductions.
- Review deductions and calculations before confirmation.
- Deterministic `decimal.js` math — never rounded guesses.

### ⚖️ 5. Fair Price Evaluation
- Compare trader offers against available mandi and MSP references.
- Understand estimated transaction values (gross, deductions, net).
- Identify whether an offer is below, at, or above the available MSP reference.
- Farmer retains final decision-making authority.

### 📜 6. Transaction History
- Review previously evaluated transactions.
- Access saved calculation information (crop, quantity, offer, deductions, net payment).
- Manage stored application data (delete all, search, reopen).
- History persists across browser sessions via IndexedDB and LocalStorage.

### 🔐 7. Authentication and Guest Mode
- User registration and login (Supabase-backed or in-memory fallback).
- Remember-me functionality.
- Guest access — use the app without any account.
- Backend authentication available when configured.
- Users can manage their stored data at any time.

### 🌐 8. Multilingual Interface
- Full support for Telugu, Hindi, and English.
- All UI copy, error messages, and instructions translated.
- Language persists across sessions (when auth is enabled).
- i18n using `react-i18next`.

### 📱 9. Offline-Friendly Experience
- Offline status awareness — banner shown when offline.
- Local data persistence via IndexedDB and LocalStorage.
- Demo mode for exploring application functionality without any server configuration.
- Calculator and history work offline; mandi/MSP data requires online or cached data.

---

## 🛡️ Our Key Principles

- **Zero fabricated prices:** External market and MSP information must carry a clear freshness and provenance status.
- **Accurate calculations:** Currency and unit conversions use `decimal.js` with `ROUND_HALF_UP` for paise-level safety.
- **Farmer confirmation:** Important inputs are displayed for confirmation before any calculation.
- **Farmer stays in control:** The application provides information and comparisons, not compulsory selling recommendations.
- **Privacy and guest-first access:** Farmers can explore the application without creating an account. Data is stored locally.
- **Transparency in data provenance:** Every price shows its source, date, and status (LIVE/CACHED/STALE/SAMPLE/UNAVAILABLE).

---

## 🛠️ Technology Stack

| Category | Technologies |
|---|---|
| **Frontend** | React 19, Vite 6, Tailwind CSS v4 |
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

---

## 🏗️ Project Architecture

```text
agrovia/
├── client/                     # React + Vite PWA frontend
│   ├── public/                 # PWA assets (manifest, icons, service worker)
│   └── src/
│       ├── components/         # App, auth, landing, UI, results, history, settings
│       ├── data/               # Demo scenario data
│       ├── i18n/               # en/hi/te translations and landing strings
│       ├── types/              # Navigation/settings types
│       ├── utils/              # Auth client, evaluate offer, storage, IndexedDB, Supabase client
│       └── voice/              # Voice manager, adapters, types, VoicePage
│
├── server/                     # Express + TypeScript API
│   └── src/
│       ├── agent/              # Orchestrator and tool wiring
│       ├── auth/               # Auth routes, password/session, user stores
│       ├── db/                 # Supabase client/repository/types
│       ├── eval/               # Parser evaluation script
│       ├── llm/                # LLM provider (Groq/deterministic)
│       ├── providers/          # Agmarknet and MSP providers
│       ├── scripts/            # MSP update script
│       └── voice/              # Cloud voice adapter
│
├── shared/                     # Shared domain logic and contracts
│   └── src/
│       ├── calculator/         # Decimal-safe transaction calculator
│       ├── parser/             # Multilingual parser and dictionaries
│       ├── schemas/            # Zod schemas for tools/data/MSP
│       └── security/           # Prompt-injection guard helpers
│
├── data/                       # Curated MSP data and fixtures
├── docs/                       # Testing, deployment, security, demo docs
├── supabase/                   # Supabase migrations
├── tests/                      # Vitest test suites
├── docker-compose.yml
├── Dockerfile.api
└── Dockerfile.web
```

**Data Flow:**
```
Farmer Input → Voice/STT → Parse → Confirm Card → Calculator (decimal.js) → Mandi/MSP Lookup → Comparison → Results + History Save
```

---

## ⚙️ Installation and Setup

### Prerequisites

- [Node.js](https://nodejs.org/) 22+ (recommended; Dockerfiles use `node:22`)
- [npm](https://www.npmjs.com/) (comes with Node.js)
- [Git](https://git-scm.com/)

### Step 1: Clone the Repository

```bash
git clone https://github.com/ranjithkumar1437/agrovia.git
cd agrovia
```

### Step 2: Install Dependencies

```bash
npm install
```

This will install dependencies for all workspaces: `shared`, `server`, and `client`.

### Step 3: Configure Environment Variables

```bash
cp .env.example .env
```

Configure the required environment variables for your local environment. See `.env.example` for variable names and descriptions.

**Important:** Keep secret API keys and credentials out of GitHub. Never commit `.env` files.

### Step 4: Start Development

Start the backend (in one terminal):

```bash
npm run dev:server
```

- Backend runs at `http://localhost:4000`
- API endpoints documented in the README

Start the frontend (in a separate terminal):

```bash
npm run dev:client
```

- Frontend runs at the URL printed by Vite (typically `http://localhost:5173`)
- Try the Voice tab to see the holographic interface
- Speak in Telugu, Hindi, or English

### Docker Setup (Optional)

If you prefer containerized deployment:

```bash
npm run build
docker compose up --build
```

- Web (Nginx): `http://localhost:8080`
- API: `http://localhost:4000`

Check running containers:

```bash
docker compose ps
```

Stop the containers:

```bash
docker compose down
```

---

## 🧪 Testing and Quality Checks

### Run the Test Suite

```bash
npm test
```

- All 11 test files pass
- 50 tests total (47 original + 3 new MSP regression tests)
- Tests cover: calculator, parser, agent, security, server API, auth API, market & MSP, offline & demo, dashboard, auth UI, voice & flow

### Run TypeScript Checks

```bash
npm run typecheck
```

- `tsc -b shared server client`
- Verifies type safety across all packages

### Build the Application

```bash
npm run build
```

- `vite build` for client production build
- `tsc -b` for shared/server packages
- Output: `dist/` folder with static assets

### Verified Local Results (from `npm test` run in this repo)

| Check | Result |
|---|---|
| TypeScript typecheck | Passes (`npm run typecheck`) |
| Vitest | **11 test files passed, 50 tests passed** |
| Production build | Passes (`npm run build`) |

---

## 🔒 Security and Privacy

- Passwords are handled through backend authentication (Supabase or in-memory fallback).
- API secrets should remain on the server — never exposed in client code.
- Authentication sessions are managed by the backend.
- Guest mode is available — use the app without creating an account.
- Users can manage stored application data at any time (clear history, delete data).
- Never commit `.env` files or private credentials to version control.

---

## 🌍 Our Vision

We believe every farmer deserves access to understandable agricultural information and fair opportunities in the marketplace. AGROVIA aims to bridge the gap between farmers and agricultural technology through accessible, multilingual, and farmer-focused digital assistance.

**Core Philosophy:**
- Technology should reach every farmer, regardless of language or location.
- Technology should understand every language (Telugu, Hindi, English as starting point).
- Technology should support every fair decision — the farmer remains in control.

> **"Every Farmer's Voice. Every Fair Price."**

---

## 👨‍💻 Developer

**Ranjith Kumar**

- GitHub: [@ranjithkumar1437](https://github.com/ranjithkumar1437)
- Project Repository: [AGROVIA](https://github.com/ranjithkumar1437/agrovia)

---

## ⭐ Support the Project

If you like this project:

- Give the repository a ⭐ Star.
- Share it with other developers.
- Contribute ideas and improvements.
- Help us make agricultural technology more accessible.

---

<div align="center">

# 🌾 AGROVIA

### Every Farmer's Voice. Every Fair Price.

**Built with ❤️ for Indian Farmers.**

</div>