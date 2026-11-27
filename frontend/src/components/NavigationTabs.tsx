import React from 'react';
import { LayoutDashboard, BookOpen, Package, ShieldCheck } from 'lucide-react';

export type NavTab = 'dashboard' | 'khata' | 'inventory' | 'reconciliation';

interface NavigationTabsProps {
  activeTab: NavTab;
  onTabChange: (tab: NavTab) => void;
  overdueCount: number;
  lowStockCount: number;
  alertsCount: number;
}

export const NavigationTabs: React.FC<NavigationTabsProps> = ({
  activeTab,
  onTabChange,
  overdueCount,
  lowStockCount,
  alertsCount
}) => {
  const tabs = [
    {
      id: 'dashboard' as NavTab,
      label: 'Dashboard (डैशबोर्ड)',
      icon: LayoutDashboard,
      badge: null,
    },
    {
      id: 'khata' as NavTab,
      label: 'Khata (ग्राहक खाता)',
      icon: BookOpen,
      badge: overdueCount > 0 ? `${overdueCount} due` : null,
      badgeColor: 'bg-red-500 text-white',
    },
    {
      id: 'inventory' as NavTab,
      label: 'Inventory (स्टॉक माल)',
      icon: Package,
      badge: lowStockCount > 0 ? `${lowStockCount} low` : null,
      badgeColor: 'bg-amber-500 text-white',
    },
    {
      id: 'reconciliation' as NavTab,
      label: 'Reconciliation (ऑडिट व हिसाब)',
      icon: ShieldCheck,
      badge: alertsCount > 0 ? `${alertsCount}` : null,
      badgeColor: 'bg-purple-600 text-white',
    },
  ];

  return (
    <div className="flex border-b border-slate-200 bg-white overflow-x-auto px-4 sm:px-6">
      <div className="flex space-x-2 sm:space-x-6 min-w-max">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;

          return (
            <button
              key={tab.id}
              onClick={() => onTabChange(tab.id)}
              className={`flex items-center gap-2 py-3 px-3 text-xs sm:text-sm font-bold border-b-2 transition-all whitespace-nowrap ${
                isActive
                  ? 'border-amber-600 text-amber-700 font-extrabold'
                  : 'border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-300'
              }`}
            >
              <Icon className={`w-4 h-4 ${isActive ? 'text-amber-600' : 'text-slate-400'}`} />
              <span>{tab.label}</span>
              {tab.badge && (
                <span
                  className={`text-[10px] font-black px-1.5 py-0.2 rounded-full ${tab.badgeColor}`}
                >
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};
