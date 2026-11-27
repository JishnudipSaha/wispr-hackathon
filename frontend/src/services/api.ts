import {
  Customer, Product, Transaction, DashboardStats,
  ShopSettings, VoiceProcessResponse, ParsedOperation,
  ReconciliationAlert, DailySummary, VoiceSample
} from '../types';

const API_BASE = '/api';

export const api = {
  async getHealth() {
    try {
      const res = await fetch(`${API_BASE}/health`);
      return await res.json();
    } catch {
      return { status: 'offline', app: 'BakiBahi' };
    }
  },

  async getShopDetails(): Promise<ShopSettings> {
    try {
      const res = await fetch(`${API_BASE}/shop`);
      if (!res.ok) throw new Error();
      return await res.json();
    } catch {
      return {
        id: 'gupta_kirana_001',
        shop_name: 'Gupta General & Kirana Store',
        owner_name: 'Radhey Shyam Gupta',
        city: 'Varanasi, UP',
        currency: 'INR',
        language_preference: 'hinglish',
        phone: '+91 98390 12345',
        upi_id: 'guptastores@upi'
      };
    }
  },

  async getVoiceSamples(): Promise<VoiceSample[]> {
    try {
      const res = await fetch(`${API_BASE}/voice/samples`);
      if (!res.ok) throw new Error();
      return await res.json();
    } catch {
      return [
        {
          id: "sample_compound_1",
          title: "Multi-Intent Compound (Udhaar + Repay + Stock)",
          language: "Hinglish",
          transcript: "Raju ko 300 ka udhaar, Suman ne 200 cash diye aur 5 kilo chini ka stock add karo.",
          description: "Splits into 3 operations: Raju credit, Suman repay, Chini stock."
        },
        {
          id: "sample_inquiry_1",
          title: "Voice Balance Inquiry",
          language: "Hinglish",
          transcript: "Raju ka total kitna baki hai?",
          description: "Queries customer ledger and speaks current outstanding."
        },
        {
          id: "sample_bengali_1",
          title: "Bengali Code-Switching",
          language: "Bengali",
          transcript: "Kal Raju ko 200 taka diyechhilam, aaj aro 100 rupees add koro.",
          description: "Adds ₹100 credit to Raju with Bengali phrases."
        }
      ];
    }
  },

  async processVoice(transcript: string, language = 'hinglish'): Promise<VoiceProcessResponse> {
    const res = await fetch(`${API_BASE}/voice/process`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ transcript, language })
    });
    if (!res.ok) {
      throw new Error('Failed to process voice transcript');
    }
    return await res.json();
  },

  async commitTransactions(operations: ParsedOperation[], original_transcript = ''): Promise<{
    success: boolean;
    committed_count: number;
    records: any[];
    voice_feedback: string;
  }> {
    const res = await fetch(`${API_BASE}/transactions/commit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ operations, original_transcript })
    });
    if (!res.ok) {
      throw new Error('Failed to commit transactions');
    }
    return await res.json();
  },

  async reverseTransaction(txId: string): Promise<{ success: boolean; message: string }> {
    const res = await fetch(`${API_BASE}/transactions/${txId}/reverse`, {
      method: 'POST'
    });
    if (!res.ok) {
      throw new Error('Failed to reverse transaction');
    }
    return await res.json();
  },

  async getDashboardStats(): Promise<DashboardStats> {
    const res = await fetch(`${API_BASE}/dashboard/stats`);
    if (!res.ok) throw new Error('Failed to fetch dashboard stats');
    return await res.json();
  },

  async getCustomers(search = '', status = ''): Promise<Customer[]> {
    const params = new URLSearchParams();
    if (search) params.set('search', search);
    if (status) params.set('status', status);
    const res = await fetch(`${API_BASE}/customers?${params.toString()}`);
    if (!res.ok) throw new Error('Failed to fetch customers');
    return await res.json();
  },

  async getCustomerDetail(customerId: string): Promise<{
    customer: Customer;
    transactions: Transaction[];
    reminder_text: string;
  }> {
    const res = await fetch(`${API_BASE}/customers/${customerId}`);
    if (!res.ok) throw new Error('Failed to fetch customer detail');
    return await res.json();
  },

  async getProducts(category = ''): Promise<Product[]> {
    const params = new URLSearchParams();
    if (category) params.set('category', category);
    const res = await fetch(`${API_BASE}/products?${params.toString()}`);
    if (!res.ok) throw new Error('Failed to fetch products');
    return await res.json();
  },

  async getTransactions(customerId = '', type = ''): Promise<Transaction[]> {
    const params = new URLSearchParams();
    if (customerId) params.set('customer_id', customerId);
    if (type) params.set('type', type);
    const res = await fetch(`${API_BASE}/transactions?${params.toString()}`);
    if (!res.ok) throw new Error('Failed to fetch transactions');
    return await res.json();
  },

  async getReconciliationAlerts(): Promise<ReconciliationAlert[]> {
    const res = await fetch(`${API_BASE}/reconciliation/alerts`);
    if (!res.ok) throw new Error('Failed to fetch alerts');
    return await res.json();
  },

  async resolveAlert(alertId: string): Promise<any> {
    const res = await fetch(`${API_BASE}/reconciliation/alerts/${alertId}/resolve`, {
      method: 'POST'
    });
    return await res.json();
  },

  async getDailySummary(): Promise<DailySummary> {
    const res = await fetch(`${API_BASE}/summary/daily`);
    if (!res.ok) throw new Error('Failed to fetch daily summary');
    return await res.json();
  },

  async getWisprStatus(): Promise<any> {
    try {
      const res = await fetch(`${API_BASE}/wispr/status`);
      return await res.json();
    } catch {
      return { provider: 'Wispr Flow (Offline)', api_configured: false };
    }
  },

  async configWisprKey(apiKey: string): Promise<any> {
    const res = await fetch(`${API_BASE}/wispr/config`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ api_key: apiKey })
    });
    return await res.json();
  },

  async autoCommitVoice(transcript: string, language = 'hinglish'): Promise<{
    success: boolean;
    auto_committed: boolean;
    has_clarifications: boolean;
    voice_feedback: string;
    parsed?: any;
    commit_result?: any;
    message?: string;
  }> {
    const res = await fetch(`${API_BASE}/voice/auto-commit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ transcript, language })
    });
    if (!res.ok) throw new Error('Failed to auto-commit voice transcript');
    return await res.json();
  },

  async postPhoneEvent(sessionId: string, data: any): Promise<any> {
    const res = await fetch(`${API_BASE}/phone/event`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ session_id: sessionId, ...data })
    });
    return await res.json();
  },

  async getPhoneEvent(sessionId: string): Promise<any> {
    try {
      const res = await fetch(`${API_BASE}/phone/event/${sessionId}`);
      return await res.json();
    } catch {
      return { event: null };
    }
  },

  async resetDemoData(): Promise<any> {
    const res = await fetch(`${API_BASE}/demo/reset`, { method: 'POST' });
    return await res.json();
  }
};
