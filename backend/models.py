from typing import List, Optional, Literal
from pydantic import BaseModel, Field

TransactionType = Literal['credit', 'repayment', 'stock_in', 'stock_out', 'adjustment', 'balance_inquiry']

class ParsedOperation(BaseModel):
    operation_id: str
    intent: TransactionType
    customer_name: Optional[str] = None
    customer_id: Optional[str] = None
    product_name: Optional[str] = None
    product_id: Optional[str] = None
    amount: float = 0.0
    quantity: float = 0.0
    unit: Optional[str] = None
    payment_method: str = "cash"
    original_segment: str
    confidence: float = 1.0
    needs_clarification: bool = False
    clarification_reason: Optional[str] = None
    suggested_voice_response: Optional[str] = None

class VoiceProcessRequest(BaseModel):
    transcript: str
    language: Optional[str] = "hinglish"  # 'hindi', 'hinglish', 'bengali', 'english'
    business_id: Optional[str] = "gupta_kirana_001"

class VoiceProcessResponse(BaseModel):
    transcript: str
    detected_language: str
    operations: List[ParsedOperation]
    overall_confidence: float
    has_clarifications: bool
    combined_voice_response: str

class CommitTransactionRequest(BaseModel):
    operations: List[ParsedOperation]
    business_id: Optional[str] = "gupta_kirana_001"
    original_transcript: Optional[str] = ""

class CustomerModel(BaseModel):
    id: str
    name: str
    phone: Optional[str] = None
    credit_limit: float = 5000.0
    total_credit: float = 0.0
    total_repaid: float = 0.0
    current_balance: float = 0.0
    last_transaction_at: Optional[str] = None
    status: str = "active"  # active, overdue, cleared
    created_at: str

class ProductModel(BaseModel):
    id: str
    name: str
    hindi_name: Optional[str] = None
    category: str
    stock_quantity: float
    unit: str
    min_stock_threshold: float
    purchase_price: float
    selling_price: float
    updated_at: str
    status: Optional[str] = "in_stock"  # in_stock, low_stock, out_of_stock

class TransactionModel(BaseModel):
    id: str
    business_id: str
    customer_id: Optional[str] = None
    customer_name: Optional[str] = None
    product_id: Optional[str] = None
    product_name: Optional[str] = None
    type: str
    amount: float
    quantity: float
    unit: Optional[str] = None
    payment_method: str
    notes: Optional[str] = None
    original_transcript: Optional[str] = None
    confidence: float = 1.0
    status: str = "confirmed"  # confirmed, reversed
    created_at: str
    reversed_at: Optional[str] = None

class ReconciliationAlert(BaseModel):
    id: str
    type: str
    severity: str  # high, medium, low
    title: str
    description: str
    entity_id: Optional[str] = None
    entity_name: Optional[str] = None
    status: str = "open"  # open, dismissed, resolved
    created_at: str

class DailySummary(BaseModel):
    date: str
    total_credit_given: float
    total_repaid: float
    total_sales_amount: float
    net_cash_collected: float
    transaction_count: int
    unique_customers_count: int
    low_stock_count: int
    audio_summary_text: str
    generated_at: str
