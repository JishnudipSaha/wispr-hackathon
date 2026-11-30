# BakiBahi (बाक़ीबही) — Technical Architecture

This document provides a deep dive into the engineering, multilingual NLP pipeline, reconciliation invariants, and design architecture of **BakiBahi**, a voice-first business management and digital ledger platform tailored for small Indian retail businesses.

---

## 1. High-Level Architecture Overview

BakiBahi is designed around a **Voice-First, Deterministic-Execution** paradigm. Natural speech is converted into structured, verifiable transactions through an intelligent parsing pipeline, while financial calculations, inventory tallies, and audit logs are governed by strict mathematical invariants.

```
┌────────────────────────────────────────────────────────────────────────┐
│                        SHOPKEEPER (SPEECH INPUT)                       │
│  "Raju ko 300 ka udhaar, Suman ne 200 cash diye aur 5 kilo chini add" │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │ Web Speech API / Phone Remote / Wispr Flow
                                    ▼
┌────────────────────────────────────────────────────────────────────────┐
│                        FRONTEND (REACT + TS)                           │
│  - Voice Assistant Modal & Phone Remote Companion (`PhoneCompanion`)   │
│  - Real-time Transcription, Audio Chimes (Web Audio) & TTS Feedback    │
│  - Live Counter Polling (`GET /api/phone/event/{session_id}`)          │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │ POST /api/voice/auto-commit
                                    │ (or POST /api/transactions/commit)
                                    ▼
┌────────────────────────────────────────────────────────────────────────┐
│                 MULTILINGUAL NLP & WISPR FLOW LAYER                    │
│  1. Language Detection (Hinglish, Benglish, Hindi, English, Tanglish)  │
│  2. Compound Conjunction Splitting (aur, ebong, ar, and, then, commas) │
│  3. Intent Classifier (Credit, Repay, Stock In/Out, Balance Inquiry)   │
│  4. Fuzzy Entity Matcher (Customers, Products, Numbers, Units)         │
│  5. Contextual State Inheritance (Carrying entities across clauses)   │
│  6. Clarification Gatekeeper (Guards against ambiguous transactions)   │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │ Structured Parsed Operations
                                    ▼
┌────────────────────────────────────────────────────────────────────────┐
│                   DETERMINISTIC RECONCILIATION & DB                    │
│  - Atomic Multi-Table Commit (Customers + Inventory + Transactions)   │
│  - Anomaly Scanner (Duplicates, High Credit, Credit Limit, Stockouts)  │
│  - Reversible Operations & Original Voice Transcript Audit Trail       │
│  - SQLite Persistence (`DB_PATH`, `/app/data/bakibahi.db` in Docker)   │
└────────────────────────────────────────────────────────────────────────┘
```

---

## 2. The Multilingual Voice & NLP Engine (`nlp_engine.py`)

### 2.1 Multi-Clause Decomposition
Small shopkeepers speak in run-on sentences combining multiple business operations into a single breath during busy counter hours:
> *"Raju ko 300 ka udhaar, Suman ne 200 cash diye aur 5 kilo chini ka stock add karo."*

The engine uses a deterministic conjunction tokenizer matching:
- **Hindi / Hinglish:** `aur`, `tatha`, `phir`, `iske baad`, `,`
- **Bengali:** `ebong`, `aar`, `tarpore`, `ar`
- **English:** `and`, `then`, `plus`, `;`

### 2.2 Intent Classification
Each decomposed segment is categorized into one of six atomic intents:
| Intent | Triggers / Keywords | Target Entity |
|---|---|---|
| `credit` | *udhaar*, *baki*, *baaki*, *likh do*, *dhare*, *credit* | Customer Ledger Debit |
| `repayment` | *wapas*, *ferot*, *jama*, *shodh*, *cash diye*, *chukaya*, *paid* | Customer Ledger Credit |
| `stock_in` | *stock add*, *aaya*, *elo*, *maal aaya*, *stock barhao*, *restock* | Product Inventory (+) |
| `stock_out` | *bik gaya*, *bikri holo*, *becha*, *sale hua*, *khatam ho raha* | Product Inventory (-) |
| `balance_inquiry` | *kitna baki*, *koto baki*, *balance kitna*, *total kitna* | Customer Ledger Query |
| `adjustment` | *adjust kar dena*, *adjust koro*, *hisaab thik koro* | Customer Ledger Correction |

