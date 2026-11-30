# Build BakiBahi – A Voice-First Intelligent Ledger for India's Small Businesses

Act as a senior product engineer, AI architect, UX researcher and full-stack developer. Build a functional, mobile-first application called **BakiBahi**, a multilingual, voice-first business management and digital ledger platform designed specifically for small kirana shopkeepers, neighbourhood vendors and wholesale mandi traders in Tier 2 and Tier 3 Indian cities.

This is not a conventional POS application with an added microphone button. Voice must be the primary interaction method, and the entire product must be designed around the realities of a busy Indian retail environment.

## 1. The problem we are solving

Small shopkeepers frequently lose money because they cannot maintain accurate records of customer credit (udhaar), repayments, inventory movements and pending transactions during peak business hours.

Their hands are occupied weighing products, packing groceries, handling cash and serving multiple customers simultaneously. Maintaining paper-based khata registers or navigating traditional POS applications becomes impractical.

Build a solution that allows shopkeepers to record business transactions through natural speech without interrupting their workflow.

The product should support:
- Natural Hinglish and regional-language conversations.
- Multiple transactions within a single spoken sentence.
- Contextual understanding of customers, products, amounts and quantities.
- Credit and repayment reconciliation.
- Real-time inventory updates.
- Voice-based business summaries and reminders.

## 2. Target users

Primary users:
- Kirana shop owners.
- Vegetable and fruit vendors.
- Wholesale market traders.
- Small neighbourhood grocery businesses.

Assume users may have limited digital literacy and may not be comfortable navigating complicated software.

Design for one-handed operation, minimal typing, large touch targets, simple navigation and clear visual feedback.

## 3. Core feature: Voice Khata

Create a prominent voice interaction interface.

The shopkeeper should be able to speak naturally, for example:

"Raju ko 300 rupaye ka udhaar likh do."

"Sharma ji ne 500 rupaye wapas diye."

"Kal ka 200 bhi adjust kar dena."

"Raju ka total kitna baki hai?"

The application should:

1. Capture the spoken input.
2. Interpret the intent.
3. Extract customer name, transaction amount, transaction type and relevant context.
4. Identify whether the transaction is new credit, repayment or balance adjustment.
5. Generate a structured transaction.
6. Update the customer's ledger.
7. Confirm the action through a concise voice response.

Support multiple actions in one utterance.

Example:

"Raju ko 300 ka udhaar, Suman ne 200 cash diye aur 5 kilo chini ka stock add karo."

The system should identify three independent operations and process them correctly.

Never silently guess an ambiguous customer identity, amount or transaction type. Ask for clarification before committing uncertain financial transactions.

## 4. Intelligent customer ledger

Create a dedicated customer management and khata section.

Each customer should have:
- Customer name.
- Phone number (optional).
- Total credit.
- Total repayments.
- Current outstanding balance.
- Complete transaction history.
- Last transaction date.
- Payment status.

Provide:
- Searchable customer records.
- Individual customer ledger pages.
- Outstanding credit summaries.
- Overdue payment identification.
- Payment reminders.
- Transaction correction and reversal functionality.

Example voice queries:

"Raju ka kitna udhaar baki hai?"

"Is mahine sabse zyada baki kis customer ka hai?"

"Jinke 1000 rupaye se zyada udhaar hain unki list dikhao."

Display all amounts in INR.

## 5. Intelligent inventory management

Create an inventory system that can be controlled through natural speech.

Example commands:

"Aaj 20 kilo aloo aaya."

"5 packet Maggi bik gaya."

"Chini ka stock khatam ho raha hai."

"Kitna chawal baki hai?"

The system should:
- Add incoming stock.
- Record stock reductions.
- Track product quantities.
- Calculate available stock.
- Identify low-stock products.
- Identify out-of-stock products.
- Maintain stock movement history.
- Generate restocking suggestions based on available transaction history.

Support different units such as kilograms, grams, litres, packets, pieces and boxes.

Do not confuse purchase quantities with sales quantities.

## 6. Intelligent reconciliation engine

This is a key differentiating feature.

Build a business reconciliation layer that connects customer credit, repayments and inventory transactions.

It should:
- Detect potentially duplicated transactions.
- Flag unusually large credit entries.
- Identify missing or inconsistent transaction details.
- Highlight customers with increasing outstanding balances.
- Identify products that repeatedly go out of stock.
- Generate daily business summaries.

Do not invent missing financial information or claim to calculate actual profit without sufficient purchase-cost and sales-price data.

Every financial insight must be traceable to recorded transactions.

## 7. Multilingual voice experience

The application should support:
- Hindi.
- Hinglish.
- Bengali.
- English.

Users should be able to switch languages naturally within a sentence.

For example:

"Kal Raju ko 200 taka diyechhilam, aaj aro 100 rupees add koro."

The application must preserve the original transaction meaning rather than translating words literally.

Use Wispr Flow as the voice-first dictation workflow during development and demonstrate its ability to capture natural speech. Do not assume an undocumented Wispr API or direct integration. Keep the speech-input layer modular so a supported speech recognition provider can be connected separately.

## 8. Application interface

Build a polished, mobile-first dashboard with the following sections:

