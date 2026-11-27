import React, { useState, useEffect } from 'react';
import {
  ShieldAlert, AlertTriangle, CheckCircle2, Volume2, Download,
  Printer, ArrowUpRight, ArrowDownLeft, Clock, RefreshCw, FileText
} from 'lucide-react';
import { ReconciliationAlert, DailySummary } from '../types';
import { api } from '../services/api';
import { speakText } from '../utils/speech';

interface ReconciliationViewProps {
  alerts: ReconciliationAlert[];
  onRefresh: () => void;
  isMuted: boolean;
}

export const ReconciliationView: React.FC<ReconciliationViewProps> = ({
  alerts,
  onRefresh,
  isMuted
}) => {
  const [dailySummary, setDailySummary] = useState<DailySummary | null>(null);
  const [isLoadingSummary, setIsLoadingSummary] = useState(false);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);

  useEffect(() => {
    loadDailySummary();
  }, []);

  const loadDailySummary = async () => {
    setIsLoadingSummary(true);
    try {
      const summary = await api.getDailySummary();
      setDailySummary(summary);
    } catch {
      // fallback
    } finally {
      setIsLoadingSummary(false);
    }
  };

  const handleResolveAlert = async (id: string) => {
    try {
      await api.resolveAlert(id);
      onRefresh();
    } catch {
      // error handling
    }
  };

  const handlePlayVoiceSummary = async () => {
    if (!dailySummary?.audio_summary_text) return;
    setIsPlayingAudio(true);
    await speakText(dailySummary.audio_summary_text);
    setIsPlayingAudio(false);
  };

  const handleExportCSV = () => {
    if (!dailySummary) return;
    const csvContent =
      "data:text/csv;charset=utf-8," +
      [
        ["BakiBahi - Daily Closing Reconciliation Statement", ""],
        ["Date", dailySummary.date],
        ["Total Credit Given (₹)", dailySummary.total_credit_given],
        ["Total Repayments Collected (₹)", dailySummary.total_repaid],
        ["Net Cash Collected (₹)", dailySummary.net_cash_collected],
        ["Total Transactions", dailySummary.transaction_count],
        ["Active Debtors", dailySummary.unique_customers_count],
        ["Low Stock Items", dailySummary.low_stock_count],
      ]
        .map((e) => e.join(","))
        .join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `BakiBahi_Closing_Report_${dailySummary.date}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      {/* Daily Closing Summary Banner & Spoken Audio Report */}
      <div className="bg-gradient-to-br from-slate-900 to-slate-800 text-white p-5 sm:p-6 rounded-2xl shadow-lg border border-slate-700">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-700">
          <div>
            <span className="text-[10px] font-bold text-amber-400 uppercase tracking-wider bg-amber-400/10 border border-amber-400/20 px-2 py-0.5 rounded-full inline-flex items-center gap-1">
              <Clock className="w-3 h-3 text-amber-400" />
              Verified Daily Closing Ledger
            </span>
            <h3 className="text-xl font-black mt-1">
              End-of-Day Business Summary (दैनिक हिसाब किताब)
            </h3>
            <p className="text-xs text-slate-300">
              Mathematically validated from recorded ledger transactions without fabricated numbers.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handlePlayVoiceSummary}
              disabled={isPlayingAudio || !dailySummary}
              className="flex items-center gap-1.5 bg-amber-500 hover:bg-amber-600 active:scale-95 text-slate-950 font-bold px-4 py-2 rounded-xl text-xs sm:text-sm shadow-md transition-all"
            >
              <Volume2 className={`w-4 h-4 ${isPlayingAudio ? 'animate-bounce text-slate-950' : ''}`} />
              <span>{isPlayingAudio ? 'Speaking Summary...' : 'Play Voice Summary'}</span>
            </button>

            <button
              onClick={handleExportCSV}
              className="p-2 bg-slate-700 hover:bg-slate-600 text-white rounded-xl text-xs transition-colors"
              title="Download Report CSV"
            >
              <Download className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Closing Metrics Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4">
          <div className="bg-slate-800/80 p-3 rounded-xl border border-slate-700">
            <span className="text-[10px] font-bold text-red-400 uppercase block">Total Credit Given</span>
            <span className="text-lg font-black text-white">₹{dailySummary?.total_credit_given.toLocaleString('en-IN') || 0}</span>
          </div>

          <div className="bg-slate-800/80 p-3 rounded-xl border border-slate-700">
            <span className="text-[10px] font-bold text-emerald-400 uppercase block">Repayments Collected</span>
            <span className="text-lg font-black text-white">₹{dailySummary?.total_repaid.toLocaleString('en-IN') || 0}</span>
          </div>

          <div className="bg-slate-800/80 p-3 rounded-xl border border-slate-700">
            <span className="text-[10px] font-bold text-amber-400 uppercase block">Net Cash Inflow</span>
            <span className="text-lg font-black text-white">₹{dailySummary?.net_cash_collected.toLocaleString('en-IN') || 0}</span>
          </div>

          <div className="bg-slate-800/80 p-3 rounded-xl border border-slate-700">
            <span className="text-[10px] font-bold text-purple-400 uppercase block">Active Debtors</span>
            <span className="text-lg font-black text-white">{dailySummary?.unique_customers_count || 0} customers</span>
          </div>
        </div>

        {/* Spoken Text Preview */}
        {dailySummary?.audio_summary_text && (
          <div className="mt-4 p-3 bg-slate-950/60 rounded-xl border border-slate-700/80 text-xs text-amber-200/90 font-medium italic">
            "{dailySummary.audio_summary_text}"
          </div>
        )}
      </div>

      {/* Reconciliation Anomaly Alerts Section */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-amber-600" />
            <div>
              <h4 className="text-sm font-bold text-slate-900">
                Anomaly Detection & Risk Flags ({alerts.length})
              </h4>
              <p className="text-xs text-slate-500">
                Automated detection of duplicates, unusually large credits, and rising balances
              </p>
            </div>
          </div>
          <button
            onClick={onRefresh}
            className="p-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-lg text-xs flex items-center gap-1 font-semibold"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Re-check</span>
          </button>
        </div>

        {/* Alerts List */}
        <div className="space-y-3">
          {alerts.map((alt) => {
            const isHigh = alt.severity === 'high';
            const isMedium = alt.severity === 'medium';

            return (
              <div
                key={alt.id}
                className={`p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                  isHigh
                    ? 'border-red-200 bg-red-50/40'
                    : isMedium
                    ? 'border-amber-200 bg-amber-50/40'
                    : 'border-slate-200 bg-slate-50/50'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div
                    className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                      isHigh ? 'bg-red-100 text-red-600' : 'bg-amber-100 text-amber-600'
                    }`}
                  >
                    <AlertTriangle className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h5 className="font-bold text-xs sm:text-sm text-slate-900">
                        {alt.title}
                      </h5>
                      <span
                        className={`text-[9px] font-extrabold uppercase px-1.5 py-0.2 rounded ${
                          isHigh ? 'bg-red-100 text-red-800' : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {alt.severity} risk
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 mt-0.5">
                      {alt.description}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                  <button
                    onClick={() => handleResolveAlert(alt.id)}
                    className="flex items-center gap-1 px-3 py-1.5 bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 font-semibold text-xs rounded-lg transition-colors shadow-2xs"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Acknowledge / Dismiss</span>
                  </button>
                </div>
              </div>
            );
          })}

          {alerts.length === 0 && (
            <div className="p-8 text-center bg-slate-50 rounded-xl text-slate-500 text-xs">
              <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
              <span>All recorded khata entries and inventory transactions are reconciled. No anomalies detected!</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
