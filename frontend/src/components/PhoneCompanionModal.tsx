import React, { useState } from 'react';
import {
  Smartphone, Mic, MicOff, Check, X, Sparkles, Volume2,
  RefreshCw, Radio, Zap, ShieldCheck, ArrowRight, CornerDownLeft
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { api } from '../services/api';
import { speakText, soundEffects } from '../utils/speech';

interface PhoneCompanionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (feedback: string) => void;
  isMuted: boolean;
}

export const PhoneCompanionModal: React.FC<PhoneCompanionModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  isMuted
}) => {
  const [isListening, setIsListening] = useState(false);
  const [phoneTranscript, setPhoneTranscript] = useState('');
  const [isAutoCommitting, setIsAutoCommitting] = useState(false);
  const [lastCommittedResult, setLastCommittedResult] = useState<any>(null);
  const [selectedLanguage, setSelectedLanguage] = useState('hinglish');

  const samplePhoneUtterances = [
    {
      label: 'Hinglish Multi-Action',
      text: 'Raju ko 300 ka udhaar, Suman ne 200 cash diye aur 5 kilo chini ka stock add karo.',
      lang: 'hinglish'
    },
    {
      label: 'Benglish (Bangla + English)',
      text: 'Sharma kaku ke 500 taka credit dao ar 2 packet chawal add koro.',
      lang: 'benglish'
    },
    {
      label: 'Devanagari Hindi',
      text: 'राजू को 300 रुपये का उधार लिख दो',
      lang: 'hindi'
    },
    {
      label: 'Indian English',
      text: 'Add 300 rupees credit to Raju, Suman paid 200 cash, and add 5 kg sugar stock.',
      lang: 'english'
    },
    {
      label: 'Voice Balance Query',
      text: 'Raju ka total kitna baki hai?',
      lang: 'hinglish'
    }
  ];

  if (!isOpen) return null;

  const handleSimulatePhoneVoice = async (text: string, lang = 'hinglish') => {
    setPhoneTranscript(text);
    setIsAutoCommitting(true);
    setLastCommittedResult(null);

    try {
      soundEffects.playMicStart();
      if (!isMuted) {
        // Speak what the user is saying on phone
        await speakText(text);
      }

      // Automatically commit to ledger through Wispr Flow hands-free endpoint
      const result = await api.autoCommitVoice(text, lang);
      setLastCommittedResult(result);

      if (result.auto_committed) {
        soundEffects.playSuccessChime();
        confetti({ particleCount: 35, spread: 45, origin: { y: 0.6 } });
        if (!isMuted && result.voice_feedback) {
          await speakText(result.voice_feedback);
        }
        onSuccess(result.voice_feedback);
      } else if (result.has_clarifications) {
        soundEffects.playWarningTone();
        if (!isMuted && result.voice_feedback) {
          await speakText(result.voice_feedback);
        }
      }
    } catch (err: any) {
      alert(err.message || 'Error auto-updating ledger from phone');
    } finally {
      setIsAutoCommitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/80 backdrop-blur-sm animate-fade-in overflow-y-auto">
      <div className="relative w-full max-w-md bg-slate-900 text-white rounded-[40px] shadow-2xl border-4 border-slate-700 overflow-hidden flex flex-col my-auto max-h-[92vh]">
        {/* Smartphone Notch Bar */}
        <div className="bg-slate-950 pt-3 pb-2 px-6 flex items-center justify-between text-xs text-slate-400 shrink-0">
          <span className="font-bold text-[11px] text-white">09:41</span>
          <div className="w-20 h-4 bg-slate-800 rounded-full mx-auto"></div>
          <div className="flex items-center gap-1.5">
            <Radio className="w-3.5 h-3.5 text-emerald-400 animate-pulse" />
            <span className="text-[10px] font-bold text-emerald-400">Wispr Flow Live</span>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-full bg-slate-800 hover:bg-slate-700 text-white ml-2"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Smartphone Header */}
        <div className="bg-gradient-to-r from-amber-600 to-amber-700 px-5 py-3 flex items-center justify-between shrink-0">
          <div>
            <h3 className="font-extrabold text-sm sm:text-base leading-tight">
              BakiBahi Phone Remote
            </h3>
            <p className="text-[11px] text-amber-100 flex items-center gap-1">
              <span>Gupta General & Kirana Store</span> • <span className="font-bold">Counter Synced</span>
            </p>
          </div>
          <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center">
            <Smartphone className="w-4 h-4 text-white" />
          </div>
        </div>

        {/* Smartphone Body */}
        <div className="p-4 sm:p-5 overflow-y-auto space-y-4 flex-1">
          {/* Hands-Free Banner */}
          <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-2xl p-3 flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-emerald-500 text-slate-950 flex items-center justify-center shrink-0">
              <Zap className="w-4 h-4 fill-slate-950" />
            </div>
            <div>
              <p className="text-xs font-bold text-emerald-400">
                ⚡ Hands-Free Auto-Commit Active
              </p>
              <p className="text-[11px] text-slate-300">
                Speak on your phone anywhere in the shop. Ledger updates automatically without touching buttons!
              </p>
            </div>
          </div>

          {/* Large Phone Microphone Interaction Button */}
          <div className="flex flex-col items-center justify-center py-5 bg-slate-950/60 rounded-3xl border border-slate-800">
            <div className="relative">
              {isAutoCommitting && (
                <div className="absolute -inset-4 rounded-full bg-amber-500/30 animate-ping"></div>
              )}
              <button
                onClick={() =>
                  handleSimulatePhoneVoice(
                    'Raju ko 300 ka udhaar, Suman ne 200 cash diye aur 5 kilo chini ka stock add karo.',
                    selectedLanguage
                  )
                }
                disabled={isAutoCommitting}
                className="w-20 h-20 rounded-full bg-gradient-to-tr from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 flex flex-col items-center justify-center shadow-lg shadow-amber-500/40 transition-transform active:scale-95"
              >
                {isAutoCommitting ? (
                  <RefreshCw className="w-8 h-8 animate-spin text-slate-950" />
                ) : (
                  <Mic className="w-8 h-8 text-slate-950" />
                )}
              </button>
            </div>

            <p className="text-xs font-bold text-slate-200 mt-3 flex items-center gap-1.5">
              <span>{isAutoCommitting ? 'Wispr Flow processing & auto-updating...' : 'Tap & Speak on Phone'}</span>
            </p>
            <p className="text-[11px] text-slate-400 text-center px-4 mt-0.5">
              Works in Hindi, English, Hinglish, Benglish, or any Indian dialect
            </p>
          </div>

          {/* Transcript / Spoken Preview */}
          {phoneTranscript && (
            <div className="bg-slate-950 p-3.5 rounded-2xl border border-slate-800 space-y-2">
              <div className="flex items-center justify-between text-[11px] text-slate-400">
                <span className="flex items-center gap-1 text-amber-400 font-semibold">
                  <Sparkles className="w-3 h-3 text-amber-400" />
                  Wispr Flow Phone Transcript:
                </span>
              </div>
              <p className="text-xs sm:text-sm font-medium text-amber-200 italic">
                "{phoneTranscript}"
              </p>

              {/* Status Output */}
              {lastCommittedResult && (
                <div
                  className={`mt-2 p-2.5 rounded-xl border text-xs ${
                    lastCommittedResult.auto_committed
                      ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-200'
                      : 'bg-amber-950/60 border-amber-500/40 text-amber-200'
                  }`}
                >
                  <div className="flex items-center gap-1.5 font-bold mb-1">
                    {lastCommittedResult.auto_committed ? (
                      <>
                        <ShieldCheck className="w-4 h-4 text-emerald-400" />
                        <span>Automatically Committed to Ledger & Inventory!</span>
                      </>
                    ) : (
                      <>
                        <Volume2 className="w-4 h-4 text-amber-400" />
                        <span>Clarification Required:</span>
                      </>
                    )}
                  </div>
                  <p className="text-[11px] font-medium leading-relaxed">
                    {lastCommittedResult.voice_feedback}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Vernacular Language Test Utterances */}
          <div className="space-y-2">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
              Test Phone Spoken Dialects (Tap to Run):
            </span>
            <div className="space-y-1.5">
              {samplePhoneUtterances.map((sample, idx) => (
                <button
                  key={idx}
                  onClick={() => handleSimulatePhoneVoice(sample.text, sample.lang)}
                  disabled={isAutoCommitting}
                  className="w-full text-left p-2.5 rounded-xl bg-slate-800/80 hover:bg-slate-800 border border-slate-700 text-xs transition-colors flex items-center justify-between gap-2 group"
                >
                  <div className="truncate">
                    <span className="text-[10px] font-bold text-amber-400 block">
                      {sample.label}
                    </span>
                    <span className="text-slate-200 font-medium truncate block">
                      "{sample.text}"
                    </span>
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-amber-400 shrink-0" />
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Smartphone Bottom Navigation Bar */}
        <div className="bg-slate-950 p-3 border-t border-slate-800 text-center shrink-0">
          <div className="w-24 h-1 bg-slate-700 rounded-full mx-auto"></div>
        </div>
      </div>
    </div>
  );
};
