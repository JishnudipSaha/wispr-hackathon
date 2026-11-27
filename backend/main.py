from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from typing import List, Optional, Dict, Any
from datetime import datetime, timezone
import os
import uuid

from database import init_db, get_connection
from models import (
    VoiceProcessRequest, VoiceProcessResponse,
    CommitTransactionRequest, CustomerModel, ProductModel,
    TransactionModel, ReconciliationAlert, DailySummary
)
from nlp_engine import process_voice_transcript
from reconciliation import run_reconciliation_checks, generate_end_of_day_summary
from wispr_flow import (
    get_wispr_flow_status, set_wispr_flow_api_key,
    push_phone_event, get_phone_event
)

app = FastAPI(
    title="BakiBahi API",
    description="Multilingual, voice-first business management and digital ledger platform for Indian Kirana & Small Retailers",
    version="1.0.0"
)

# CORS configuration to allow local Vite frontend access
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("startup")
def startup_event():
    init_db()

@app.get("/api/health")
def health_check():
    return {"status": "ok", "app": "BakiBahi", "timestamp": datetime.now(timezone.utc).isoformat()}

@app.get("/api/shop")
def get_shop_details():
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM shop_settings WHERE id = 'gupta_kirana_001'")
    row = cursor.fetchone()
    conn.close()
    if not row:
        return {
            "id": "gupta_kirana_001",
            "shop_name": "Gupta General & Kirana Store",
            "owner_name": "Radhey Shyam Gupta",
            "city": "Varanasi, UP",
            "currency": "INR",
            "language_preference": "hinglish",
            "phone": "+91 98390 12345",
            "upi_id": "guptastores@upi"
        }
    return dict(row)

@app.get("/api/voice/samples")
def get_voice_samples():
    """
    Realistic voice test utterances for the demo scenario
    """
    return [
        {
            "id": "sample_compound_1",
            "title": "Multi-Intent Compound (Udhaar + Repay + Stock)",
            "language": "Hinglish",
            "transcript": "Raju ko 300 ka udhaar, Suman ne 200 cash diye aur 5 kilo chini ka stock add karo.",
            "description": "Splits into 3 actions: Credit to Raju (₹300), Repayment from Suman (₹200), Stock-in Sugar (+5kg)."
        },
        {
            "id": "sample_credit_1",
            "title": "Single Credit Entry",
            "language": "Hinglish",
            "transcript": "Sharma ji ne 600 rupaye ka udhaar samaan liya hai.",
            "description": "Records ₹600 credit to Sharma ji's khata."
        },
        {
            "id": "sample_repay_1",
            "title": "Single Repayment",
            "language": "Hinglish",
            "transcript": "Verma uncle ne 500 rupaye wapas diye.",
            "description": "Reduces Verma uncle's outstanding balance by ₹500."
        },
        {
            "id": "sample_bengali_1",
            "title": "Benglish (Bangla + English)",
            "language": "Benglish",
            "transcript": "Sharma kaku ke 500 taka credit dao ar 2 packet chawal add koro.",
            "description": "Records ₹500 credit to Sharma ji and adds 2 packets rice stock."
        },
        {
            "id": "sample_hindi_1",
            "title": "Pure Hindi (हिंदी)",
            "language": "Hindi",
            "transcript": "राजू को 300 रुपये का उधार लिख दो",
            "description": "Records ₹300 credit to Raju in Devanagari Hindi script."
        },
        {
            "id": "sample_english_1",
            "title": "Indian English",
            "language": "English",
            "transcript": "Add 300 rupees credit to Raju, Suman paid 200 cash, and add 5 kg sugar stock.",
            "description": "Pure English retail dictation with INR currency and Indian units."
        },
        {
            "id": "sample_tanglish_1",
            "title": "Tanglish (Tamil + English)",
            "language": "Tanglish",
            "transcript": "Raju-ku 300 rupees credit podu, Suman 200 cash kuduthanga.",
            "description": "South Indian vernacular: records Raju credit and Suman cash repayment."
        },
        {
            "id": "sample_inquiry_1",
            "title": "Voice Balance Inquiry",
            "language": "Hinglish",
            "transcript": "Raju ka total kitna baki hai?",
            "description": "Queries customer ledger and returns spoken balance response."
        },
        {
            "id": "sample_stock_1",
            "title": "Inventory Stock In & Out",
            "language": "Hinglish",
            "transcript": "Aaj 20 kilo aloo aaya aur 5 packet Maggi bik gaya.",
            "description": "Increases Potato stock (+20kg) and decrements Maggi noodles (-5 pkts)."
        },
        {
            "id": "sample_ambiguous_1",
            "title": "Clarification Test (Missing Details)",
            "language": "Hinglish",
            "transcript": "Bhai ko udhaar likh do.",
            "description": "Triggers clarification prompt: customer name and amount are missing."
        }
    ]

