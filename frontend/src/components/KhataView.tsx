import React, { useState } from 'react';
import {
  Search, Users, Phone, ArrowUpRight, ArrowDownLeft,
  Share2, MessageCircle, Volume2, Undo2, X, Plus, ShieldAlert, CheckCircle2
} from 'lucide-react';
import { Customer, Transaction } from '../types';
import { api } from '../services/api';
import { speakText } from '../utils/speech';

interface KhataViewProps {
  customers: Customer[];
  onRefresh: () => void;
  onOpenVoice: () => void;
  isMuted: boolean;
}

export const KhataView: React.FC<KhataViewProps> = ({
  customers,
  onRefresh,
  onOpenVoice,
  isMuted
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [activeFilter, setActiveFilter] = useState<'all' | 'overdue' | 'active' | 'cleared'>('all');
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null);
  const [customerDetail, setCustomerDetail] = useState<{
    customer: Customer;
    transactions: Transaction[];
    reminder_text: string;
  } | null>(null);
  const [isLoadingDetail, setIsLoadingDetail] = useState(false);
  const [copiedReminder, setCopiedReminder] = useState(false);

  const filteredCustomers = customers.filter((c) => {
    const matchesSearch =
      c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (c.phone && c.phone.includes(searchTerm));

    if (!matchesSearch) return false;

    if (activeFilter === 'overdue') return c.status === 'overdue' || c.current_balance >= 1000;
    if (activeFilter === 'active') return c.current_balance > 0;
    if (activeFilter === 'cleared') return c.current_balance === 0;
    return true;
  });

  const handleSelectCustomer = async (id: string) => {
    setSelectedCustomerId(id);
    setIsLoadingDetail(true);
    setCopiedReminder(false);
    try {
      const data = await api.getCustomerDetail(id);
      setCustomerDetail(data);
    } catch {
      // fallback
    } finally {
      setIsLoadingDetail(false);
    }
  };

  const handleSpeakBalance = (c: Customer) => {
    if (!isMuted) {
      const text = `${c.name} ka kul baki hisaab ₹${Math.round(c.current_balance)} hai.`;
      speakText(text);
    }
  };

  const handleCopyReminder = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedReminder(true);
    setTimeout(() => setCopiedReminder(false), 2500);
  };

  const handleOpenWhatsApp = (phone: string, text: string) => {
    const cleanPhone = phone.replace(/[^0-9]/g, '');
    const url = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(text)}`;
    window.open(url, '_blank');
  };

  const handleReverse = async (txId: string) => {
    if (!confirm('Kya aap is transaction ko reverse karke hisaab theek karna chahte hain?')) return;
    try {
      await api.reverseTransaction(txId);
      onRefresh();
      if (selectedCustomerId) {
        handleSelectCustomer(selectedCustomerId);
      }
    } catch (err: any) {
      alert(err.message || 'Error reversing transaction');
    }
  };

  return (
    <div className="space-y-5">
      {/* Search and Filter Controls */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        {/* Search Bar */}
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search customer by name (e.g. Raju, Sharma) or phone..."
            className="w-full pl-10 pr-4 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500 font-medium"
          />
        </div>

        {/* Filter Chips */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          {[
            { id: 'all', label: 'All Customers' },
            { id: 'overdue', label: 'Overdue (बकाया)' },
            { id: 'active', label: 'Active Credit' },
            { id: 'cleared', label: 'Cleared (बेबाक)' },
          ].map((f) => (
            <button
              key={f.id}
              onClick={() => setActiveFilter(f.id as any)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                activeFilter === f.id
                  ? 'bg-slate-900 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Customer Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
        {filteredCustomers.map((cust) => {
          const isOverdue = cust.status === 'overdue' || cust.current_balance >= 1000;
          const isCleared = cust.current_balance === 0;
          const limitPercentage = Math.min(100, Math.round((cust.current_balance / cust.credit_limit) * 100));

          return (
            <div
              key={cust.id}
              onClick={() => handleSelectCustomer(cust.id)}
              className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm hover:shadow-md hover:border-amber-300 transition-all cursor-pointer flex flex-col justify-between group"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-400 to-amber-600 text-slate-950 font-black text-sm flex items-center justify-center shrink-0 shadow-sm">
                      {cust.name.substring(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <h4 className="font-bold text-slate-900 text-sm group-hover:text-amber-700 transition-colors">
                        {cust.name}
                      </h4>
                      <p className="text-xs text-slate-500 flex items-center gap-1">
                        <Phone className="w-3 h-3 text-slate-400" />
                        <span>{cust.phone || 'No phone'}</span>
                      </p>
                    </div>
                  </div>

                  <span
                    className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-md ${
                      isCleared
                        ? 'bg-emerald-100 text-emerald-800'
                        : isOverdue
                        ? 'bg-red-100 text-red-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {isCleared ? 'Cleared' : isOverdue ? 'Overdue' : 'Active'}
                  </span>
                </div>

                {/* Balance Section */}
                <div className="mt-4 p-3 bg-slate-50 rounded-xl flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-500">
                    Baki Balance (Outstanding):
                  </span>
                  <span
                    className={`text-base font-black ${
                      isCleared ? 'text-emerald-600' : 'text-red-600'
                    }`}
                  >
                    ₹{cust.current_balance.toLocaleString('en-IN')}
                  </span>
                </div>

                {/* Credit limit progress */}
                <div className="mt-2.5">
                  <div className="flex justify-between text-[11px] text-slate-500 font-semibold mb-1">
                    <span>Credit Limit: ₹{cust.credit_limit}</span>
                    <span>{limitPercentage}% used</span>
                  </div>
                  <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        limitPercentage > 80 ? 'bg-red-500' : limitPercentage > 50 ? 'bg-amber-500' : 'bg-emerald-500'
                      }`}
                      style={{ width: `${limitPercentage}%` }}
                    ></div>
                  </div>
                </div>
              </div>

              {/* Card Footer Actions */}
              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleSpeakBalance(cust);
                  }}
                  className="flex items-center gap-1 text-slate-600 hover:text-amber-700 font-semibold p-1"
                >
                  <Volume2 className="w-3.5 h-3.5 text-amber-600" />
                  <span>Suno (Listen)</span>
                </button>

                <span className="text-[11px] text-slate-400 font-medium">
                  Tap to view full ledger →
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {filteredCustomers.length === 0 && (
        <div className="bg-white p-8 rounded-2xl border border-slate-200 text-center text-slate-500 text-xs">
          No customers found matching "{searchTerm}". Use voice to say "Naye grahak ka hisaab likho"!
        </div>
      )}

      {/* Customer Detail Drawer Modal */}
      {selectedCustomerId && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/60 backdrop-blur-xs animate-fade-in">
          <div className="w-full max-w-xl bg-white h-full shadow-2xl flex flex-col overflow-hidden animate-slide-left">
            {/* Drawer Header */}
            <div className="bg-gradient-to-r from-amber-500 to-amber-600 px-6 py-4 flex items-center justify-between text-white shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center font-black text-lg">
                  {customerDetail?.customer.name.substring(0, 2).toUpperCase() || 'C'}
                </div>
                <div>
                  <h3 className="font-bold text-base sm:text-lg">
                    {customerDetail?.customer.name}
                  </h3>
                  <p className="text-xs text-amber-100">
                    {customerDetail?.customer.phone || 'Phone not registered'}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setSelectedCustomerId(null)}
                className="p-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Drawer Content */}
            <div className="p-5 overflow-y-auto space-y-5 flex-1">
              {isLoadingDetail ? (
                <div className="text-center py-12 text-slate-500 text-xs font-semibold">
                  Loading customer khata ledger...
                </div>
              ) : customerDetail ? (
                <>
                  {/* Summary Cards */}
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="bg-red-50 p-2.5 rounded-xl border border-red-100">
                      <span className="text-[10px] font-bold text-red-600 uppercase block">Total Udhaar</span>
                      <span className="text-sm font-black text-red-700">₹{customerDetail.customer.total_credit}</span>
                    </div>
                    <div className="bg-emerald-50 p-2.5 rounded-xl border border-emerald-100">
                      <span className="text-[10px] font-bold text-emerald-600 uppercase block">Total Jama</span>
                      <span className="text-sm font-black text-emerald-700">₹{customerDetail.customer.total_repaid}</span>
                    </div>
                    <div className="bg-slate-900 p-2.5 rounded-xl text-white">
                      <span className="text-[10px] font-bold text-amber-400 uppercase block">Current Baki</span>
                      <span className="text-sm font-black text-white">₹{customerDetail.customer.current_balance}</span>
                    </div>
                  </div>

                  {/* Payment Reminder Action Card */}
                  {customerDetail.customer.current_balance > 0 && (
                    <div className="bg-gradient-to-br from-amber-50 to-orange-50 border border-amber-200 p-4 rounded-2xl space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-amber-900 flex items-center gap-1.5">
                          <MessageCircle className="w-4 h-4 text-emerald-600" />
                          Payment Reminder (तगादा संदेश)
                        </span>
                        <span className="text-[10px] text-amber-700 font-semibold">WhatsApp / SMS Ready</span>
                      </div>
                      <p className="text-xs text-slate-700 italic bg-white/80 p-2.5 rounded-xl border border-amber-100">
                        "{customerDetail.reminder_text}"
                      </p>
                      <div className="flex gap-2 pt-1">
                        <button
                          onClick={() => handleCopyReminder(customerDetail.reminder_text)}
                          className="flex-1 flex items-center justify-center gap-1.5 bg-white hover:bg-slate-50 border border-slate-200 text-slate-800 text-xs font-bold py-2 rounded-xl transition-colors"
                        >
                          <Share2 className="w-3.5 h-3.5" />
                          <span>{copiedReminder ? 'Copied to Clipboard!' : 'Copy Message'}</span>
                        </button>
                        {customerDetail.customer.phone && (
                          <button
                            onClick={() => handleOpenWhatsApp(customerDetail.customer.phone!, customerDetail.reminder_text)}
                            className="flex-1 flex items-center justify-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold py-2 rounded-xl shadow-sm transition-colors"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                            <span>WhatsApp Reminder</span>
                          </button>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Transaction Statement History */}
                  <div>
                    <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-3">
                      Complete Transaction Ledger ({customerDetail.transactions.length})
                    </h4>
                    <div className="divide-y divide-slate-100 border border-slate-200 rounded-2xl overflow-hidden bg-white">
                      {customerDetail.transactions.length > 0 ? (
                        customerDetail.transactions.map((tx) => {
                          const isCredit = tx.type === 'credit';
                          const isReversed = tx.status === 'reversed';

                          return (
                            <div key={tx.id} className={`p-3.5 text-xs ${isReversed ? 'bg-slate-50 opacity-60' : ''}`}>
                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                  <span
                                    className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded ${
                                      isReversed
                                        ? 'bg-slate-200 text-slate-600 line-through'
                                        : isCredit
                                        ? 'bg-red-100 text-red-800'
                                        : 'bg-emerald-100 text-emerald-800'
                                    }`}
                                  >
                                    {isReversed ? 'Reversed' : isCredit ? 'Udhaar (Given)' : 'Jama (Received)'}
                                  </span>
                                  <span className="text-slate-400 text-[11px]">
                                    {new Date(tx.created_at).toLocaleDateString([], { day: 'numeric', month: 'short' })} •{' '}
                                    {new Date(tx.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                  </span>
                                </div>

                                <div className="flex items-center gap-2">
                                  <span
                                    className={`font-black text-sm ${
                                      isReversed
                                        ? 'text-slate-400 line-through'
                                        : isCredit
                                        ? 'text-red-600'
                                        : 'text-emerald-600'
                                    }`}
                                  >
                                    {isCredit ? '+' : '-'}₹{tx.amount}
                                  </span>
                                  {!isReversed && (
                                    <button
                                      onClick={() => handleReverse(tx.id)}
                                      title="Reverse transaction"
                                      className="p-1 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded"
                                    >
                                      <Undo2 className="w-3.5 h-3.5" />
                                    </button>
                                  )}
                                </div>
                              </div>

                              {tx.original_transcript && (
                                <p className="text-slate-500 italic mt-1 text-[11px] bg-slate-50 p-1.5 rounded">
                                  Voice: "{tx.original_transcript}"
                                </p>
                              )}
                            </div>
                          );
                        })
                      ) : (
                        <div className="p-6 text-center text-slate-400 text-xs">
                          No transaction history recorded yet.
                        </div>
                      )}
                    </div>
                  </div>
                </>
              ) : null}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
