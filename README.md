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
| **Backend** | Python FastAPI, Uvicorn, Pydantic | RESTful API with SQLite database, unified static serving |
| **NLP Engine** | Rule-based & regex parser with fuzzy matching | Multi-clause splitting, entity extraction, code-switching |
| **Voice Layer** | Web Speech API (Recognition + Synthesis) + Web Audio API | Live transcription, Indian voice TTS, cashier sound effects |
| **Database** | SQLite3 (`bakibahi.db`) | Customers, Products, Transactions, Inventory Logs, Alerts |

---

## 🚀 How to Run

### Quick Start (Single Command)
Double-click `start.bat` or run:
```powershell
.\start.bat
```
This starts the backend and serves the frontend on:
👉 **`http://127.0.0.1:8000`**

### Full-Stack Development Mode (Vite Hot-Reload)
Run:
```powershell
.\start_dev.bat
```
- Frontend (Vite): **`http://localhost:5173`**
- Backend API (FastAPI): **`http://127.0.0.1:8000`**
- Interactive Swagger Docs: **`http://127.0.0.1:8000/docs`**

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
