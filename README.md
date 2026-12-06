# MorphUI — WebMorph: Interfaces That Reconfigure Around User Intent

**Tagline:** *Your workspace, reshaped around your intent.*  
**Hackathon:** SNH'26 — Build. Break. Innovate. (Web Development Track)

MorphUI is an AI-powered, intent-driven enterprise fintech analytics workspace that dynamically selects, prioritizes, rearranges, hides, and configures real React components around a user's natural-language objective, workflow stage, device viewport, and personal overrides.

> **Simulation Notice:** All transactions, customers, gateways, and revenue metrics in MorphUI are **synthetic simulated telemetry** generated deterministically for demonstration. No live payments, refunds, or gateway routing changes are executed.

---

## Problem & Solution

### The Problem
- **Static SaaS & Fintech Dashboards:** Traditional dashboards force operators to manually hunt through nested tabs, reconfigure filters, and scan cluttered charts regardless of whether they are investigating an urgent payment outage, comparing regional revenue, or compiling a monthly report.
- **Passive AI Overlays:** Most "AI-powered" dashboards merely bolt a chatbot onto a fixed layout instead of adapting the interface itself.
- **Cross-Device Friction:** Standard responsive grids only stack widgets by screen width without reprioritizing task-critical actions on tablet or mobile.

### The MorphUI Solution
- **True Dynamic UI Reconfiguration:** Instead of replying with text walls, MorphUI translates natural-language intent into a **validated JSON UI configuration** that restructures the actual React component hierarchy, grid spans, navigation focus, and live data filters.
- **Safe Component Registry (Zero Arbitrary AI Code):** AI never emits HTML, JSX, or JavaScript. Every layout is validated on both server and client against a strict **16-widget Zod component allowlist**, dropping unknown components and stripping invalid props.
- **Explainable & User-Controlled:** Every layout morph displays a grounded **"Why UI Changed"** breakdown, while user **Pins**, **Hide/Restore**, **Drag-and-Drop Reorder**, **Resize**, **Manual Mode**, **Undo**, and **Saved Layouts** always take precedence over AI suggestions.
- **Zero-Config Judge Readiness:** Works immediately after cloning with an **automatic in-memory MongoDB** (`USE_IN_MEMORY_DB=true`) and **Deterministic Demo AI fallback** if no external MongoDB or `GEMINI_API_KEY` is configured—while upgrading seamlessly to live **Google Gemini (`gemini-2.5-flash`)** and **MongoDB Atlas** when env vars are provided.

---

## Quick Start for Judges (Zero-Config Local Run)

**Prerequisites:** Node.js `v18+` (tested on `v22.16.0`) and npm.  
*No external MongoDB installation or Gemini API key is required to run and test the full app.*

### 1. Clone the repository
```bash
git clone https://github.com/Shashi0103/WebMorph.git
cd WebMorph
```

### 2. Install dependencies
```bash
npm run install:all
```
*(Or run `npm --prefix backend install` and `npm --prefix frontend install` separately.)*

### 3. *(Optional)* Configure `.env` for Live Gemini AI or External MongoDB
If you skip this step, MorphUI runs automatically in **Deterministic Demo AI Mode** with an **in-memory MongoDB** pre-seeded on startup.

To enable live Google Gemini intent planning, copy `.env.example` to `backend/.env` and add your key:
```bash
cp .env.example backend/.env
```
Edit `backend/.env`:
```env
GEMINI_API_KEY=your_google_gemini_api_key_here
```

### 4. Start Backend & Frontend (2 Terminals)

**Terminal 1 — Backend API (`http://localhost:5000`):**
```bash
npm --prefix backend run dev
```

**Terminal 2 — Frontend App (`http://localhost:5173`):**
```bash
npm --prefix frontend run dev
```

### 5. Open & Sign In
Open **http://localhost:5173/** in your browser and click the **Analyst** quick-demo button on the login screen (or enter credentials manually):

| Role | Email | Password | Permissions |
|---|---|---|---|
| **Analyst** | `analyst@morphui.dev` | `DemoPass123!` | Full adaptive workspace, workflows, layout save/restore |
| **Admin** | `admin@morphui.dev` | `AdminPass123!` | Full access + admin dataset reseed in Settings |
| **Viewer** | `viewer@morphui.dev` | `ViewerPass123!` | Read-only analytics & adaptive exploration |

---

## Judge Demo Walkthrough (Try These Prompts)

Once signed in on **http://localhost:5173/**, enter or click these prompts in the **Intent Command Bar**:

1. **`"Investigate today's failed transactions and identify the top three failure reasons"`**
   - Morphs into **Investigation Mode**: prioritizes `FailedTransactionsCard`, `GatewayPerformanceCard` (flagging Braintree), `FailureAnalyticsChart`, `RootCausePanel`, `ResolutionPanel`, and a filtered `TransactionTable` + a **6-stage interactive Workflow**.
   - Click **Why UI Changed** to inspect the grounded AI reasoning, click any failed row to open the **Transaction Telemetry Drawer**, and click **Complete & Next Stage** to watch the layout adapt across workflow stages.
2. **Pin & Override Test:**
   - Click the **Pin** icon on any widget, then enter **`"Compare revenue across regions this month"`** → morphs into **Comparison Mode** (`RegionalSalesChart`, `RevenueTrendChart`, `FilterPanel`) while keeping your pinned widget intact (`User Preferences Applied` badge).
   - Click **Undo** to revert to the previous layout, or **Save Layout** to store and restore it later from **Saved Layouts**.
