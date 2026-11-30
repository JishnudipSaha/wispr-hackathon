# BakiBahi (बाक़ीबही) — A Voice-First Intelligent Ledger for India's Small Businesses

**BakiBahi** is a multilingual, voice-first digital ledger and inventory management platform designed specifically for kirana shop owners, mandi traders, and neighborhood retailers in Tier 2 and Tier 3 Indian cities.

In a busy retail store where a shopkeeper's hands are occupied weighing potatoes, packing ration, and handing cash to multiple customers, traditional POS systems or paper registers cause lost transactions and errors. With **BakiBahi**, voice is the primary interaction interface: shopkeepers speak naturally in Hinglish, Bengali, Hindi, or English, and the platform interprets intents, parses compound actions, maintains mathematical ledger consistency, updates inventory, and confirms actions with voice speech synthesis.

---

## 🌟 Key Features

### 1. Voice Khata & Intelligent Assistant (Primary Interaction)
- **Powered by Wispr Flow:**
  - Integrated with **Wispr Flow's Voice Interface** for natural conversational speech recognition.
  - **⚡ Hands-Free Auto-Commit Mode:** When enabled, the shopkeeper speaks on their phone or counter mic, and the ledger automatically updates and speaks the confirmation back **without needing to touch or tap any confirmation buttons**!
- **Mobile Phone Voice Remote (`Phone Remote`):**
  - Tap **"Phone Remote"** in the top bar to open the smartphone companion interface.
  - The shopkeeper can walk around anywhere in the store (near potato sacks, oil drums, or grain bins), speak into their phone, and the shop counter ledger automatically updates in real time!
- **Natural Speech & Multi-Intent Parsing:**
  - Handles compound sentences with multiple operations in one spoken utterance:
    > *"Raju ko 300 ka udhaar, Suman ne 200 cash diye aur 5 kilo chini ka stock add karo."*
    - Automatically extracts:
      1. **Credit:** ₹300 added to Raju's ledger
      2. **Repayment:** ₹200 cash received from Suman
      3. **Stock-In:** 5 kg sugar added to inventory
- **Comprehensive Indian Multilingual Dialects:**
  - **Benglish (Bangla + English):** *"Sharma kaku ke 500 taka credit dao ar 2 packet chawal add koro"*
  - **Hindi (Devanagari):** *"राजू को 300 रुपये का उधार लिख दो"*
  - **Hinglish:** *"Raju ko 300 ka udhaar aur 5 kilo chini add karo"*
  - **Indian English:** *"Add 300 rupees credit to Raju, Suman paid 200 cash, and add 5 kg sugar stock"*
  - **Tanglish (Tamil + English):** *"Raju-ku 300 rupees credit podu, Suman 200 cash kuduthanga"*
- **Clarification Dialogue Before Committing:**
  - Never silently guesses ambiguous entities or missing financial amounts.
  - If a shopkeeper says *"Bhai ko udhaar likh do"*, BakiBahi identifies that the customer name and amount are missing and asks: *"Kiske khate me kitne rupaye ka udhaar likhna hai?"*
- **Speech Recognition & Indian Accent TTS Feedback:**
  - Uses browser Web Speech API with Wispr Flow dictation workflow design.
  - Generates spoken voice responses in natural vernacular Hindi/Hinglish/Bengali after every transaction.
  - Authentic cash register bell tones and audio cues.

### 2. Intelligent Customer Ledger (Khata)
- **Complete Customer Directory:** Name, phone, credit limit, total credit, total repaid, outstanding balance.
- **Detailed Khata Ledger:** Audit trail containing debit, credit, running balance, timestamp, and the **original spoken transcript**.
- **WhatsApp Payment Reminders:** One-click pre-filled polite payment reminders formatted in Hindi/English with shop UPI details.
- **Transaction Correction & Reversals:** One-click undo to reverse mistakes with mathematical consistency and audit logs.
- **Voice Queries:**
  - *"Raju ka total kitna baki hai?"* → Instant spoken audio response: *"Raju ka total baki ab ₹1,250 hai."*

### 3. Intelligent Inventory Management
- **Voice-Controlled Inventory:**
  - Stock intake: *"Aaj 20 kilo aloo aaya"*
  - Sales reduction: *"5 packet Maggi bik gaya"*
  - Query: *"Kitna chawal baki hai?"*