@app.get("/api/wispr/status")
def get_wispr_status():
    return get_wispr_flow_status()

@app.post("/api/wispr/config")
def config_wispr_api(body: Dict[str, str]):
    api_key = body.get("api_key", "")
    return set_wispr_flow_api_key(api_key)

@app.post("/api/phone/event")
def post_phone_event(body: Dict[str, Any]):
    session_id = body.get("session_id", "default_shop_session")
    return push_phone_event(session_id, body)

@app.get("/api/phone/event/{session_id}")
def read_phone_event(session_id: str):
    event = get_phone_event(session_id)
    return {"event": event}

@app.post("/api/voice/auto-commit")
def auto_commit_voice_input(req: VoiceProcessRequest):
    """
    Hands-Free Wispr Flow Endpoint:
    When a shopkeeper speaks on their phone, this endpoint parses the speech,
    and if unambiguous, automatically applies the updates to the ledger and inventory
    without requiring manual button presses. Returns spoken confirmation audio text.
    """
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT id, name, phone, current_balance FROM customers")
    customers = [dict(r) for r in cursor.fetchall()]
    cursor.execute("SELECT id, name, hindi_name, unit, stock_quantity FROM products")
    products = [dict(r) for r in cursor.fetchall()]
    conn.close()

    # Parse with multilingual NLP
    parsed = process_voice_transcript(req.transcript, customers, products)

    # If clarification required, stop and ask question
    if parsed.has_clarifications:
        return {
            "success": False,
            "auto_committed": False,
            "has_clarifications": True,
            "parsed": parsed,
            "voice_feedback": parsed.combined_voice_response,
            "message": "Clarification required before committing."
        }

    # Otherwise, auto-commit directly to ledger & inventory!
    commit_req = CommitTransactionRequest(
        operations=parsed.operations,
        business_id=req.business_id or "gupta_kirana_001",
        original_transcript=req.transcript
    )
    commit_result = commit_transactions(commit_req)

    # Broadcast event to counter if spoken from phone
    push_phone_event("default_shop_session", {
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "transcript": req.transcript,
        "feedback": commit_result.get("voice_feedback", ""),
        "operations_count": len(parsed.operations)
    })

    return {
        "success": True,
        "auto_committed": True,
        "has_clarifications": False,
        "parsed": parsed,
        "commit_result": commit_result,
        "voice_feedback": commit_result.get("voice_feedback", "")
    }