3. **`"Find customers who have not purchased in 30 days"`**
   - Filters and surfaces the inactive customer retention cohort (`CustomerList` + `CustomerInsightsCard`).
4. **`"Show payment gateway performance and identify the least reliable gateway"`**
   - Benchmarks Stripe, Adyen, PayPal, Checkout.com, and Braintree, identifying Braintree as least reliable.
5. **`"Prepare a monthly revenue report"`**
   - Switches to **Reporting Mode** with `ReportPreview` and live **CSV / JSON export** buttons.
6. **`"Monitor transactions with unusually high failure rates"`**
   - Switches to **Monitoring Mode** with live failure alerts and `ActivityTimeline`.

---

## Architecture & Tech Stack

```
Natural-Language Prompt + Viewport Context
        │
        ▼
  intentService (Google Gemini 2.5 Flash JSON / Deterministic Demo Fallback)
        │
        ▼
  componentRegistryService (16-Widget Allowlist + Zod Prop Sanitization)
        │
        ▼
  layoutPlannerService + adaptationService (5 Modes, Workflow Stage, Pins, Mobile/Tablet/Desktop Rules)
        │
        ▼
  DynamicWorkspaceRenderer (Safe React Grid + Explainable "Why UI Changed" + Socket.IO Sync)
```

### Technology Stack
- **Frontend:** React 19, TypeScript, Vite 6, Tailwind CSS 3, Redux Toolkit, React Router 7, Recharts, Framer Motion, Lucide React, Socket.IO Client, Zod
- **Backend:** Node.js, Express 5, TypeScript, Mongoose (MongoDB), JWT (`jsonwebtoken`), `bcryptjs`, Google Gemini SDK (`@google/genai`), Socket.IO, Zod, Helmet
- **Testing:** Vitest, Supertest, React Testing Library (`jsdom`), `mongodb-memory-server`

### Repository Structure
```
WebMorph/
├── .env.example             # Environment variable template (no real secrets)
├── package.json             # Monorepo scripts (install:all, build, test)
├── backend/
│   └── src/
│       ├── config/          # Environment loader & MongoDB/in-memory connector
│       ├── controllers/     # Auth, Intent/Layout, Analytics, Workflow/History
│       ├── middleware/      # JWT auth, RBAC role guards, Zod error handler
│       ├── models/          # User, SavedLayout, Workflow, IntentHistory, Transaction, Customer, Feedback
│       ├── routes/          # Express /api router
│       ├── seed/            # 156 synthetic transactions, 36 customers, 3 demo users
│       ├── services/        # intent, layoutPlanner, componentRegistry, adaptation, workflow, analytics, preference
│       ├── utils/           # Socket.IO workspace emitter
│       ├── validators/      # Zod request schemas
│       └── tests/           # Vitest + Supertest suite (13 tests)
└── frontend/
    └── src/
        ├── components/      # AppShell, IntentCommandBar, TransformationBanner, Safe Registry, 16 Widgets
        ├── hooks/           # Viewport & theme/accessibility sync
        ├── pages/           # Auth, Dashboard, Transactions, Customers, Analytics, Reports, History, Saved Layouts, Preferences, Settings
        ├── services/        # API fetch client & Socket.IO client
        ├── store/           # Redux Toolkit slices (auth, workspace, analytics)
        └── test/            # Vitest + React Testing Library suite (4 tests)
```

---

## Environment Variables

| Variable | Description | Default |
|---|---|---|
| `PORT` | Backend HTTP port | `5000` |
| `FRONTEND_URL` | Allowed CORS origin | `http://localhost:5173` |
| `MONGODB_URI` | MongoDB or MongoDB Atlas connection string | `mongodb://localhost:27017/morphui` |
| `USE_IN_MEMORY_DB` | Auto-start in-memory MongoDB if external MongoDB is unreachable | `true` |
| `JWT_SECRET` | Secret key for signing JWT tokens | *(dev fallback provided; set strong value in prod)* |
| `GEMINI_API_KEY` | Optional Google Gemini API key (server-side only). Leave blank for Demo AI Mode | `""` |
| `GEMINI_MODEL` | Gemini model ID | `gemini-2.5-flash` |
| `VITE_API_URL` | Frontend API base URL | `/api` (proxied in Vite dev) |
| `VITE_SOCKET_URL` | Frontend Socket.IO URL | `http://localhost:5000` |

---

## Testing & Production Build

```bash
# Run all backend & frontend tests (17 tests total)
npm test

# Build backend TypeScript & frontend Vite bundle
npm run build
```

---

## Deployment Guide

- **Database (MongoDB Atlas):** Provision a cluster, whitelist Render outbound IPs, and set `MONGODB_URI` with `USE_IN_MEMORY_DB=false`.
- **Backend (Render):** Deploy `/backend` as a Web Service (`npm install && npm run build`, start `npm start`) with `PORT`, `MONGODB_URI`, `JWT_SECRET`, `FRONTEND_URL`, and optional `GEMINI_API_KEY`.
- **Frontend (Vercel):** Deploy `/frontend` (Vite preset, `npm run build`, output `dist`) with `VITE_API_URL` and `VITE_SOCKET_URL`.