**Dashboard**
- Today's sales and recorded transactions.
- Total outstanding udhaar.
- Total repayments.
- Low-stock alerts.
- Pending customer payments.
- Quick voice-entry interface.

**Voice Assistant**
- Large microphone interaction area.
- Listening and processing indicators.
- Live transcription.
- Extracted transaction preview.
- Confirm, edit and cancel actions.
- Voice-based confirmation.

**Khata**
- Customer list.
- Outstanding balances.
- Individual transaction histories.
- Search and filtering.

**Inventory**
- Product catalogue.
- Current stock.
- Low-stock alerts.
- Stock movement history.

**Insights**
- Daily transaction summary.
- Outstanding credit breakdown.
- Repayment trends.
- Inventory alerts.
- Downloadable reports.

**Settings**
- Language selection.
- Currency and business details.
- Voice preferences.
- Data backup and export.

## 9. Technical architecture

Build a modular and scalable architecture.

Suggested stack:
- Frontend: React, TypeScript and Tailwind CSS.
- Backend: Python FastAPI.
- Database: PostgreSQL or Supabase.
- AI layer: An LLM capable of structured intent extraction and multilingual interpretation.
- Voice layer: Browser-supported speech input or a compatible speech recognition provider.
- Charts: Recharts.

Implement a structured transaction schema containing:
- Transaction ID.
- Business ID.
- Customer ID, when applicable.
- Product ID, when applicable.
- Transaction category.
- Amount.
- Quantity.
- Unit.
- Payment method.
- Timestamp.
- Original spoken transcript.
- Parsed transaction details.
- Confirmation status.

Separate speech interpretation from business logic. Use deterministic validation for balances, stock quantities and financial calculations.

Implement transaction history, audit logs and reversible operations.

## 10. UI/UX design philosophy

The interface should feel like a practical business tool, not a flashy AI experiment.

Design requirements:
- Mobile-first responsive layout.
- Clean, modern dashboard.
- Large typography.
- High contrast.
- Minimal navigation complexity.
- Clear transaction status indicators.
- Subtle animations.
- Accessible controls.
- Professional typography.
- No unnecessary gradients, excessive glassmorphism or decorative AI imagery.

Use a warm, trustworthy visual identity suitable for Indian small-business owners.

The microphone interaction should be the visual centre of the application.

## 11. Demonstration scenario

Build a complete working demonstration around a fictional neighbourhood kirana shop.

The demo should follow this sequence:

1. The shopkeeper opens the application.
2. The shopkeeper speaks naturally in Hinglish or Bengali.
3. The application extracts multiple transactions.
4. The shopkeeper confirms the extracted details.
5. The customer's outstanding balance updates.
6. The inventory reflects the incoming stock and sales.
7. The shopkeeper asks for Raju's outstanding balance.
8. The application retrieves and speaks the correct amount.
9. The dashboard displays updated business information.
10. The application generates an end-of-day summary.

Include realistic sample customers, products and transactions to demonstrate the application. Clearly distinguish demo data from actual transactions.

## 12. Important implementation constraints

- Build functional workflows, not merely static UI screens.
- Do not create fake buttons or non-functional interactions.
- Never silently commit uncertain financial transactions.
- Prevent duplicate transaction creation.
- Ensure customer balances and inventory quantities remain mathematically consistent.
- Preserve original voice transcripts for auditability.
- Include loading, error, success and empty states.
- Make the application usable even when the voice service is unavailable by providing a manual fallback.
- Keep the architecture modular for future offline-first functionality.

## 13. Final objective

The final application should demonstrate that a shopkeeper can manage customer credit, repayments and inventory without stopping their normal business activities to write in a ledger or navigate a complicated POS application.

The product must demonstrate a complete voice-to-action workflow, not just speech-to-text conversion.

Prioritise reliability, contextual understanding, financial accuracy, regional-language usability and speed.

Build the application incrementally, starting with the core voice transaction workflow, followed by the customer ledger, inventory and reconciliation dashboard.

Before finishing, test the complete demonstration scenario and ensure all transaction calculations are correct.

---

## Current Implementation & Deployment Status

- **Backend & Database:** Implemented with Python 3.14, FastAPI, Uvicorn, and SQLite (`backend/main.py`, `backend/database.py`, `backend/nlp_engine.py`, `backend/reconciliation.py`, `backend/wispr_flow.py`). Managed with `uv` (`pyproject.toml`, `uv.lock`).
- **Frontend:** Implemented with React 18, TypeScript, Vite, Tailwind CSS, Recharts, Web Speech API, and Web Audio API (`frontend/src/`), compiled into `frontend/dist` and served by FastAPI on a single port (`8000`).
- **Voice & Phone Remote:** Supports Hinglish, Benglish, Hindi (Devanagari), Indian English, and Tanglish with hands-free auto-commit (`POST /api/voice/auto-commit`) and live phone-to-counter sync (`/api/phone/event`).
- **Containerization:** Dockerized via multi-stage [Dockerfile](Dockerfile) and [compose.yaml](compose.yaml) with persistent SQLite storage (`/app/data/bakibahi.db` via `DB_PATH`). See [README.md](README.md), [ARCHITECTURE.md](ARCHITECTURE.md), and [DEMO_GUIDE.md](DEMO_GUIDE.md) for full details.