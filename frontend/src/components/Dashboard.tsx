import React from 'react';
import {
  TrendingUp, ArrowUpRight, ArrowDownLeft, AlertCircle,
  Package, Users, Clock, Undo2, Mic, ArrowRight, CheckCircle2
} from 'lucide-react';
import {
  AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, BarChart, Bar, Cell
} from 'recharts';
import { DashboardStats, Transaction } from '../types';

interface DashboardProps {
  stats: DashboardStats | null;
  onOpenVoice: () => void;
  onNavigateToKhata: () => void;
  onNavigateToInventory: () => void;
  onNavigateToReconciliation: () => void;
  onReverseTx: (id: string) => void;
}

export const Dashboard: React.FC<DashboardProps> = ({
  stats,
  onOpenVoice,
  onNavigateToKhata,
  onNavigateToInventory,
  onNavigateToReconciliation,
  onReverseTx
}) => {
  // Sample trend data based on realistic kirana week
  const trendData = [
    { day: 'Mon', credit: 2100, repayment: 2400 },
    { day: 'Tue', credit: 1800, repayment: 1500 },
    { day: 'Wed', credit: 3200, repayment: 2900 },
    { day: 'Thu', credit: 1950, repayment: 2100 },
    { day: 'Fri', credit: 2800, repayment: 3400 },
    { day: 'Sat', credit: 4200, repayment: 3800 },
    { day: 'Today', credit: stats?.total_credit_recorded || 1950, repayment: stats?.total_repayments_collected || 2150 },
  ];

  const inventorySummary = [
    { name: 'Vegetables', count: 57, color: '#10b981' },
    { name: 'Staples/Atta', count: 18, color: '#f59e0b' },
    { name: 'Sugar/Chini', count: 8, color: '#ef4444' }, // low
    { name: 'Noodles/Maggi', count: 5, color: '#ef4444' }, // low
    { name: 'Dairy/Amul', count: 4, color: '#ef4444' }, // low
    { name: 'Biscuits', count: 60, color: '#3b82f6' },
  ];

  return (
    <div className="space-y-6">
      {/* Voice Quick Action Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-amber-500 via-amber-600 to-amber-700 p-4 sm:p-6 text-white shadow-lg shadow-amber-500/20">
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-white/20 text-white uppercase tracking-wider backdrop-blur-sm">
              <Mic className="w-3.5 h-3.5" />
              Voice-First Khata
            </span>
            <h2 className="text-xl sm:text-2xl font-black tracking-tight">
              Aap boliye, baaki hisaab BakiBahi sambhalega.
            </h2>
            <p className="text-xs sm:text-sm text-amber-100 max-w-xl font-medium">
              Record credit, repayments, and inventory incoming stock in Hinglish, Hindi or Bengali without leaving your counter.
            </p>
          </div>

          <button
            onClick={onOpenVoice}
            className="flex items-center justify-center gap-2 bg-slate-900 hover:bg-slate-950 text-amber-400 font-bold px-5 py-3 rounded-xl shadow-md transition-all hover:scale-105 active:scale-95 shrink-0 text-sm"
          >
            <Mic className="w-5 h-5 text-amber-400" />
            <span>Speak Now • बोलें</span>
          </button>
        </div>
      </div>

      {/* Main Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {/* Total Outstanding Udhaar */}
        <div
          onClick={onNavigateToKhata}
          className="bg-white p-4 sm:p-5 rounded-2xl border border-red-100 shadow-sm hover:shadow-md transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Total Udhaar Baki
            </span>
            <div className="w-8 h-8 rounded-lg bg-red-50 text-red-600 flex items-center justify-center group-hover:scale-110 transition-transform">
              <ArrowUpRight className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-1">
            <span className="text-xl sm:text-2xl font-black text-slate-900">
              ₹{stats ? stats.total_outstanding_udhaar.toLocaleString('en-IN') : '...'}
            </span>
          </div>
          <p className="mt-1 text-xs text-red-600 font-semibold flex items-center gap-1">
            <span>{stats?.active_debtor_count || 0} customers with active credit</span>
          </p>
        </div>

        {/* Total Repayments Collected */}
        <div
          onClick={onNavigateToKhata}
          className="bg-white p-4 sm:p-5 rounded-2xl border border-emerald-100 shadow-sm hover:shadow-md transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Total Jama (Repaid)
            </span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center group-hover:scale-110 transition-transform">
              <ArrowDownLeft className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-1">
            <span className="text-xl sm:text-2xl font-black text-slate-900">
              ₹{stats ? stats.total_repayments_collected.toLocaleString('en-IN') : '...'}
            </span>
          </div>
          <p className="mt-1 text-xs text-emerald-600 font-semibold flex items-center gap-1">
            <span>Cash & UPI payments received</span>
          </p>
        </div>

        {/* Low Stock Alerts */}
        <div
          onClick={onNavigateToInventory}
          className="bg-white p-4 sm:p-5 rounded-2xl border border-amber-100 shadow-sm hover:shadow-md transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Low Stock Items
            </span>
            <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center group-hover:scale-110 transition-transform">
              <AlertCircle className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-1">
            <span className="text-xl sm:text-2xl font-black text-slate-900">
              {stats?.low_stock_alerts_count || 0}
            </span>
            <span className="text-xs font-semibold text-slate-500">products</span>
          </div>
          <p className="mt-1 text-xs text-amber-700 font-semibold flex items-center gap-1">
            <span>Chini, Maggi & Milk below safety limit</span>
          </p>
        </div>

        {/* Overdue Debtors */}
        <div
          onClick={onNavigateToReconciliation}
          className="bg-white p-4 sm:p-5 rounded-2xl border border-purple-100 shadow-sm hover:shadow-md transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Overdue Khata
            </span>
            <div className="w-8 h-8 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center group-hover:scale-110 transition-transform">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-1">
            <span className="text-xl sm:text-2xl font-black text-slate-900">
              {stats?.overdue_customers_count || 0}
            </span>
            <span className="text-xs font-semibold text-slate-500">accounts</span>
          </div>
          <p className="mt-1 text-xs text-purple-700 font-semibold flex items-center gap-1">
            <span>Payment reminder recommended</span>
          </p>
        </div>
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Weekly Credit vs Repayment Flow */}
        <div className="lg:col-span-2 bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Weekly Khata Cashflow (Udhaar vs Jama)
              </h3>
              <p className="text-xs text-slate-500">
                Daily credit transactions compared with customer cash repayments
              </p>
            </div>
            <div className="flex items-center gap-3 text-xs font-semibold">
              <span className="flex items-center gap-1 text-red-600">
                <span className="w-2.5 h-2.5 rounded-full bg-red-500"></span> Udhaar
              </span>
              <span className="flex items-center gap-1 text-emerald-600">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span> Jama
              </span>
            </div>
          </div>

          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trendData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorCredit" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#ef4444" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#ef4444" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="colorRepay" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="day" stroke="#94a3b8" fontSize={11} tickLine={false} />
                <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} />
                <Tooltip
                  formatter={(val: number) => [`₹${val}`, 'Amount']}
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px', color: '#f8fafc', fontSize: '12px' }}
                />
                <Area type="monotone" dataKey="credit" stroke="#ef4444" strokeWidth={2} fillOpacity={1} fill="url(#colorCredit)" />
                <Area type="monotone" dataKey="repayment" stroke="#10b981" strokeWidth={2} fillOpacity={1} fill="url(#colorRepay)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Inventory Stock Snapshot */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-bold text-slate-900">
                Stock Snapshot
              </h3>
              <button
                onClick={onNavigateToInventory}
                className="text-xs font-semibold text-amber-700 hover:text-amber-800 flex items-center gap-0.5"
              >
                <span>View all</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
            <p className="text-xs text-slate-500 mb-4">
              Real-time available quantities in Kirana store
            </p>

            <div className="space-y-2.5">
              {inventorySummary.map((item) => (
                <div key={item.name} className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-700">{item.name}</span>
                  <span
                    className={`font-bold px-2 py-0.5 rounded ${
                      item.count <= 10
                        ? 'bg-red-100 text-red-800'
                        : 'bg-slate-100 text-slate-800'
                    }`}
                  >
                    {item.count} {item.name.includes('Vegetables') || item.name.includes('Sugar') ? 'kg' : 'pkts'}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
            <span className="flex items-center gap-1.5 text-amber-700 font-semibold">
              <AlertCircle className="w-4 h-4 text-amber-600" />
              3 items require restocking today
            </span>
          </div>
        </div>
      </div>

      {/* Recent Live Activity Feed */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-slate-500" />
            <h3 className="text-sm font-bold text-slate-900">
              Live Khata Activity & Transaction Log
            </h3>
          </div>
          <span className="text-xs text-slate-500 font-medium">
            Original voice transcripts preserved for auditability
          </span>
        </div>

        {stats?.recent_transactions && stats.recent_transactions.length > 0 ? (
          <div className="divide-y divide-slate-100">
            {stats.recent_transactions.map((tx) => {
              const isCredit = tx.type === 'credit';
              const isRepay = tx.type === 'repayment';
              const isStockIn = tx.type === 'stock_in';
              const isStockOut = tx.type === 'stock_out';

              return (
                <div key={tx.id} className="py-3 flex items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                        isCredit
                          ? 'bg-red-50 text-red-600'
                          : isRepay
                          ? 'bg-emerald-50 text-emerald-600'
                          : 'bg-blue-50 text-blue-600'
                      }`}
                    >
                      {isCredit ? (
                        <ArrowUpRight className="w-4 h-4" />
                      ) : isRepay ? (
                        <ArrowDownLeft className="w-4 h-4" />
                      ) : (
                        <Package className="w-4 h-4" />
                      )}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900 text-sm">
                          {tx.customer_name || tx.product_name || 'Counter Transaction'}
                        </span>
                        <span
                          className={`text-[10px] font-bold uppercase px-1.5 py-0.2 rounded ${
                            isCredit
                              ? 'bg-red-100 text-red-800'
                              : isRepay
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-blue-100 text-blue-800'
                          }`}
                        >
                          {tx.type}
                        </span>
                      </div>
                      {tx.original_transcript && (
                        <p className="text-slate-500 italic mt-0.5">
                          "{tx.original_transcript}"
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      {tx.amount > 0 && (
                        <span
                          className={`text-sm font-black block ${
                            isCredit ? 'text-red-600' : 'text-emerald-600'
                          }`}
                        >
                          {isCredit ? '+' : '-'}₹{tx.amount.toLocaleString('en-IN')}
                        </span>
                      )}
                      {tx.quantity > 0 && (
                        <span className="text-xs font-bold text-slate-700 block">
                          {isStockIn ? '+' : '-'}{tx.quantity} {tx.unit || 'unit'}
                        </span>
                      )}
                      <span className="text-[10px] text-slate-400">
                        {new Date(tx.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>

                    {tx.status === 'confirmed' && (
                      <button
                        onClick={() => onReverseTx(tx.id)}
                        title="Reverse transaction (Reversal & Audit)"
                        className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                      >
                        <Undo2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="text-center py-8 text-slate-400 text-xs">
            No transactions recorded yet. Tap the microphone to start!
          </div>
        )}
      </div>
    </div>
  );
};