@app.post("/api/transactions/commit")
def commit_transactions(req: CommitTransactionRequest):
    """
    Atomically commits parsed operations into the customer ledger and inventory.
    Returns committed transactions, updated balances, and confirmed voice readout text.
    """
    conn = get_connection()
    cursor = conn.cursor()
    now = datetime.now(timezone.utc).isoformat()

    committed_records = []
    voice_feedback_messages = []

    for op in req.operations:
        tx_id = f"tx_{uuid.uuid4().hex[:10]}"

        if op.intent == "balance_inquiry":
            # Just read balance
            if op.customer_name:
                cursor.execute("SELECT id, name, current_balance, last_transaction_at FROM customers WHERE LOWER(name) LIKE ?", (f"%{op.customer_name.lower()}%",))
                c_row = cursor.fetchone()
                if c_row:
                    bal = c_row['current_balance']
                    msg = f"{c_row['name']} ka total baki ab ₹{int(bal)} hai."
                    voice_feedback_messages.append(msg)
                    committed_records.append({
                        "id": tx_id,
                        "type": "balance_inquiry",
                        "customer_name": c_row['name'],
                        "amount": bal,
                        "status": "inquiry_answered",
                        "message": msg
                    })
                else:
                    voice_feedback_messages.append(f"{op.customer_name} naam ka grahak register me nahi mila.")
            continue

        if op.intent == "credit":
            # Find or create customer
            cursor.execute("SELECT id, name, current_balance, total_credit FROM customers WHERE LOWER(name) LIKE ?", (f"%{op.customer_name.lower()}%",))
            cust = cursor.fetchone()
            if cust:
                c_id = cust['id']
                c_name = cust['name']
                new_bal = cust['current_balance'] + op.amount
                new_tot = cust['total_credit'] + op.amount
                cursor.execute("""
                UPDATE customers
                SET current_balance = ?, total_credit = ?, last_transaction_at = ?, status = 'active'
                WHERE id = ?
                """, (new_bal, new_tot, now, c_id))
            else:
                c_id = f"cust_{uuid.uuid4().hex[:8]}"
                c_name = op.customer_name or "Unknown Customer"
                new_bal = op.amount
                cursor.execute("""
                INSERT INTO customers (id, name, phone, credit_limit, total_credit, total_repaid, current_balance, last_transaction_at, status, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """, (c_id, c_name, "", 3000.0, op.amount, 0.0, op.amount, now, "active", now))

            # Record transaction
            cursor.execute("""
            INSERT INTO transactions (id, business_id, customer_id, customer_name, product_id, product_name, type, amount, quantity, unit, payment_method, notes, original_transcript, confidence, status, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """, (tx_id, req.business_id, c_id, c_name, None, None, "credit", op.amount, 0.0, None, "credit", "Voice-recorded credit", req.original_transcript, op.confidence, "confirmed", now))

            msg = f"{c_name} ke khate me ₹{int(op.amount)} ka udhaar darj kiya. Ab kul baki ₹{int(new_bal)} hai."
            voice_feedback_messages.append(msg)
            committed_records.append({
                "id": tx_id,
                "type": "credit",
                "customer_name": c_name,
                "amount": op.amount,
                "new_balance": new_bal,
                "created_at": now
            })

        elif op.intent == "repayment":
            cursor.execute("SELECT id, name, current_balance, total_repaid FROM customers WHERE LOWER(name) LIKE ?", (f"%{op.customer_name.lower()}%",))
            cust = cursor.fetchone()
            if cust:
                c_id = cust['id']
                c_name = cust['name']
                new_bal = max(0.0, cust['current_balance'] - op.amount)
                new_repaid = cust['total_repaid'] + op.amount
                new_status = "cleared" if new_bal == 0 else "active"
                cursor.execute("""
                UPDATE customers
                SET current_balance = ?, total_repaid = ?, last_transaction_at = ?, status = ?
                WHERE id = ?
                """, (new_bal, new_repaid, now, new_status, c_id))
            else:
                c_id = f"cust_{uuid.uuid4().hex[:8]}"
                c_name = op.customer_name or "Walk-in Customer"
                new_bal = 0.0
                cursor.execute("""
                INSERT INTO customers (id, name, phone, credit_limit, total_credit, total_repaid, current_balance, last_transaction_at, status, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """, (c_id, c_name, "", 3000.0, 0.0, op.amount, 0.0, now, "cleared", now))

            cursor.execute("""
            INSERT INTO transactions (id, business_id, customer_id, customer_name, product_id, product_name, type, amount, quantity, unit, payment_method, notes, original_transcript, confidence, status, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """, (tx_id, req.business_id, c_id, c_name, None, None, "repayment", op.amount, 0.0, None, "cash", "Voice-recorded repayment", req.original_transcript, op.confidence, "confirmed", now))

            msg = f"{c_name} se ₹{int(op.amount)} jama prapt hua. Baki balance ab ₹{int(new_bal)} hai."
            voice_feedback_messages.append(msg)
            committed_records.append({
                "id": tx_id,
                "type": "repayment",
                "customer_name": c_name,
                "amount": op.amount,
                "new_balance": new_bal,
                "created_at": now
            })

        elif op.intent == "stock_in":
            p_name = op.product_name or "New Product"
            cursor.execute("SELECT id, name, stock_quantity, unit FROM products WHERE LOWER(name) LIKE ? OR id = ?", (f"%{p_name.split()[0].lower()}%", op.product_id or ""))
            prod = cursor.fetchone()
            if prod:
                p_id = prod['id']
                p_name = prod['name']
                prev_qty = prod['stock_quantity']
                new_qty = prev_qty + op.quantity
                cursor.execute("UPDATE products SET stock_quantity = ?, updated_at = ? WHERE id = ?", (new_qty, now, p_id))
            else:
                p_id = f"prod_{uuid.uuid4().hex[:8]}"
                prev_qty = 0.0
                new_qty = op.quantity
                cursor.execute("""
                INSERT INTO products (id, name, hindi_name, category, stock_quantity, unit, min_stock_threshold, purchase_price, selling_price, updated_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """, (p_id, p_name, "", "General", new_qty, op.unit or "kg", 10.0, 0.0, 0.0, now))

            # Inventory Log
            log_id = f"inv_{uuid.uuid4().hex[:8]}"
            cursor.execute("""
            INSERT INTO inventory_logs (id, product_id, product_name, change_quantity, previous_stock, new_stock, reason, transaction_id, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            """, (log_id, p_id, p_name, op.quantity, prev_qty, new_qty, "Voice stock-in", tx_id, now))

            # Transaction entry
            cursor.execute("""
            INSERT INTO transactions (id, business_id, customer_id, customer_name, product_id, product_name, type, amount, quantity, unit, payment_method, notes, original_transcript, confidence, status, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """, (tx_id, req.business_id, None, None, p_id, p_name, "stock_in", 0.0, op.quantity, op.unit, "none", "Stock arrival", req.original_transcript, op.confidence, "confirmed", now))

            msg = f"{p_name} ka {op.quantity} {op.unit or 'unit'} stock add ho gaya. Total ab {new_qty} {op.unit or 'unit'} hai."
            voice_feedback_messages.append(msg)
            committed_records.append({
                "id": tx_id,
                "type": "stock_in",
                "product_name": p_name,
                "quantity": op.quantity,
                "new_stock": new_qty,
                "created_at": now
            })

        elif op.intent == "stock_out":
            p_name = op.product_name or "Product"
            cursor.execute("SELECT id, name, stock_quantity, unit, selling_price FROM products WHERE LOWER(name) LIKE ? OR id = ?", (f"%{p_name.split()[0].lower()}%", op.product_id or ""))
            prod = cursor.fetchone()
            if prod:
                p_id = prod['id']
                p_name = prod['name']
                prev_qty = prod['stock_quantity']
                new_qty = max(0.0, prev_qty - op.quantity)
                cursor.execute("UPDATE products SET stock_quantity = ?, updated_at = ? WHERE id = ?", (new_qty, now, p_id))
            else:
                p_id = f"prod_{uuid.uuid4().hex[:8]}"
                prev_qty = 0.0
                new_qty = 0.0

            log_id = f"inv_{uuid.uuid4().hex[:8]}"
            cursor.execute("""
            INSERT INTO inventory_logs (id, product_id, product_name, change_quantity, previous_stock, new_stock, reason, transaction_id, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            """, (log_id, p_id, p_name, -op.quantity, prev_qty, new_qty, "Voice sale/reduction", tx_id, now))

            cursor.execute("""
            INSERT INTO transactions (id, business_id, customer_id, customer_name, product_id, product_name, type, amount, quantity, unit, payment_method, notes, original_transcript, confidence, status, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """, (tx_id, req.business_id, None, None, p_id, p_name, "stock_out", 0.0, op.quantity, op.unit, "cash", "Voice sale entry", req.original_transcript, op.confidence, "confirmed", now))

            msg = f"{p_name} ka {op.quantity} {op.unit or 'unit'} bik gaya. Baki stock {new_qty} {op.unit or 'unit'} hai."
            voice_feedback_messages.append(msg)
            committed_records.append({
                "id": tx_id,
                "type": "stock_out",
                "product_name": p_name,
                "quantity": op.quantity,
                "new_stock": new_qty,
                "created_at": now
            })

    conn.commit()
    conn.close()

    final_voice = " ".join(voice_feedback_messages) if voice_feedback_messages else "Transactions darj kar liye gaye hain."
    return {
        "success": True,
        "committed_count": len(committed_records),
        "records": committed_records,
        "voice_feedback": final_voice
    }

