export type TransactionType = 'credit' | 'repayment' | 'stock_in' | 'stock_out' | 'adjustment' | 'balance_inquiry';

export interface ParsedOperation {
  operation_id: string;
  intent: TransactionType;
  customer_name?: string | null;
  customer_id?: string | null;
  product_name?: string | null;
  product_id?: string | null;
  amount: number;
  quantity: number;
  unit?: string | null;
  payment_method: string;
  original_segment: string;
  confidence: number;
  needs_clarification: boolean;
  clarification_reason?: string | null;
  suggested_voice_response?: string | null;
}

export interface VoiceProcessResponse {
  transcript: string;
  detected_language: string;
  operations: ParsedOperation[];
  overall_confidence: number;
  has_clarifications: boolean;
  combined_voice_response: string;
}

export interface Customer {
  id: string;
  name: string;
  phone?: string | null;
  credit_limit: number;
  total_credit: number;
  total_repaid: number;
  current_balance: number;
  last_transaction_at?: string | null;
  status: 'active' | 'overdue' | 'cleared';
  created_at: string;
}

export interface Product {
  id: string;
  name: string;
  hindi_name?: string | null;
  category: string;
  stock_quantity: number;
  unit: string;
  min_stock_threshold: number;
  purchase_price: number;
  selling_price: number;
  updated_at: string;
  status?: 'in_stock' | 'low_stock' | 'out_of_stock';
}

export interface Transaction {
  id: string;
  business_id: string;
  customer_id?: string | null;
  customer_name?: string | null;
  product_id?: string | null;
  product_name?: string | null;
  type: TransactionType;
  amount: number;
  quantity: number;
  unit?: string | null;
  payment_method: string;
  notes?: string | null;
  original_transcript?: string | null;
  confidence: number;
  status: 'confirmed' | 'reversed';
  created_at: string;
  reversed_at?: string | null;
}

export interface ReconciliationAlert {
  id: string;
  type: 'potential_duplicate' | 'large_credit' | 'missing_details' | 'rising_balance' | 'repeated_stockout';
  severity: 'high' | 'medium' | 'low';
  title: string;
  description: string;
  entity_id?: string | null;
  entity_name?: string | null;
  status: 'open' | 'dismissed' | 'resolved';
  created_at: string;
}

export interface DailySummary {
  date: string;
  total_credit_given: number;
  total_repaid: number;
  total_sales_amount: number;
  net_cash_collected: number;
  transaction_count: number;
  unique_customers_count: number;
  low_stock_count: number;
  audio_summary_text: string;
  generated_at: string;
}

export interface DashboardStats {
  total_outstanding_udhaar: number;
  total_repayments_collected: number;
  total_credit_recorded: number;
  active_debtor_count: number;
  low_stock_alerts_count: number;
  overdue_customers_count: number;
  recent_transactions: Transaction[];
}

export interface ShopSettings {
  id: string;
  shop_name: string;
  owner_name: string;
  city: string;
  currency: string;
  language_preference: string;
  phone?: string;
  upi_id?: string;
}

export interface VoiceSample {
  id: string;
  title: string;
  language: string;
  transcript: string;
  description: string;
}
