import sqlite3
import os
from datetime import datetime, timezone

DB_PATH = os.getenv("DB_PATH", os.path.join(os.path.dirname(__file__), "bakibahi.db"))

def get_connection():
    db_dir = os.path.dirname(DB_PATH)
    if db_dir:
        os.makedirs(db_dir, exist_ok=True)
    conn = sqlite3.connect(DB_PATH, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    return conn

def init_db(force_reset=False):
    if force_reset and os.path.exists(DB_PATH):
        try:
            os.remove(DB_PATH)
        except Exception:
            pass

    conn = get_connection()
    cursor = conn.cursor()

    cursor.execute("""
    CREATE TABLE IF NOT EXISTS shop_settings (
        id TEXT PRIMARY KEY,
        shop_name TEXT NOT NULL,
        owner_name TEXT NOT NULL,
        city TEXT NOT NULL,
        currency TEXT DEFAULT 'INR',
        language_preference TEXT DEFAULT 'hinglish',
        phone TEXT,
        upi_id TEXT
    );
    """)

    cursor.execute("""
    CREATE TABLE IF NOT EXISTS customers (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        phone TEXT,
        credit_limit REAL DEFAULT 5000.0,
        total_credit REAL DEFAULT 0.0,
        total_repaid REAL DEFAULT 0.0,
        current_balance REAL DEFAULT 0.0,
        last_transaction_at TEXT,
        status TEXT DEFAULT 'active',
        created_at TEXT NOT NULL
    );
    """)

    cursor.execute("""
    CREATE TABLE IF NOT EXISTS products (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        hindi_name TEXT,
        category TEXT NOT NULL,
        stock_quantity REAL DEFAULT 0.0,
        unit TEXT NOT NULL,
        min_stock_threshold REAL DEFAULT 5.0,
        purchase_price REAL DEFAULT 0.0,
        selling_price REAL DEFAULT 0.0,
        updated_at TEXT NOT NULL
    );
    """)

    cursor.execute("""
    CREATE TABLE IF NOT EXISTS transactions (
        id TEXT PRIMARY KEY,
        business_id TEXT NOT NULL,
        customer_id TEXT,
        customer_name TEXT,
        product_id TEXT,
        product_name TEXT,
        type TEXT NOT NULL, -- credit, repayment, stock_in, stock_out, adjustment
        amount REAL DEFAULT 0.0,
        quantity REAL DEFAULT 0.0,
        unit TEXT,
        payment_method TEXT DEFAULT 'cash',
        notes TEXT,
        original_transcript TEXT,
        confidence REAL DEFAULT 1.0,
        status TEXT DEFAULT 'confirmed', -- confirmed, reversed
        created_at TEXT NOT NULL,
        reversed_at TEXT
    );
    """)

    cursor.execute("""
    CREATE TABLE IF NOT EXISTS inventory_logs (
        id TEXT PRIMARY KEY,
        product_id TEXT NOT NULL,
        product_name TEXT NOT NULL,
        change_quantity REAL NOT NULL,
        previous_stock REAL NOT NULL,
        new_stock REAL NOT NULL,
        reason TEXT NOT NULL,
        transaction_id TEXT,
        created_at TEXT NOT NULL
    );
    """)

    cursor.execute("""
    CREATE TABLE IF NOT EXISTS reconciliation_alerts (
        id TEXT PRIMARY KEY,
        type TEXT NOT NULL, -- potential_duplicate, large_credit, missing_details, rising_balance, repeated_stockout
        severity TEXT NOT NULL, -- high, medium, low
        title TEXT NOT NULL,
        description TEXT NOT NULL,
        entity_id TEXT,
        entity_name TEXT,
        status TEXT DEFAULT 'open', -- open, dismissed, resolved
        created_at TEXT NOT NULL
    );
    """)

    cursor.execute("""
    CREATE TABLE IF NOT EXISTS daily_summaries (
        date TEXT PRIMARY KEY,
        total_credit_given REAL DEFAULT 0.0,
        total_repaid REAL DEFAULT 0.0,
        total_sales_amount REAL DEFAULT 0.0,
        net_cash_collected REAL DEFAULT 0.0,
        transaction_count INTEGER DEFAULT 0,
        unique_customers_count INTEGER DEFAULT 0,
        low_stock_count INTEGER DEFAULT 0,
        audio_summary_text TEXT,
        generated_at TEXT NOT NULL
    );
    """)

    conn.commit()

    # Seed initial data if customers table is empty
    cursor.execute("SELECT COUNT(*) FROM customers")
    count = cursor.fetchone()[0]
    if count == 0:
        seed_initial_data(conn)

    conn.close()

def seed_initial_data(conn):
    cursor = conn.cursor()
    now = datetime.now(timezone.utc).isoformat()

    # Shop settings
    cursor.execute("""
    INSERT OR REPLACE INTO shop_settings (id, shop_name, owner_name, city, currency, language_preference, phone, upi_id)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    """, ("gupta_kirana_001", "Gupta General & Kirana Store", "Radhey Shyam Gupta", "Varanasi, UP", "INR", "hinglish", "+91 98390 12345", "guptastores@upi"))

    # Initial customers
    customers = [
        ("cust_raju", "Raju", "+91 98765 43210", 3000.0, 3200.0, 2250.0, 950.0, now, "active", now),
        ("cust_sharma", "Sharma ji", "+91 98112 23344", 2500.0, 5400.0, 4000.0, 1400.0, now, "overdue", now),
        ("cust_suman", "Suman", "+91 98451 23456", 2000.0, 1200.0, 850.0, 350.0, now, "active", now),
        ("cust_verma", "Verma Uncle", "+91 97123 45678", 2500.0, 6100.0, 4000.0, 2100.0, now, "overdue", now),
        ("cust_pooja", "Pooja Didi", "+91 99345 67890", 2000.0, 1500.0, 1500.0, 0.0, now, "cleared", now),
        ("cust_anand", "Anand Bhai (Chai Wala)", "+91 98234 56781", 3000.0, 2800.0, 2180.0, 620.0, now, "active", now),
        ("cust_sunita", "Sunita Devi", "+91 97654 32109", 1500.0, 980.0, 800.0, 180.0, now, "active", now),
    ]
    cursor.executemany("""
    INSERT INTO customers (id, name, phone, credit_limit, total_credit, total_repaid, current_balance, last_transaction_at, status, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, customers)

    # Initial products
    products = [
        ("prod_aloo", "Aloo (Potato)", "आलू", "Vegetables", 45.0, "kg", 20.0, 18.0, 25.0, now),
        ("prod_pyaaz", "Pyaaz (Onion)", "प्याज़", "Vegetables", 12.0, "kg", 15.0, 28.0, 35.0, now),
        ("prod_chini", "Chini (Sugar)", "चीनी", "Groceries", 8.0, "kg", 25.0, 38.0, 44.0, now),
        ("prod_atta", "Aashirvaad Atta 10kg", "आशीर्वाद आटा", "Staples", 18.0, "packet", 10.0, 340.0, 385.0, now),
        ("prod_maggi", "Maggi 2-Minute Noodles", "मैगी नूडल्स", "Snacks", 5.0, "packet", 12.0, 48.0, 56.0, now),
        ("prod_oil", "Fortune Mustard Oil 1L", "सरसों का तेल", "Oils", 22.0, "litre", 10.0, 135.0, 155.0, now),
        ("prod_dal", "Toor Dal (Arhar)", "तूर दाल", "Pulses", 28.0, "kg", 15.0, 130.0, 160.0, now),
        ("prod_milk", "Amul Taaza Milk 500ml", "अमूल दूध", "Dairy", 4.0, "packet", 15.0, 25.0, 28.0, now),
        ("prod_parleg", "Parle-G Glucose Biscuit", "पारले-जी", "Snacks", 60.0, "packet", 20.0, 4.0, 5.0, now),
        ("prod_rice", "Basmati Rice Super", "बासमती चावल", "Grains", 35.0, "kg", 15.0, 75.0, 95.0, now),
    ]
    cursor.executemany("""
    INSERT INTO products (id, name, hindi_name, category, stock_quantity, unit, min_stock_threshold, purchase_price, selling_price, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, products)

    # Initial sample transactions for history
    past_txs = [
        ("tx_101", "gupta_kirana_001", "cust_raju", "Raju", None, None, "credit", 450.0, 0.0, None, "credit", "Grocery staples on udhaar", "Raju ko 450 ka udhaar likh lo", 0.98, "confirmed", now, None),
        ("tx_102", "gupta_kirana_001", "cust_sharma", "Sharma ji", None, None, "credit", 600.0, 0.0, None, "credit", "Refined oil and spices", "Sharma ji ko 600 rupaye baki", 0.95, "confirmed", now, None),
        ("tx_103", "gupta_kirana_001", "cust_suman", "Suman", None, None, "repayment", 500.0, 0.0, None, "cash", "Cash repaid for last week", "Suman ne 500 cash diye", 0.99, "confirmed", now, None),
        ("tx_104", "gupta_kirana_001", "cust_verma", "Verma Uncle", None, None, "credit", 900.0, 0.0, None, "credit", "Monthly ration advance", "Verma uncle 900 udhar", 0.96, "confirmed", now, None),
        ("tx_105", "gupta_kirana_001", None, None, "prod_oil", "Fortune Mustard Oil 1L", "stock_in", 0.0, 25.0, "litre", "none", "Wholesale mandi delivery", "Aaj 25 litre sarso tel aaya", 0.97, "confirmed", now, None),
    ]
    cursor.executemany("""
    INSERT INTO transactions (id, business_id, customer_id, customer_name, product_id, product_name, type, amount, quantity, unit, payment_method, notes, original_transcript, confidence, status, created_at, reversed_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, past_txs)

    # Initial alerts
    alerts = [
        ("alt_01", "large_credit", "medium", "High Credit Balance: Verma Uncle", "Verma Uncle's balance ₹2,100 is nearing the 85% credit limit threshold (₹2,500).", "cust_verma", "Verma Uncle", "open", now),
        ("alt_02", "repeated_stockout", "high", "Low Stock Alert: Chini (Sugar)", "Current stock is only 8 kg (Safety threshold is 25 kg). High weekend demand expected.", "prod_chini", "Chini (Sugar)", "open", now),
        ("alt_03", "repeated_stockout", "high", "Low Stock Alert: Maggi & Amul Milk", "Maggi (5 pkts) and Amul Milk (4 pkts) are critically low.", "prod_maggi", "Maggi 2-Minute Noodles", "open", now)
    ]
    cursor.executemany("""
    INSERT INTO reconciliation_alerts (id, type, severity, title, description, entity_id, entity_name, status, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, alerts)

    conn.commit()
