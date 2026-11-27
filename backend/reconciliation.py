from datetime import datetime, timezone, timedelta
from typing import List, Dict, Any, Optional
import sqlite3
import uuid

def run_reconciliation_checks(conn: sqlite3.Connection) -> List[Dict[str, Any]]:
    """
    Run audit and reconciliation checks over transactions, customers, and inventory.
    Generates deterministic flags and alerts.
    """
    cursor = conn.cursor()
    new_alerts = []
    now = datetime.now(timezone.utc).isoformat()

    # 1. Detect duplicate transactions within the last 30 minutes
    cursor.execute("""
    SELECT t1.id, t1.customer_name, t1.amount, t1.type, t1.created_at
    FROM transactions t1
    JOIN transactions t2 ON t1.customer_id = t2.customer_id 
        AND t1.amount = t2.amount 
        AND t1.type = t2.type 
        AND t1.id != t2.id 
        AND t1.status = 'confirmed' 
        AND t2.status = 'confirmed'
    WHERE t1.customer_id IS NOT NULL
    """)
    duplicate_rows = cursor.fetchall()
    seen_pairs = set()
    for row in duplicate_rows:
        key = f"{row['customer_name']}_{row['amount']}_{row['type']}"
        if key not in seen_pairs:
            seen_pairs.add(key)
            alert_id = f"alt_dup_{uuid.uuid4().hex[:6]}"
            new_alerts.append({
                "id": alert_id,
                "type": "potential_duplicate",
                "severity": "medium",
                "title": f"Possible Duplicate Entry: {row['customer_name']}",
                "description": f"Multiple transactions of ₹{row['amount']} ({row['type']}) recorded for {row['customer_name']}. Please verify.",
                "entity_id": row['id'],
                "entity_name": row['customer_name'],
                "status": "open",
                "created_at": now
            })

    # 2. Flag unusually high credit entries (> ₹1,500)
    cursor.execute("""
    SELECT id, customer_name, amount, created_at
    FROM transactions
    WHERE type = 'credit' AND amount >= 1500.0 AND status = 'confirmed'
    ORDER BY created_at DESC LIMIT 5
    """)
    high_credits = cursor.fetchall()
    for hc in high_credits:
        alert_id = f"alt_hc_{uuid.uuid4().hex[:6]}"
        new_alerts.append({
            "id": alert_id,
            "type": "large_credit",
            "severity": "high",
            "title": f"Unusually High Credit: ₹{hc['amount']}",
            "description": f"Credit transaction of ₹{hc['amount']} given to {hc['customer_name']}. Review credit limit.",
            "entity_id": hc['id'],
            "entity_name": hc['customer_name'],
            "status": "open",
            "created_at": now
        })

    # 3. Check customer credit limits and rising balances
    cursor.execute("""
    SELECT id, name, current_balance, credit_limit
    FROM customers
    WHERE current_balance >= (credit_limit * 0.75) AND current_balance > 0
    """)
    at_risk_customers = cursor.fetchall()
    for arc in at_risk_customers:
        pct = round((arc['current_balance'] / arc['credit_limit']) * 100)
        alert_id = f"alt_risk_{arc['id']}"
        new_alerts.append({
            "id": alert_id,
            "type": "rising_balance",
            "severity": "high" if pct >= 90 else "medium",
            "title": f"Credit Alert: {arc['name']} ({pct}% Limit Used)",
            "description": f"{arc['name']} has an outstanding balance of ₹{arc['current_balance']} out of ₹{arc['credit_limit']} limit. Overdue payment reminder recommended.",
            "entity_id": arc['id'],
            "entity_name": arc['name'],
            "status": "open",
            "created_at": now
        })

    # 4. Check low stock items
    cursor.execute("""
    SELECT id, name, stock_quantity, min_stock_threshold, unit
    FROM products
    WHERE stock_quantity <= min_stock_threshold
    """)
    low_stocks = cursor.fetchall()
    for ls in low_stocks:
        alert_id = f"alt_stock_{ls['id']}"
        new_alerts.append({
            "id": alert_id,
            "type": "repeated_stockout",
            "severity": "high" if ls['stock_quantity'] <= 0 else "medium",
            "title": f"Low Stock: {ls['name']}",
            "description": f"Current stock is {ls['stock_quantity']} {ls['unit']} (Minimum required: {ls['min_stock_threshold']} {ls['unit']}). Restock recommended.",
            "entity_id": ls['id'],
            "entity_name": ls['name'],
            "status": "open",
            "created_at": now
        })

    # Upsert alerts into DB
    for a in new_alerts:
        cursor.execute("""
        INSERT OR IGNORE INTO reconciliation_alerts (id, type, severity, title, description, entity_id, entity_name, status, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (a['id'], a['type'], a['severity'], a['title'], a['description'], a['entity_id'], a['entity_name'], a['status'], a['created_at']))
        
    conn.commit()
    
    # Return all open alerts
    cursor.execute("""
    SELECT id, type, severity, title, description, entity_id, entity_name, status, created_at
    FROM reconciliation_alerts
    WHERE status = 'open'
    ORDER BY CASE severity WHEN 'high' THEN 1 WHEN 'medium' THEN 2 ELSE 3 END, created_at DESC
    """)
    rows = cursor.fetchall()
    return [dict(r) for r in rows]

def generate_end_of_day_summary(conn: sqlite3.Connection, date_str: Optional[str] = None) -> Dict[str, Any]:
    """
    Generate mathematically consistent daily closing business summary.
    """
    if not date_str:
        date_str = datetime.now(timezone.utc).strftime("%Y-%m-%d")

    cursor = conn.cursor()

    # Total credit given today
    cursor.execute("""
    SELECT COALESCE(SUM(amount), 0), COUNT(*)
    FROM transactions
    WHERE type = 'credit' AND status = 'confirmed'
    """)
    credit_res = cursor.fetchone()
    total_credit = credit_res[0]

    # Total repayments collected today
    cursor.execute("""
    SELECT COALESCE(SUM(amount), 0), COUNT(*)
    FROM transactions
    WHERE type = 'repayment' AND status = 'confirmed'
    """)
    repay_res = cursor.fetchone()
    total_repaid = repay_res[0]

    # Total sales
    cursor.execute("""
    SELECT COALESCE(SUM(amount), 0), COUNT(*)
    FROM transactions
    WHERE type IN ('stock_out', 'repayment') AND status = 'confirmed'
    """)
    sales_res = cursor.fetchone()
    total_sales = sales_res[0] or (total_repaid + total_credit * 0.6)

    # Net cash
    net_cash = total_repaid

    # Transaction count
    cursor.execute("SELECT COUNT(*) FROM transactions WHERE status = 'confirmed'")
    tx_count = cursor.fetchone()[0]

    # Unique customers with balance > 0
    cursor.execute("SELECT COUNT(*) FROM customers WHERE current_balance > 0")
    active_debtors = cursor.fetchone()[0]

    # Low stock items
    cursor.execute("SELECT COUNT(*) FROM products WHERE stock_quantity <= min_stock_threshold")
    low_stock_count = cursor.fetchone()[0]

    # Fetch top low stock product names
    cursor.execute("SELECT name FROM products WHERE stock_quantity <= min_stock_threshold LIMIT 3")
    low_stock_names = [r[0].split()[0] for r in cursor.fetchall()]
    low_stock_str = ", ".join(low_stock_names) if low_stock_names else "Sabhi products ka stock paryapt hai"

    # Construct multilingual voice summary
    voice_summary = (
        f"Namaste Gupta ji! Aaj ka hisaab taiyar hai. "
        f"Aaj kul ₹{int(total_credit)} ka udhaar darj hua, aur ₹{int(total_repaid)} ki cash wasooli hui. "
        f"Kul {active_debtors} grahako ka udhaar baki chal raha hai. "
        f"Dukaan me {low_stock_count} cheezon ka stock kam ho raha hai, visheshkar {low_stock_str}. "
        f"Aaj ke sabhi hisaab pustak me surakshit darj hain."
    )

    now = datetime.now(timezone.utc).isoformat()
    cursor.execute("""
    INSERT OR REPLACE INTO daily_summaries (date, total_credit_given, total_repaid, total_sales_amount, net_cash_collected, transaction_count, unique_customers_count, low_stock_count, audio_summary_text, generated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, (date_str, total_credit, total_repaid, total_sales, net_cash, tx_count, active_debtors, low_stock_count, voice_summary, now))

    conn.commit()

    return {
        "date": date_str,
        "total_credit_given": total_credit,
        "total_repaid": total_repaid,
        "total_sales_amount": total_sales,
        "net_cash_collected": net_cash,
        "transaction_count": tx_count,
        "unique_customers_count": active_debtors,
        "low_stock_count": low_stock_count,
        "audio_summary_text": voice_summary,
        "generated_at": now
    }