@app.post("/api/transactions/{tx_id}/reverse")
def reverse_transaction(tx_id: str):
    """
    Reverses an accidental or incorrect transaction with complete mathematical consistency and audit logs.
    """
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM transactions WHERE id = ?", (tx_id,))
    tx = cursor.fetchone()
    if not tx:
        conn.close()
        raise HTTPException(status_code=404, detail="Transaction not found")
    if tx['status'] == 'reversed':
        conn.close()
        raise HTTPException(status_code=400, detail="Transaction already reversed")

    now = datetime.now(timezone.utc).isoformat()

    # Invert customer balance
    if tx['type'] == 'credit' and tx['customer_id']:
        cursor.execute("SELECT current_balance, total_credit FROM customers WHERE id = ?", (tx['customer_id'],))
        c = cursor.fetchone()
        if c:
            new_bal = max(0.0, c['current_balance'] - tx['amount'])
            new_tot = max(0.0, c['total_credit'] - tx['amount'])
            cursor.execute("UPDATE customers SET current_balance = ?, total_credit = ? WHERE id = ?", (new_bal, new_tot, tx['customer_id']))
    elif tx['type'] == 'repayment' and tx['customer_id']:
        cursor.execute("SELECT current_balance, total_repaid FROM customers WHERE id = ?", (tx['customer_id'],))
        c = cursor.fetchone()
        if c:
            new_bal = c['current_balance'] + tx['amount']
            new_repaid = max(0.0, c['total_repaid'] - tx['amount'])
            cursor.execute("UPDATE customers SET current_balance = ?, total_repaid = ? WHERE id = ?", (new_bal, new_repaid, tx['customer_id']))
    elif tx['type'] == 'stock_in' and tx['product_id']:
        cursor.execute("SELECT stock_quantity FROM products WHERE id = ?", (tx['product_id'],))
        p = cursor.fetchone()
        if p:
            new_q = max(0.0, p['stock_quantity'] - tx['quantity'])
            cursor.execute("UPDATE products SET stock_quantity = ? WHERE id = ?", (new_q, tx['product_id']))
    elif tx['type'] == 'stock_out' and tx['product_id']:
        cursor.execute("SELECT stock_quantity FROM products WHERE id = ?", (tx['product_id'],))
        p = cursor.fetchone()
        if p:
            new_q = p['stock_quantity'] + tx['quantity']
            cursor.execute("UPDATE products SET stock_quantity = ? WHERE id = ?", (new_q, tx['product_id']))

    cursor.execute("UPDATE transactions SET status = 'reversed', reversed_at = ? WHERE id = ?", (now, tx_id))
    conn.commit()
    conn.close()

    return {"success": True, "message": f"Transaction {tx_id} successfully reversed and balances restored."}

