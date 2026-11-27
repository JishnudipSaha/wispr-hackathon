import React from 'react';
import { Store, Volume2, VolumeX, Sparkles, RefreshCw, Languages, Smartphone, Radio } from 'lucide-react';
import { ShopSettings } from '../types';

interface HeaderProps {
  shop: ShopSettings;
  currentLanguage: string;
  onLanguageChange: (lang: string) => void;
  isMuted: boolean;
  onToggleMute: () => void;
  onOpenDemoTour: () => void;
  onOpenPhoneRemote: () => void;
  onResetData: () => void;
  isLive: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  shop,
  currentLanguage,
  onLanguageChange,
  isMuted,
  onToggleMute,
  onOpenDemoTour,
  onOpenPhoneRemote,
  onResetData,
  isLive
}) => {
  const languages = [
    { code: 'hinglish', label: 'Hinglish (हिंग्लिश)' },
    { code: 'benglish', label: 'Benglish (বাংলা-English)' },
    { code: 'hindi', label: 'हिंदी (Hindi)' },
    { code: 'english', label: 'Indian English' },
    { code: 'tanglish', label: 'Tanglish (தமிழ்-English)' },
  ];

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-amber-200/60 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-2">
        {/* Shop Branding */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-gradient-to-br from-amber-500 to-amber-700 flex items-center justify-center text-white shadow-md shadow-amber-500/20 shrink-0">
            <Store className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg sm:text-xl font-bold tracking-tight text-slate-900 leading-tight">
                {shop.shop_name}
              </h1>
              <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold ${isLive ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
                <span className={`w-1.5 h-1.5 rounded-full mr-1.5 ${isLive ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'}`}></span>
                {isLive ? 'Live Khata' : 'Standby'}
              </span>
              <span className="hidden md:inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-teal-50 text-teal-700 border border-teal-200">
                <Radio className="w-2.5 h-2.5 text-teal-600 animate-pulse" />
                <span>Wispr Flow Active</span>
              </span>
            </div>
            <p className="text-xs text-slate-500 flex items-center gap-1.5 font-medium">
              <span>{shop.owner_name}</span> • <span>{shop.city}</span>
            </p>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2 sm:gap-2.5">
          {/* Phone Remote Button */}
          <button
            onClick={onOpenPhoneRemote}
            className="flex items-center gap-1.5 bg-slate-900 hover:bg-slate-800 text-amber-400 font-bold text-xs px-3 py-2 rounded-xl border border-amber-400/30 transition-all hover:scale-[1.02] active:scale-[0.98] shadow-sm"
            title="Open Phone Remote - Speak from Phone anywhere in the shop"
          >
            <Smartphone className="w-3.5 h-3.5 text-amber-400" />
            <span className="hidden sm:inline">Phone Remote</span>
            <span className="sm:hidden">Phone</span>
          </button>

          {/* Language Selector Dropdown */}
          <div className="relative flex items-center bg-slate-100 hover:bg-slate-200/80 rounded-lg p-1 transition-colors">
            <Languages className="w-4 h-4 ml-1.5 text-slate-600 hidden sm:block" />
            <select
              value={currentLanguage}
              onChange={(e) => onLanguageChange(e.target.value)}
              className="bg-transparent text-xs font-semibold text-slate-800 py-1 px-2 focus:outline-none cursor-pointer"
            >
              {languages.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.label}
                </option>
              ))}
            </select>
          </div>

          {/* Sound Toggle */}
          <button
            onClick={onToggleMute}
            title={isMuted ? "Unmute Voice" : "Mute Voice"}
            className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors"
          >
            {isMuted ? <VolumeX className="w-4 h-4 text-red-500" /> : <Volume2 className="w-4 h-4 text-emerald-600" />}
          </button>

          {/* Reset Demo Data Button */}
          <button
            onClick={onResetData}
            title="Reset to Initial Demo State"
            className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 transition-colors hidden sm:flex items-center gap-1 text-xs font-medium"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>

          {/* Interactive Demo Tour Button */}
          <button
            onClick={onOpenDemoTour}
            className="flex items-center gap-1.5 bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-700 hover:to-amber-800 text-white font-semibold text-xs sm:text-sm px-3 sm:px-4 py-2 rounded-xl shadow-sm shadow-amber-600/30 transition-all hover:scale-[1.02] active:scale-[0.98]"
          >
            <Sparkles className="w-4 h-4 text-amber-200 animate-pulse" />
            <span>Demo Tour</span>
          </button>
        </div>
      </div>
    </header>
  );
};
