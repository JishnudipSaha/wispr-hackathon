import React, { useState, useEffect } from 'react';
import { Header } from './components/Header';
import { NavigationTabs, NavTab } from './components/NavigationTabs';
import { Dashboard } from './components/Dashboard';
import { KhataView } from './components/KhataView';
import { InventoryView } from './components/InventoryView';
import { ReconciliationView } from './components/ReconciliationView';
import { VoiceAssistantModal } from './components/VoiceAssistantModal';
import { VoiceFloatingTrigger } from './components/VoiceFloatingTrigger';
import { DemoTourModal } from './components/DemoTourModal';
import { PhoneCompanionModal } from './components/PhoneCompanionModal';
import { api } from './services/api';
import {
  Customer, Product, DashboardStats, ReconciliationAlert,
  ShopSettings, VoiceSample
} from './types';
import { Volume2, CheckCircle2 } from 'lucide-react';

export function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [shop, setShop] = useState<ShopSettings>({
    id: 'gupta_kirana_001',
    shop_name: 'Gupta General & Kirana Store',
    owner_name: 'Radhey Shyam Gupta',
    city: 'Varanasi, UP',
    currency: 'INR',
    language_preference: 'hinglish',
    phone: '+91 98390 12345',
    upi_id: 'guptastores@upi'
  });

  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [alerts, setAlerts] = useState<ReconciliationAlert[]>([]);
  const [voiceSamples, setVoiceSamples] = useState<VoiceSample[]>([]);

  const [isVoiceModalOpen, setIsVoiceModalOpen] = useState(false);
  const [isPhoneRemoteOpen, setIsPhoneRemoteOpen] = useState(false);
  const [isDemoTourOpen, setIsDemoTourOpen] = useState(false);
  const [selectedLanguage, setSelectedLanguage] = useState('hinglish');
  const [isMuted, setIsMuted] = useState(false);
  const [isLive, setIsLive] = useState(true);
  const [recentVoiceFeedback, setRecentVoiceFeedback] = useState<string | null>(null);

  useEffect(() => {
    loadAllData();

    // Listen for phone remote updates in real time
    const interval = setInterval(async () => {
      try {
        const res = await api.getPhoneEvent('default_shop_session');
        if (res?.event?.feedback) {
          // If a new phone event was received recently
          const eventTime = new Date(res.event.timestamp).getTime();
          if (Date.now() - eventTime < 3500) {
            setRecentVoiceFeedback(`Phone Remote: "${res.event.feedback}"`);
            loadAllData();
          }
        }
      } catch {}
    }, 2500);

    return () => clearInterval(interval);
  }, []);

  const loadAllData = async () => {
    try {
      const [
        shopRes,
        statsRes,
        customersRes,
        productsRes,
        alertsRes,
        samplesRes
      ] = await Promise.all([
        api.getShopDetails(),
        api.getDashboardStats(),
        api.getCustomers(),
        api.getProducts(),
        api.getReconciliationAlerts(),
        api.getVoiceSamples()
      ]);

      setShop(shopRes);
      setStats(statsRes);
      setCustomers(customersRes);
      setProducts(productsRes);
      setAlerts(alertsRes);
      setVoiceSamples(samplesRes);
      setIsLive(true);
    } catch (err) {
      console.warn('API error, working in local mode:', err);
      setIsLive(false);
    }
  };

  const handleReverseTx = async (txId: string) => {
    if (!confirm('Are you sure you want to reverse this transaction?')) return;
    try {
      await api.reverseTransaction(txId);
      loadAllData();
    } catch (err: any) {
      alert(err.message || 'Failed to reverse transaction');
    }
  };

  const handleResetData = async () => {
    if (!confirm('Reset all Khata data back to initial Kirana Store seed state?')) return;
    try {
      await api.resetDemoData();
      await loadAllData();
      alert('Demo data successfully reset!');
    } catch {
      alert('Failed to reset demo data');
    }
  };

  const handleVoiceSuccess = (feedback: string) => {
    setRecentVoiceFeedback(feedback);
    loadAllData();
    setTimeout(() => {
      setRecentVoiceFeedback(null);
    }, 6000);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col text-slate-900 pb-24">
      {/* Top Header */}
      <Header
        shop={shop}
        currentLanguage={selectedLanguage}
        onLanguageChange={setSelectedLanguage}
        isMuted={isMuted}
        onToggleMute={() => setIsMuted(!isMuted)}
        onOpenDemoTour={() => setIsDemoTourOpen(true)}
        onOpenPhoneRemote={() => setIsPhoneRemoteOpen(true)}
        onResetData={handleResetData}
        isLive={isLive}
      />

      {/* Navigation Tabs */}
      <NavigationTabs
        activeTab={activeTab}
        onTabChange={setActiveTab}
        overdueCount={stats?.overdue_customers_count || 0}
        lowStockCount={stats?.low_stock_alerts_count || 0}
        alertsCount={alerts.length}
      />

      {/* Feedback Notification Banner */}
      {recentVoiceFeedback && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 w-full pt-4">
          <div className="bg-emerald-50 border border-emerald-200 text-emerald-900 px-4 py-3 rounded-2xl flex items-center justify-between shadow-sm animate-fade-in text-xs sm:text-sm">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
              <span className="font-semibold">
                Voice Entry Recorded: "{recentVoiceFeedback}"
              </span>
            </div>
            <button
              onClick={() => setRecentVoiceFeedback(null)}
              className="text-emerald-700 hover:text-emerald-900 text-xs font-bold"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* Main Content View Container */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 w-full flex-1">
        {activeTab === 'dashboard' && (
          <Dashboard
            stats={stats}
            onOpenVoice={() => setIsVoiceModalOpen(true)}
            onNavigateToKhata={() => setActiveTab('khata')}
            onNavigateToInventory={() => setActiveTab('inventory')}
            onNavigateToReconciliation={() => setActiveTab('reconciliation')}
            onReverseTx={handleReverseTx}
          />
        )}

        {activeTab === 'khata' && (
          <KhataView
            customers={customers}
            onRefresh={loadAllData}
            onOpenVoice={() => setIsVoiceModalOpen(true)}
            isMuted={isMuted}
          />
        )}

        {activeTab === 'inventory' && (
          <InventoryView
            products={products}
            onRefresh={loadAllData}
            onOpenVoice={() => setIsVoiceModalOpen(true)}
          />
        )}

        {activeTab === 'reconciliation' && (
          <ReconciliationView
            alerts={alerts}
            onRefresh={loadAllData}
            isMuted={isMuted}
          />
        )}
      </main>

      {/* Centerpiece Floating Sticky Voice Bar */}
      <VoiceFloatingTrigger
        onOpenVoiceModal={() => setIsVoiceModalOpen(true)}
      />

      {/* Voice Assistant Modal */}
      <VoiceAssistantModal
        isOpen={isVoiceModalOpen}
        onClose={() => setIsVoiceModalOpen(false)}
        onSuccess={handleVoiceSuccess}
        voiceSamples={voiceSamples}
        isMuted={isMuted}
        selectedLanguage={selectedLanguage}
      />

      {/* Phone Companion Remote Modal */}
      <PhoneCompanionModal
        isOpen={isPhoneRemoteOpen}
        onClose={() => setIsPhoneRemoteOpen(false)}
        onSuccess={handleVoiceSuccess}
        isMuted={isMuted}
      />

      {/* Guided 10-Step Demo Tour Modal */}
      <DemoTourModal
        isOpen={isDemoTourOpen}
        onClose={() => setIsDemoTourOpen(false)}
        onRefreshAll={loadAllData}
        isMuted={isMuted}
      />
    </div>
  );
}

export default App;
