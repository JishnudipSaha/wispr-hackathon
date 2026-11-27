import React from 'react';
import { Mic } from 'lucide-react';

interface VoiceFloatingTriggerProps {
  onOpenVoiceModal: () => void;
  isListening?: boolean;
}

export const VoiceFloatingTrigger: React.FC<VoiceFloatingTriggerProps> = ({
  onOpenVoiceModal,
  isListening = false
}) => {
  return (
    <div className="fixed bottom-6 inset-x-0 flex justify-center z-30 pointer-events-none px-4">
      <div className="pointer-events-auto flex items-center gap-3 bg-slate-900/90 hover:bg-slate-900 text-white pl-4 pr-2 py-2 rounded-full shadow-2xl border border-amber-500/30 backdrop-blur-lg transition-transform hover:scale-105 active:scale-95">
        <div className="flex flex-col">
          <span className="text-xs font-bold text-amber-400 uppercase tracking-wider">
            Voice Khata • बोलकर हिसाब लिखें
          </span>
          <span className="text-xs text-slate-300 font-medium">
            "Raju ko 300 udhaar..." या "Sharma ji 500 wapas"
          </span>
        </div>

        <button
          onClick={onOpenVoiceModal}
          className="relative w-14 h-14 rounded-full bg-gradient-to-tr from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 flex items-center justify-center shadow-lg shadow-amber-500/50 transition-all"
        >
          {isListening && (
            <span className="absolute inset-0 rounded-full border-2 border-amber-300 animate-ping opacity-75"></span>
          )}
          <Mic className={`w-7 h-7 text-slate-950 ${isListening ? 'animate-bounce' : ''}`} />
        </button>
      </div>
    </div>
  );
};
