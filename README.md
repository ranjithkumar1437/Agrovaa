# 🇮🇳 AGROVIA
### AI-Powered Multilingual Agricultural Market Intelligence Platform

**"Every Farmer's Voice. Every Fair Price."**

An AI-powered, voice-first agricultural market companion designed to help Indian farmers access mandi prices, compare trader offers with government MSP references, calculate expected earnings, and make informed agricultural selling decisions.

## 🌟 About the Project

AGROVIA aims to make agricultural market information easier to understand and access for small and marginal farmers.

Many farmers face difficulties finding reliable mandi prices, understanding Minimum Support Price (MSP) references, evaluating trader offers, and calculating the actual amount they will receive after selling their produce.

Our platform brings agricultural market intelligence, multilingual voice assistance, transparent price comparisons, and accurate transaction calculations together in one place using AI and government agricultural data sources.

## 🎯 Problem Statement

- Farmers often struggle to access reliable agricultural market-price information.
- Comparing trader offers with government MSP references can be difficult.
- Manual crop quantity and earnings calculations can lead to errors.
- Language barriers make agricultural digital services difficult to access.
- Farmers may receive outdated or unreliable market information.
- Local bag and traditional measurement conversions can create confusion.

## 💡 Our Solution

AGROVIA provides a simple agricultural market companion that helps farmers:

- Access available mandi prices from agricultural markets.
- Compare trader offers with Government of India MSP references.
- Calculate expected earnings based on crop quantity and offered price.
- Interact through voice or text in multiple languages.
- Confirm crop details, quantities, units, and deductions before calculations.
- Understand price differences and available market references.
- Identify whether market information is live, cached, stale, sample, or unavailable.

## 🚀 Key Features

### 1. Multilingual Voice Assistant
Interact with AGROVIA through voice or text using Telugu, Hindi, and English.

### 2. Mandi Price Discovery
Access available agricultural commodity prices from different markets through the data.gov.in agricultural market dataset.

### 3. MSP Comparison
Compare trader offers with curated Government of India Minimum Support Price (MSP) references to understand price differences.

### 4. Smart Crop Transaction Calculator
Calculate expected earnings based on crop quantity, price per quintal, and applicable deductions.

### 5. Intelligent Unit Conversion
Support agricultural measurements such as kilograms, quintals, tonnes, bags, and khandi without assuming unknown local weights.

### 6. AI-Powered Agricultural Assistant
Interact with an orchestrating AI assistant that uses multiple tools to support agricultural market-related queries.

### 7. Price Freshness and Transparency
Display data statuses such as LIVE, CACHED, STALE, SAMPLE, and UNAVAILABLE to help farmers understand the reliability of market information.

### 8. Farmer Confirmation System
Spoken or typed information is displayed in an editable confirmation card so farmers can verify details before calculations.

### 9. Privacy and Guest-First Experience
Works without mandatory login, does not store raw voice audio, keeps API keys on the server, and includes a Delete My Data control.

## 🛠️ Technology Stack

| Technology | Purpose |
|---|---|
| React 19 | Frontend user interface |
| Vite | Frontend development and build |
| TypeScript | Type-safe development |
| Tailwind CSS v4 | User interface styling |
| Lucide | Interface icons |
| Node.js | Backend runtime |
| Express.js | Backend API development |
| Zod | Data validation and schemas |
| decimal.js | Accurate financial calculations |
| Vitest | Unit and integration testing |
| data.gov.in / Agmarknet | Agricultural market-price data |
| JSON | Curated MSP data and evaluation fixtures |
| Docker | Containerized application deployment |

## 🏗️ Project Architecture

```text
AGROVIA/
│
├── client/
│   └── React 19 + Vite + Tailwind CSS
│       └── Multilingual farmer interface
│
├── server/
│   ├── Express API
│   ├── AI tool orchestration
│   ├── Agmarknet market-price provider
│   └── MSP data provider
│
├── shared/
│   ├── Zod validation schemas
│   ├── Decimal-safe calculator
│   ├── Multilingual parser
│   └── Security helpers
│
├── data/
│   ├── Curated official msp.json
│   └── 36 multilingual parser evaluation fixtures
│
├── tests/
│   ├── Unit tests
│   ├── Integration tests
│   ├── React UI tests
│   ├── Offline/demo tests
│   └── Security tests
│
├── docs/
│   ├── testing-report.md
│   ├── deployment.md
│   ├── security-checklist.md
│   └── demo-script.md
│
├── Dockerfile.api
├── Dockerfile.web
├── docker-compose.yml
├── .env.example
├── .gitignore
├── vercel.json
└── README.md
```

## ⚙️ Installation and Setup

### Prerequisites

- Node.js
- npm
- Git
- Docker Desktop (for containerized deployment)

### 1. Clone the Repository

```bash
git clone https://github.com/ranjithkumar1437/Agrovaa.git
```

### 2. Open the Project

```bash
cd Agrovaa
```

### 3. Install Dependencies

```bash
npm install
```

### 4. Configure Environment Variables

```powershell
Copy-Item .env.example .env
```

Configure the required environment variables in the local `.env` file.

Guest mode and deterministic parser/calculator functionality are designed to work with empty API keys.

Never commit your `.env` file or expose API secrets publicly.

### 5. Typecheck and Build

```bash
npm run typecheck
npm run build
```

### 6. Run Tests

```bash
npm test
```

### 7. Evaluate the Multilingual Parser

```bash
npm run eval:parser
```

This evaluates the parser using 36 Telugu, Hindi, English, and mixed-language fixtures.

### 8. Start the Backend

```bash
npm run dev:server
```

Backend URL:

`http://localhost:4000`

### 9. Start the Frontend

Open another terminal:

```bash
npm run dev:client
```

Frontend URL:

`http://localhost:5173`

## 🔗 Main API Endpoints

The backend provides API functionality for agricultural market information, MSP references, assistant interactions, and transaction calculations.

Refer to the backend implementation and deployment documentation for the exact available routes and request formats.

## 🌍 Target Beneficiaries

- Small and marginal farmers.
- Farmers selling agricultural produce in local mandis.
- Rural agricultural communities.
- Farmers who prefer regional-language interaction.
- Farmers who need help comparing trader offers.
- Farmers who want transparent crop transaction calculations.

## 🔮 Future Enhancements

- Expand support for Indian regional languages.
- Improve voice recognition for regional accents and mixed-language speech.
- Expand agricultural commodity and mandi coverage.
- Improve offline functionality for low-connectivity areas.
- Integrate additional verified government agricultural information sources.
- Enhance agricultural price-history analysis.
- Improve accessibility for low-end Android devices.

## ⚠️ Important Disclaimer

AGROVIA is an informational agricultural market assistance platform. Market prices may be delayed, cached, stale, or unavailable depending on the source.

Minimum Support Price (MSP) is presented as a Government of India reference/procurement price and is not a guaranteed local selling price.

Price comparisons are informational and do not guarantee a particular selling outcome. Farmers should verify local market conditions before making selling decisions.

## 👨‍💻 Project Information

**Project:** AGROVIA  
**Category:** AI for Agriculture  
**Focus:** Agricultural Market Intelligence  
**Primary Users:** Indian Farmers  
**Languages:** Telugu, Hindi, English  
**Tagline:** Every Farmer's Voice. Every Fair Price.

## 📌 GitHub Repository

https://github.com/ranjithkumar1437/Agrovaa

**Making agricultural market information easier to discover, understand, and access through AI. 🇮🇳**