### 2.3 Contextual Entity Inheritance
When users switch languages or omit subjects across clauses:
> *"Kal Raju ko 200 taka diyechhilam, aaj aro 100 rupees add koro."*

Segment 1 introduces customer `Raju`. Segment 2 specifies an additional `100 rupees add koro` without repeating the customer name. The pipeline maintains an in-flight conversation state buffer that automatically binds unassigned operations to the antecedent customer within the same utterance.

### 2.4 The Clarification Gatekeeper
A core directive of BakiBahi is: **Never silently guess an ambiguous customer identity, amount, or transaction type.**
- If amount is missing or `<= 0`: `needs_clarification = True`, prompt = *"Kitna amount darj karna hai?"*
- If customer name is missing or ambiguous for credit/repayment: `needs_clarification = True`, prompt = *"Kiske khate me likhna hai?"*
- If product name is missing for inventory: `needs_clarification = True`, prompt = *"Kaunsa product aaya hai?"*

Financial transactions with unresolved clarification flags are blocked from committing until the user confirms or adjusts the fields.

---

## 3. Data Schema & Invariants (`database.py`)

### 3.1 Entity Relationship Model
```
┌─────────────────────────┐             ┌─────────────────────────┐
│        CUSTOMERS        │             │        PRODUCTS         │
├─────────────────────────┤             ├─────────────────────────┤
│ id (PK)                 │             │ id (PK)                 │
│ name                    │             │ name                    │
│ phone                   │             │ hindi_name              │
│ credit_limit            │             │ category                │
│ total_credit            │             │ stock_quantity          │
│ total_repaid            │             │ unit (kg, L, pkt, etc.) │
│ current_balance         │             │ min_stock_threshold     │
│ status (active/overdue) │             │ purchase_price          │
│ last_transaction_at     │             │ selling_price           │
└───────────┬─────────────┘             └────────────┬────────────┘
            │                                        │
            │ 1:N                                    │ 1:N
            ▼                                        ▼
┌─────────────────────────────────────────────────────────────────┐
│                          TRANSACTIONS                           │
├─────────────────────────────────────────────────────────────────┤
│ id (PK)                                                         │
│ business_id                                                     │
│ customer_id (FK -> customers.id, nullable)                      │
│ customer_name                                                   │
│ product_id (FK -> products.id, nullable)                        │
│ product_name                                                    │
│ type (credit / repayment / stock_in / stock_out / adjustment)   │
│ amount                                                          │
│ quantity                                                        │
│ unit                                                            │
│ payment_method (cash / credit / upi)                            │
│ original_transcript (Full spoken input preserved)               │
│ confidence (Float)                                              │
│ status (confirmed / reversed)                                   │
│ created_at / reversed_at                                        │
└─────────────────────────────────────────────────────────────────┘
```

### 3.2 Mathematical Invariants
1. **Balance Non-Negativity Invariant:**
   $$\text{current\_balance} = \text{total\_credit} - \text{total\_repaid} \ge 0$$
   Overpayments automatically transition customer status to `cleared`.
2. **Deterministic Reversibility Invariant:**
   Every transaction can be reversed at any time via `POST /api/transactions/{id}/reverse`. Reversing a transaction performs the exact opposite arithmetic operation on customer balance or product stock, marks the transaction status as `reversed`, and stores an audit timestamp (`reversed_at`).
3. **No Hallucinated Financial Metrics:**
   Profit and loss are not guessed without comprehensive unit cost data. All daily closing summaries are traceable sums of confirmed ledger entries.

---

## 4. Intelligent Reconciliation Engine (`reconciliation.py`)

The reconciliation engine scans active records across 4 dimensions:

