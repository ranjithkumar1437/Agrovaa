# 🌾 MandiMitra AI

### Every Farmer's Voice. Every Fair Price.

**An AI-Powered, Multilingual Agricultural Market Companion for Indian Farmers**

MandiMitra AI is an India-first, voice-first agricultural market companion designed to help small and marginal farmers make informed crop-selling decisions.

It helps farmers understand mandi prices, compare trader offers, explore Minimum Support Prices (MSP), and calculate the actual value of their agricultural produce through a simple multilingual interface.

---

## 🌟 About the Project

Farmers often face difficulties accessing reliable market information, understanding government support prices, and deciding whether a trader's offer is fair.

MandiMitra AI brings essential agricultural assistance into one platform using artificial intelligence, voice technology, and multilingual support.

Our goal is simple:

**Help every farmer understand the value of their crops and make informed selling decisions.**

## 🎯 Problem Statement

- Farmers often struggle to access reliable mandi market prices.
- Understanding Minimum Support Price (MSP) can be difficult.
- Farmers may not know whether a trader's offered price is fair.
- Language barriers make digital agricultural services difficult to access.
- Manual calculations of crop quantities, deductions, and selling prices can cause confusion.
- Farmers need simple, accessible, and trustworthy agricultural assistance.

## 💡 Our Solution

MandiMitra AI provides an intelligent agricultural companion that helps farmers:

- Access available mandi price information.
- Understand MSP reference prices.
- Calculate crop transaction values.
- Compare trader offers with available market references.
- Interact through voice and text.
- Use the application in Telugu, Hindi, and English.
- Access guest mode and offline-friendly features.

## 🚀 Key Features

### 🗣️ 1. Multilingual Voice Assistant
- Voice-based interaction.
- Text-based farmer queries.
- Telugu, Hindi, and English support.
- Speech recognition and speech output through supported voice adapters.

### 📊 2. Mandi Market Prices
- Access available agricultural market price information.
- View market-price data with freshness and source-status indicators.
- Distinguish live, cached, stale, sample, and unavailable information.

### 🌾 3. Minimum Support Price (MSP)
- Explore supported crop MSP information.
- Understand government reference prices.
- View available MSP data and its status.

### 💰 4. Smart Crop Price Calculator
- Enter crop and quantity details.
- Select supported measurement units.
- Enter trader-offered prices.
- Calculate transaction values.
- Review deductions and calculations before confirmation.

### ⚖️ 5. Fair Price Evaluation
- Compare trader offers against available mandi and MSP references.
- Understand estimated transaction values.
- Keep farmers in control of their selling decisions.

### 📜 6. Transaction History
- Review previously evaluated transactions.
- Access saved calculation information.
- Manage stored application data.

### 🔐 7. Authentication and Guest Mode
- User registration.
- User login.
- Remember-me functionality.
- Guest access.
- Secure backend authentication.

### 🌐 8. Multilingual Interface
Supported languages:
- Telugu
- Hindi
- English

### 📱 9. Offline-Friendly Experience
- Offline status awareness.
- Local data persistence.
- Demo mode for exploring application functionality.

---

## 🛡️ Our Key Principles

- **Zero fabricated prices:** External market and MSP information must carry a clear freshness and provenance status.
- **Accurate calculations:** Currency and unit conversions use decimal-safe calculations.
- **Farmer confirmation:** Important inputs are displayed for confirmation before calculation.
- **Farmer stays in control:** The application provides information and comparisons, not compulsory selling recommendations.
- **Privacy and guest-first access:** Farmers can explore the application without creating an account.

---

## 🛠️ Technology Stack

| Category | Technologies |
|---|---|
| Frontend | React |
| Programming Language | TypeScript |
| Build Tool | Vite |
| Styling | Tailwind CSS |
| Backend | Node.js, Express |
| Shared Logic | TypeScript |
| Voice Technology | Web Speech APIs and voice adapters |
| Testing | Vitest |
| Data Storage | IndexedDB, Local Storage |
| Package Management | npm |

---

## 🏗️ Project Architecture

```text
MandiMitra-AI/
│
├── client/
│   ├── public/
│   └── src/
│       ├── components/
│       │   ├── auth/
│       │   ├── ConfirmationCard.tsx
│       │   ├── HistoryView.tsx
│       │   ├── MandiMitraLogo.tsx
│       │   ├── MandiPricesView.tsx
│       │   ├── MspInfoView.tsx
│       │   ├── ResultsCard.tsx
│       │   └── SettingsView.tsx
│       │
│       ├── data/
│       ├── i18n/
│       ├── types/
│       ├── utils/
│       ├── voice/
│       ├── App.tsx
│       └── main.tsx
│
├── server/
│   └── src/
│       ├── agent/
│       ├── auth/
│       ├── eval/
│       ├── llm/
│       ├── providers/
│       ├── scripts/
│       └── voice/
│
├── shared/
│   └── src/
│       ├── calculator/
│       ├── parser/
│       ├── schemas/
│       └── security/
│
├── data/
│   ├── fixtures/
│   └── msp.json
│
├── docs/
├── tests/
├── package.json
├── package-lock.json
├── tsconfig.base.json
├── vitest.config.ts
└── README.md
```

---

## ⚙️ Installation and Setup

### Prerequisites

- Node.js
- npm
- Git

### Step 1: Clone the repository

```bash
git clone https://github.com/ranjithkumar1437/MandiMitra-AI.git
```

### Step 2: Open the project directory

```bash
cd MandiMitra-AI
```

### Step 3: Install dependencies

```bash
npm install
```

### Step 4: Configure environment variables

Use the example environment file as a reference.

```bash
copy .env.example .env
```

Configure the required environment variables for your local environment. Keep secret API keys out of GitHub.

### Step 5: Start development

Use the development scripts available in the root `package.json`.

For the client development server, run:

```bash
npm run dev:client
```

---

## 🧪 Testing and Quality Checks

Run the test suite:

```bash
npm test
```

Run TypeScript checks:

```bash
npm run typecheck
```

Build the application:

```bash
npm run build
```

---

## 🔒 Security and Privacy

- Passwords are handled through backend authentication.
- API secrets should remain on the server.
- Authentication sessions are managed by the backend.
- Guest mode is available.
- Users can manage stored application data.
- Never commit `.env` files or private credentials.

---

## 🌍 Our Vision

We believe every farmer deserves access to understandable agricultural information and fair opportunities in the marketplace.

MandiMitra AI aims to bridge the gap between farmers and agricultural technology through accessible, multilingual, and farmer-focused digital assistance.

**Technology should reach every farmer, understand every language, and support every fair decision.**

---

## 👨‍💻 Developer

**Ranjith Kumar**

GitHub: [@ranjithkumar1437](https://github.com/ranjithkumar1437)

Project Repository: [MandiMitra AI](https://github.com/ranjithkumar1437/MandiMitra-AI)

---

## ⭐ Support the Project

If you like this project:

- Give the repository a ⭐ Star.
- Share it with other developers.
- Contribute ideas and improvements.
- Help us make agricultural technology more accessible.

---

<div align="center">

# 🌾 MandiMitra AI

### Every Farmer's Voice. Every Fair Price.

**Built with ❤️ for Indian Farmers.**

</div>