- **Unit Support:** Kilograms (kg), Grams (g), Litres (L), Packets, Pieces, Boxes/Petis.
- **Low Stock & Out-of-Stock Alerts:** Safety thresholds for essential items (Chini, Maggi, Amul Milk).
- **Restocking Recommendations:** Suggested reorder quantities based on sales rate and safety buffer.

### 4. Intelligent Reconciliation Engine
- **Automated Anomaly Detection:**
  - Flags potential duplicate transactions (same customer, amount, and type in a short time frame).
  - Flags unusually high credit entries (> ₹1,500).
  - Highlights customers exceeding 75% of their credit limit.
  - Identifies recurring stockouts.
- **Verified Daily Closing Summary:**
  - Deterministically calculates Total Credit Given, Repayments Collected, Net Cash Inflow, and Active Debtors.
  - **Spoken Closing Speech:** Shopkeeper taps one button to hear the end-of-day voice briefing.
  - **Downloadable CSV/Printable Report.**

### 5. Interactive 10-Step Guided Demo Tour
- Built-in guided walkthrough following the exact demonstration scenario from the specification:
  1. Open store session (*Gupta General & Kirana Store, Varanasi*).
  2. Speak compound Hinglish utterance.
  3. Inspect extracted entities and confidence.
  4. Confirm and commit to ledger with audio chime and confetti.
  5. Check Raju & Suman's updated balances.
  6. Verify Chini (Sugar) stock increase (+5 kg).
  7. Voice balance inquiry (*"Raju ka total kitna baki hai?"*).
  8. Voice readout of the balance.
  9. Live dashboard refresh with audit trail.
  10. Generate and play the spoken end-of-day closing summary.

---

## 🛠️ Architecture & Tech Stack

| Layer | Technology | Details |
|---|---|---|
| **Frontend** | React 18, TypeScript, Vite, Tailwind CSS | Mobile-first responsive UI, Lucide icons, Recharts |
| **Backend** | Python 3.14, FastAPI, Uvicorn, Pydantic | RESTful API with SQLite database, unified static serving (`frontend/dist`) |
| **NLP Engine** | Rule-based & regex parser with fuzzy matching | Multi-clause splitting, entity extraction, code-switching (`hinglish`, `benglish`, `hindi`, `english`, `tanglish`) |
| **Voice Layer** | Web Speech API + Web Audio API + `wispr_flow.py` | Live transcription, Indian voice TTS, cashier chimes, optional Wispr Flow cloud key & Phone Remote sync |
| **Database** | SQLite3 (`bakibahi.db`, configurable via `DB_PATH`) | Customers, Products, Transactions, Inventory Logs, Reconciliation Alerts, Daily Summaries |
| **Packaging & Containers** | `uv` (`pyproject.toml`, `uv.lock`), Docker, Docker Compose | Multi-stage `Dockerfile` (`node:22-alpine` + `python:3.14-slim`), non-root runtime, persistent `/app/data` volume |

---

## 🚀 How to Run

### Option 1: Docker Compose (Recommended Full-Stack)
Build and run the unified container in the background (persists SQLite data in the `bakibahi_data` volume):
```powershell
docker compose up --build -d
```
*(After the image is already built, `docker compose up` starts it in the foreground using the existing image. Use `--build` whenever you update code.)*

Or build and run directly with Docker:
```powershell
docker build -t bakibahi:latest .
docker run -d --name bakibahi-app -p 8000:8000 -v bakibahi_data:/app/data bakibahi:latest
```
- **App + API:** **`http://localhost:8000`**
- **Interactive Swagger Docs:** **`http://localhost:8000/docs`**
- **Health Check:** **`http://localhost:8000/api/health`**
- **Environment Config:** Copy [`.env.example`](.env.example) to `.env` to customize `PORT`, `WISPR_FLOW_API_URL`, or `WISPR_FLOW_API_KEY`.

### Option 2: Opening on Your Phone (Same Wi-Fi Network)
Because the Docker container binds to `0.0.0.0:8000` and `compose.yaml` publishes port `8000`:
1. Find your PC's Wi-Fi IPv4 address (`ipconfig` on Windows, e.g. `192.168.0.104`).
2. Open **`http://<YOUR_PC_IP>:8000`** in your phone's browser.
3. If the page times out, allow **TCP port 8000** in Windows Defender Firewall (or switch your Wi-Fi network profile to **Private**).
4. **Mobile Mic Note:** Mobile browsers usually require a secure origin (`https://` or `localhost`) for live microphone access via Web Speech API. Tapping sample phrases, typing transcripts, TTS voice feedback, and live counter sync all work over plain HTTP; for live phone mic input, use an HTTPS tunnel or enable Chrome's insecure-origin flag on Android.