1. **Duplicate Detection:**
   - Flags identical transactions (same `customer_id`, exact same `amount`, and same `type`) recorded within a 30-minute window.
2. **High Credit Outlier Detection:**
   - Flags transactions exceeding ₹1,500 or 2.5x the customer's historical average.
3. **Credit Limit Breach Warnings:**
   - Flags accounts with outstanding balance $\ge 75\%$ of credit limit, prompting payment reminders.
4. **Stockout Vulnerability:**
   - Continuously alerts when $\text{stock\_quantity} \le \text{min\_stock\_threshold}$ with intelligent reorder suggestions.

---

## 5. Frontend & Voice UX Architecture

- **React 18 & TypeScript:** Strict typing across all API contracts, components, and state representations.
- **Tailwind CSS & Vernacular Typography:** High-contrast palette designed for bright sunlight and dusty retail environments with large fonts (`Hind`, `Inter`).
- **Web Speech API & Audio Synthesis:**
  - Speech Recognition with continuous interim feedback.
  - Speech Synthesis (TTS) targeted to Indian English (`en-IN`), Hindi (`hi-IN`), or Bengali (`bn-IN`) voices.
  - Web Audio API procedural sound synthesizer (clean sinusoidal mic chimes and harmonic cashier confirmation chords).
- **Dual Server & Unified Serving:**
  - FastAPI mounts `frontend/dist` directly, allowing the entire application to be run on port `8000` with zero configuration, while supporting Vite HMR on port `5173` during active development.

---

## 6. Wispr Flow Integration & Phone Remote Sync (`wispr_flow.py`)

- **Configurable Cloud or Local Mode:**
  - Reads `WISPR_FLOW_API_URL` (default `https://api.wisprflow.ai/v1`) and `WISPR_FLOW_API_KEY` from the environment, with runtime updates via `POST /api/wispr/config` and status checks via `GET /api/wispr/status`.
  - When `WISPR_FLOW_API_KEY` is unset, the app operates seamlessly in local/browser dictation mode without external network dependencies.
- **Hands-Free Auto-Commit (`POST /api/voice/auto-commit`):**
  - Parses the transcript via `process_voice_transcript`, blocks commit if `has_clarifications` is true, and otherwise atomically calls `commit_transactions(...)` and pushes a live event to `phone_live_sessions["default_shop_session"]`.
- **Counter Real-Time Polling:**
  - The counter UI (`App.tsx`) polls `GET /api/phone/event/{session_id}` (and `POST /api/phone/event` pushes events) so transactions triggered from the Phone Remote modal refresh the counter dashboard automatically.

---

## 7. Packaging, Persistence & Containerization

- **Python Packaging (`uv`):**
  - Python `>=3.14` dependencies (`fastapi`, `uvicorn`, `pydantic`, `python-multipart`) are declared in `pyproject.toml` and pinned in `uv.lock` (mirrored in `backend/requirements.txt`).
- **Configurable SQLite Storage (`database.py`):**
  - `DB_PATH` defaults to `backend/bakibahi.db` for local execution and `/app/data/bakibahi.db` inside Docker; `get_connection()` ensures the parent directory exists before opening SQLite.
  - On startup (`init_db()`), missing tables (`shop_settings`, `customers`, `products`, `transactions`, `inventory_logs`, `reconciliation_alerts`, `daily_summaries`) are created and seeded if `customers` is empty.
- **Multi-Stage Docker Build (`Dockerfile` & `compose.yaml`):**
  - **Stage 1 (`node:22-alpine`):** Installs frontend packages (`npm ci`) and builds `frontend/dist` (`npm run build`).
  - **Stage 2 (`python:3.14-slim` + `uv`):** Installs locked production dependencies via `uv sync --frozen --no-dev --no-install-project`, copies `backend/` and `frontend/dist`, runs as non-root `appuser`, exposes `8000` bound to `0.0.0.0`, and runs a `HEALTHCHECK` against `/api/health`.
  - **Compose Persistence:** `compose.yaml` mounts the named volume `bakibahi_data` at `/app/data` so customer ledgers and stock updates persist across container restarts and rebuilds.
