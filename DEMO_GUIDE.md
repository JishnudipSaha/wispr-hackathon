# BakiBahi (बाक़ीबही) — Demonstration & Presentation Guide

This guide is designed for hackathon evaluators, product judges, and developers demonstrating **BakiBahi**. It walks through the complete end-to-end user journey of a small Indian kirana storekeeper.

---

## 🏬 Demo Persona: Radhey Shyam Gupta
- **Store:** Gupta General & Kirana Store
- **Location:** Dashashwamedh Ghat Road, Varanasi, Uttar Pradesh
- **Setting:** Counter is crowded; hands are occupied weighing potatoes, packing sugar, and handing cash to customers. Radhey Shyam cannot stop to type or write in a paper register.

---

## 🚀 How to Launch the Demo

### Option 1: Docker Compose (Recommended)
```powershell
docker compose up --build -d
```
Open **`http://localhost:8000`** in your browser.

### Option 2: Local Quick Start (Windows)
Double-click `start.bat` or run:
```powershell
.\start.bat
```
Open **`http://127.0.0.1:8000`** in your browser.

### Option 3: Open on Your Phone (Same Wi-Fi)
When running via Docker (`0.0.0.0:8000`), open **`http://<YOUR_PC_LAN_IP>:8000`** on your phone's browser (allowing TCP port `8000` in Windows Firewall if prompted). Note that mobile browsers typically require HTTPS for live microphone input, while sample phrases, manual input, TTS audio feedback, and counter sync work directly over HTTP.

---

## 📱 Feature Spotlight: Wispr Flow Phone Remote & Hands-Free Auto-Commit
Kirana shopkeepers rarely sit statically in front of a computer screen. They walk around their store carrying sacks, measuring loose spices, and unpacking deliveries.

1. **Tap "Phone Remote"** in the top navigation bar to open the smartphone companion.
2. Notice the **"⚡ Hands-Free Auto-Commit Active"** indicator powered by Wispr Flow.
3. Tap the microphone or click any of the dialect test chips (**Benglish, Hindi, Hinglish, Indian English, Tanglish**).
4. **Watch what happens:**
   - The spoken sentence is transcribed via Wispr Flow.
   - The ledger and inventory are **automatically updated without pressing any confirm button**.
   - The phone speaks back the confirmation in the exact regional vernacular.
   - The counter screen simultaneously syncs and reflects the updated balance in real time!

---

## 📋 The 10-Step Spec Demonstration Scenario

You can run this demo manually using voice/presets, or click the **"Demo Tour"** button in the header to step through the built-in automated walkthrough!

### Step 1: Open the Application
- The shopkeeper opens BakiBahi at the counter.
- **What to Observe:**
  - Clean, high-contrast dashboard with large typography.
  - Shop name (*Gupta General & Kirana Store, Varanasi*), live status indicator, and prominent center microphone.
  - Summary metrics: Total Udhaar Baki, Today's Repayments, Low-Stock items, and Live Activity feed.

### Step 2: Speak Compound Multi-Intent Utterance
- Tap the center microphone button (or select the first test chip) and speak:
  > *"Raju ko 300 ka udhaar, Suman ne 200 cash diye aur 5 kilo chini ka stock add karo."*
- **What to Observe:**
  - Real-time listening ripple animation.
  - Live transcript appears in the Wispr Flow-style transcription display.
  - System decomposes the single utterance into **3 distinct operations**:
    1. **Credit:** Raju → ₹300
    2. **Repayment:** Suman → ₹200
    3. **Stock-In:** Chini (Sugar) → 5 kg

### Step 3: Inspect Extracted Entities
- **What to Observe:**
  - Confidence rating displayed (e.g. 96%).
  - Each operation card shows its category badge, matched customer/product, amount, and unit.
  - Notice the zero-typing advantage: units (`kg`) and currency values are parsed without manual selection.

### Step 4: Confirm Extracted Details
- Tap **"Confirm & Commit (हिसाब पक्का करें)"**.
- **What to Observe:**
  - Cashier bell chime plays via Web Audio API.
  - Confetti celebration animation triggers.
  - **Spoken Voice Response:** BakiBahi speaks back in natural Hindi/Hinglish:
    > *"Raju ke khate me ₹300 ka udhaar darj kiya. Ab kul baki ₹1,250 hai. Suman se ₹200 jama prapt hua. Baki balance ab ₹150 hai. Chini ka 5.0 kg stock add ho gaya."*

### Step 5: Verify Customer Ledgers
- Navigate to the **"Khata"** tab.
- **What to Observe:**
  - **Raju's Card:** Balance increased from ₹950 to **₹1,250**.
  - **Suman's Card:** Balance decreased from ₹350 to **₹150**.
  - Click on Raju's card to open his full ledger statement. The original voice transcript (*"Raju ko 300 ka udhaar..."*) is visible in the audit trail.

### Step 6: Verify Inventory Updates
- Navigate to the **"Inventory"** tab.
- **What to Observe:**
  - **Chini (Sugar):** Available stock increased from 8 kg to **13 kg**.
  - Movement history records the voice stock-in transaction.

### Step 7: Voice Balance Inquiry
- Customer Raju asks: *"Mera kitna baki hai?"*
- Tap the microphone and speak:
  > *"Raju ka total kitna baki hai?"*
- **What to Observe:**
  - Intent classified as `balance_inquiry`.
  - BakiBahi does not create a transaction; it queries the ledger and immediately speaks:
    > *"Raju ka total baki ab ₹1,250 hai."*

### Step 8: Bengali Multilingual Code-Switching Test
- Tap the microphone and speak:
  > *"Kal Raju ko 200 taka diyechhilam, aaj aro 100 rupees add koro."*
- **What to Observe:**
  - Language detected as **Bengali**.
  - Automatically understands `taka` as INR and binds the second clause (`aaj aro 100 rupees add koro`) to Raju.

### Step 9: Ambiguity & Clarification Test
- Tap the microphone and say:
  > *"Bhai ko udhaar likh do."*
- **What to Observe:**
  - **Clarification Flagged:** BakiBahi refuses to guess missing financial information silently.
  - Warning banner displays: *"Customer name is missing or ambiguous / Credit amount is missing."*
  - Spoken audio asks: *"Bhai ko kitne rupaye ka udhaar likhna hai?"*

### Step 10: End-of-Day Closing Ledger & Spoken Summary
- Navigate to the **"Reconciliation"** tab.
- Tap **"Play Voice Summary"**.
- **What to Observe:**
  - Mathematically verified closing figures: Total Credit Given, Total Cash Repayments, Net Cash Inflow, Active Debtors.
  - Spoken summary plays out loud:
    > *"Namaste Gupta ji! Aaj ka hisaab taiyar hai. Aaj kul ₹2,250 ka udhaar darj hua, aur ₹700 ki cash wasooli hui. Kul 6 grahako ka udhaar baki chal raha hai. Dukaan me 3 cheezon ka stock kam ho raha hai... Aaj ke sabhi hisaab pustak me surakshit darj hain."*
  - Tap **"Download CSV"** to export the closing report.

---

## 💡 Quick Tips for Evaluators
- **Sound Check:** Ensure your speaker/headphone volume is unmuted to hear the text-to-speech audio confirmations and POS chimes.
- **Reset Anytime:** Click the **"Reset Demo"** button in the header at any time to return all customer balances and stock levels to their initial baseline.