@app.get("/api/transactions")
def get_transactions(
    customer_id: Optional[str] = None,
    type: Optional[str] = None,
    limit: int = 50
):
    conn = get_connection()
    cursor = conn.cursor()
    query = "SELECT * FROM transactions WHERE 1=1"
    params = []
    if customer_id:
        query += " AND customer_id = ?"
        params.append(customer_id)
    if type:
        query += " AND type = ?"
        params.append(type)
    query += " ORDER BY created_at DESC LIMIT ?"
    params.append(limit)

    cursor.execute(query, params)
    rows = cursor.fetchall()
    conn.close()
    return [dict(r) for r in rows]

@app.get("/api/customers")
def get_customers(search: Optional[str] = None, status: Optional[str] = None):
    conn = get_connection()
    cursor = conn.cursor()
    query = "SELECT * FROM customers WHERE 1=1"
    params = []
    if search:
        query += " AND (LOWER(name) LIKE ? OR phone LIKE ?)"
        params.extend([f"%{search.lower()}%", f"%{search}%"])
    if status:
        query += " AND status = ?"
        params.append(status)
    query += " ORDER BY current_balance DESC, name ASC"

    cursor.execute(query, params)
    rows = cursor.fetchall()
    conn.close()
    return [dict(r) for r in rows]

@app.get("/api/customers/{customer_id}")
def get_customer_detail(customer_id: str):
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM customers WHERE id = ?", (customer_id,))
    c_row = cursor.fetchone()
    if not c_row:
        conn.close()
        raise HTTPException(status_code=404, detail="Customer not found")

    customer = dict(c_row)

    # Get transaction history
    cursor.execute("SELECT * FROM transactions WHERE customer_id = ? ORDER BY created_at DESC", (customer_id,))
    txs = [dict(r) for r in cursor.fetchall()]

    # Generate friendly WhatsApp reminder text
    shop_res = get_shop_details()
    reminder_text = (
        f"Namaste {customer['name']} ji 🙏, "
        f"{shop_res['shop_name']} se anurodh hai ki aapka kul baki balance ₹{int(customer['current_balance'])} hai. "
        f"Kripya suvidhanusar cash ya UPI ({shop_res.get('upi_id', 'Shop UPI')}) se bhugtan karein. Dhanyawaad!"
    )

    conn.close()
    return {
        "customer": customer,
        "transactions": txs,
        "reminder_text": reminder_text
    }