### Option 3: Local Quick Start (Windows, Without Docker)
Double-click `start.bat` or run:
```powershell
.\start.bat
```
This starts FastAPI and serves the built frontend on **`http://127.0.0.1:8000`**.

### Option 4: Full-Stack Development Mode (Vite Hot-Reload)
Install Python dependencies with `uv sync` (or `pip install -r backend/requirements.txt`) and frontend dependencies with `cd frontend && npm install`, then run:
```powershell
.\start_dev.bat
```
- Frontend (Vite): **`http://localhost:5173`** (proxies `/api` to `127.0.0.1:8000`)
- Backend API (FastAPI): **`http://127.0.0.1:8000`**
- Interactive Swagger Docs: **`http://127.0.0.1:8000/docs`**

---

## ⚙️ Environment Variables

| Variable | Default | Description |
|---|---|---|
| `DB_PATH` | `backend/bakibahi.db` (local) / `/app/data/bakibahi.db` (Docker) | SQLite database file path; parent directories are created automatically |
| `PORT` | `8000` | Host port mapped to container port `8000` in `compose.yaml` |
| `WISPR_FLOW_API_URL` | `https://api.wisprflow.ai/v1` | Optional Wispr Flow API base URL |
| `WISPR_FLOW_API_KEY` | *(empty)* | Optional API key for cloud Wispr Flow transcription; falls back to local/browser dictation when unset |

---

## 📁 Project Structure

```text
wispr-hackathon/
├── backend/
│   ├── main.py              # FastAPI endpoints & unified static serving of frontend/dist
│   ├── database.py          # SQLite schema, seed data, configurable DB_PATH
│   ├── models.py            # Pydantic request/response schemas
│   ├── nlp_engine.py        # Multilingual compound-utterance parser & clarification gatekeeper
│   ├── reconciliation.py    # Duplicate/outlier checks & daily closing summary math
│   ├── wispr_flow.py        # Wispr Flow config & in-memory Phone Remote event sync
│   └── requirements.txt     # Python dependencies (mirror of pyproject.toml)
├── frontend/
│   ├── src/                 # React 18 + TypeScript + Tailwind UI, Web Speech & Web Audio utils
│   └── dist/                # Production Vite bundle served by FastAPI
├── Dockerfile               # Multi-stage build (Node 22 Alpine + Python 3.14 Slim + uv)
├── compose.yaml             # Single-service Compose setup with persistent bakibahi_data volume
├── .dockerignore            # Excludes .venv, node_modules, local DBs, and caches from build context
├── .env.example             # Sample environment configuration
├── pyproject.toml           # Python 3.14 project metadata & dependencies
├── uv.lock                  # Locked Python dependency graph
├── ARCHITECTURE.md          # Detailed technical architecture & invariants
├── DEMO_GUIDE.md            # Step-by-step hackathon demonstration walkthrough
└── PROJECT.md               # Original product specification & implementation status
```

---

## 🎙️ Sample Spoken Sentences to Try

| Scenario | Language | Spoken Utterance |
|---|---|---|
| **Compound Action** | Hinglish | *"Raju ko 300 ka udhaar, Suman ne 200 cash diye aur 5 kilo chini ka stock add karo."* |
| **Credit Entry** | Hinglish | *"Sharma ji ne 600 rupaye ka udhaar samaan liya hai."* |
| **Repayment** | Hinglish | *"Verma uncle ne 500 rupaye wapas diye."* |
| **Bengali Code-Switch** | Bengali | *"Kal Raju ko 200 taka diyechhilam, aaj aro 100 rupees add koro."* |
| **Balance Query** | Hinglish | *"Raju ka total kitna baki hai?"* |
| **Inventory Movement** | Hinglish | *"Aaj 20 kilo aloo aaya aur 5 packet Maggi bik gaya."* |
| **Clarification Test** | Hinglish | *"Bhai ko udhaar likh do."* *(Triggers clarification prompt)* |

---

## 📱 Mobile-First Indian Kirana UX Design
- Warm, trustworthy visual identity styled for small retail businesses.
- Large touch targets for one-handed operation behind the counter.
- Prominent glowing center microphone button with animated ripple indicators.
- High contrast numbers with Indian comma formatting (`₹1,250`) and Devanagari labels.
- Zero fake buttons: every single action, reversal, export, and query is 100% functional.