@app.get("/api/products")
def get_products(category: Optional[str] = None):
    conn = get_connection()
    cursor = conn.cursor()
    query = "SELECT * FROM products WHERE 1=1"
    params = []
    if category:
        query += " AND category = ?"
        params.append(category)
    query += " ORDER BY (stock_quantity <= min_stock_threshold) DESC, stock_quantity ASC"

    cursor.execute(query, params)
    rows = cursor.fetchall()
    conn.close()

    result = []
    for r in rows:
        d = dict(r)
        if d['stock_quantity'] <= 0:
            d['status'] = 'out_of_stock'
        elif d['stock_quantity'] <= d['min_stock_threshold']:
            d['status'] = 'low_stock'
        else:
            d['status'] = 'in_stock'
        result.append(d)
    return result

@app.get("/api/dashboard/stats")
def get_dashboard_stats():
    conn = get_connection()
    cursor = conn.cursor()

    # Total outstanding credit across all customers
    cursor.execute("SELECT COALESCE(SUM(current_balance), 0), COUNT(*) FROM customers WHERE current_balance > 0")
    bal_row = cursor.fetchone()
    total_outstanding = bal_row[0]
    active_debtors = bal_row[1]

    # Total repayments recorded
    cursor.execute("SELECT COALESCE(SUM(amount), 0) FROM transactions WHERE type = 'repayment' AND status = 'confirmed'")
    total_repayments = cursor.fetchone()[0]

    # Total credit recorded
    cursor.execute("SELECT COALESCE(SUM(amount), 0) FROM transactions WHERE type = 'credit' AND status = 'confirmed'")
    total_credit_recorded = cursor.fetchone()[0]

    # Low stock items count
    cursor.execute("SELECT COUNT(*) FROM products WHERE stock_quantity <= min_stock_threshold")
    low_stock_count = cursor.fetchone()[0]

    # Overdue customers (balance > 1000)
    cursor.execute("SELECT COUNT(*) FROM customers WHERE current_balance >= 1000")
    overdue_count = cursor.fetchone()[0]

    # Recent 5 transactions
    cursor.execute("SELECT * FROM transactions WHERE status = 'confirmed' ORDER BY created_at DESC LIMIT 5")
    recent_txs = [dict(r) for r in cursor.fetchall()]

    conn.close()

    return {
        "total_outstanding_udhaar": total_outstanding,
        "total_repayments_collected": total_repayments,
        "total_credit_recorded": total_credit_recorded,
        "active_debtor_count": active_debtors,
        "low_stock_alerts_count": low_stock_count,
        "overdue_customers_count": overdue_count,
        "recent_transactions": recent_txs
    }

@app.get("/api/reconciliation/alerts")
def get_reconciliation_alerts():
    conn = get_connection()
    alerts = run_reconciliation_checks(conn)
    conn.close()
    return alerts

@app.post("/api/reconciliation/alerts/{alert_id}/resolve")
def resolve_alert(alert_id: str):
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("UPDATE reconciliation_alerts SET status = 'resolved' WHERE id = ?", (alert_id,))
    conn.commit()
    conn.close()
    return {"success": True, "alert_id": alert_id, "status": "resolved"}

@app.get("/api/summary/daily")
def get_daily_summary(date: Optional[str] = None):
    conn = get_connection()
    summary = generate_end_of_day_summary(conn, date)
    conn.close()
    return summary

@app.post("/api/demo/reset")
def reset_demo_data():
    init_db(force_reset=True)
    return {"success": True, "message": "Demo data successfully reset to initial seed state."}

# Mount Frontend static files for unified single-port hosting
FRONTEND_DIST = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "frontend", "dist"))

if os.path.exists(FRONTEND_DIST):
    app.mount("/assets", StaticFiles(directory=os.path.join(FRONTEND_DIST, "assets")), name="assets")

    @app.get("/{full_path:path}")
    def serve_frontend(full_path: str):
        file_path = os.path.join(FRONTEND_DIST, full_path)
        if full_path and os.path.exists(file_path) and os.path.isfile(file_path):
            return FileResponse(file_path)
        return FileResponse(os.path.join(FRONTEND_DIST, "index.html"))
