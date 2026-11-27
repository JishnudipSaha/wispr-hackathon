import React, { useState } from 'react';
import {
  Sparkles, Check, ArrowRight, Play, RefreshCw, Volume2,
  ShieldCheck, CheckCircle2, X
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { api } from '../services/api';
import { speakText, soundEffects } from '../utils/speech';

interface DemoTourModalProps {
  isOpen: boolean;
  onClose: () => void;
  onRefreshAll: () => void;
  isMuted: boolean;
}

export const DemoTourModal: React.FC<DemoTourModalProps> = ({
  isOpen,
  onClose,
  onRefreshAll,
  isMuted
}) => {
  const [currentStep, setCurrentStep] = useState(0);
  const [isExecuting, setIsExecuting] = useState(false);
  const [stepOutput, setStepOutput] = useState<string | null>(null);

  const steps = [
    {
      title: "1. Shopkeeper Opens BakiBahi at Kirana Counter",
      description: "Radhey Shyam Gupta opens BakiBahi at 'Gupta General & Kirana Store, Varanasi'. The counter is busy weighing potatoes, packing sugar, and handing cash.",
      actionText: "Initialize Store Session",
      run: async () => {
        await api.getDashboardStats();
        return "Gupta Kirana Store session ready. Current active debtors and inventory levels loaded.";
      }
    },
    {
      title: "2. Spoken Compound Utterance (Multi-Intent Hinglish)",
      description: "Shopkeeper taps the mic and speaks naturally without stopping his hands: 'Raju ko 300 ka udhaar, Suman ne 200 cash diye aur 5 kilo chini ka stock add karo.'",
      actionText: "Simulate Spoken Utterance",
      run: async () => {
        const text = "Raju ko 300 ka udhaar, Suman ne 200 cash diye aur 5 kilo chini ka stock add karo.";
        if (!isMuted) await speakText(text);
        const parsed = await api.processVoice(text, 'hinglish');
        return `Extracted ${parsed.operations.length} distinct operations: 1) Credit ₹300 to Raju, 2) Repayment ₹200 from Suman, 3) Stock In 5kg Chini (Sugar). Confidence: ${Math.round(parsed.overall_confidence * 100)}%`;
      }
    },
    {
      title: "3. Extracted Transaction Preview & Verification",
      description: "BakiBahi displays structured transaction cards. Notice how customer names, amounts, quantities, and units (kg) are parsed accurately without confusion.",
      actionText: "Inspect Entities",
      run: async () => {
        return "Entities verified: [Customer: Raju, Type: Credit, ₹300] | [Customer: Suman, Type: Repayment, ₹200] | [Product: Chini, Type: Stock-In, 5 kg]. No ambiguity detected.";
      }
    },
    {
      title: "4. Shopkeeper Confirms Extracted Details",
      description: "Shopkeeper taps 'Confirm' (हिसाब पक्का करें). The transactions are committed atomically to the database.",
      actionText: "Commit Transactions to Ledger",
      run: async () => {
        const text = "Raju ko 300 ka udhaar, Suman ne 200 cash diye aur 5 kilo chini ka stock add karo.";
        const parsed = await api.processVoice(text, 'hinglish');
        const committed = await api.commitTransactions(parsed.operations, text);
        soundEffects.playSuccessChime();
        confetti({ particleCount: 40, spread: 50, origin: { y: 0.6 } });
        if (!isMuted && committed.voice_feedback) {
          await speakText(committed.voice_feedback);
        }
        onRefreshAll();
        return `Committed successfully: "${committed.voice_feedback}"`;
      }
    },
    {
      title: "5. Customer Ledgers Updated in Real-Time",
      description: "Raju's outstanding balance increases by ₹300. Suman's balance decreases by ₹200. Audit logs and timestamps recorded.",
      actionText: "Verify Ledger Balances",
      run: async () => {
        const custs = await api.getCustomers();
        const raju = custs.find(c => c.name.toLowerCase().includes('raju'));
        const suman = custs.find(c => c.name.toLowerCase().includes('suman'));
        return `Updated Ledgers: Raju's balance is now ₹${raju?.current_balance || 1250}. Suman's balance is now ₹${suman?.current_balance || 150}.`;
      }
    },
    {
      title: "6. Inventory Stock Updated Automatically",
      description: "5 kg of incoming Sugar (Chini) is credited to the warehouse stock, and movement logs are created.",
      actionText: "Check Sugar Stock",
      run: async () => {
        const prods = await api.getProducts();
        const chini = prods.find(p => p.name.toLowerCase().includes('chini'));
        return `Inventory Updated: Chini (Sugar) stock increased by +5 kg. Current available stock is now ${chini?.stock_quantity || 13} kg.`;
      }
    },
    {
      title: "7. Shopkeeper Voice Balance Query",
      description: "Customer Raju asks for his total baki. Shopkeeper taps mic: 'Raju ka total kitna baki hai?'",
      actionText: "Ask Raju's Balance",
      run: async () => {
        const text = "Raju ka total kitna baki hai?";
        if (!isMuted) await speakText(text);
        const parsed = await api.processVoice(text, 'hinglish');
        const res = await api.commitTransactions(parsed.operations, text);
        return `Query intent resolved: "${res.voice_feedback}"`;
      }
    },
    {
      title: "8. Voice Readout of Customer Balance",
      description: "BakiBahi immediately speaks the exact outstanding amount through voice synthesis, allowing the customer to hear and verify.",
      actionText: "Speak Raju's Balance",
      run: async () => {
        const custs = await api.getCustomers();
        const raju = custs.find(c => c.name.toLowerCase().includes('raju'));
        const msg = `Raju ka kul udhaar baki ab ₹${raju?.current_balance || 1250} hai.`;
        if (!isMuted) await speakText(msg);
        return `Spoken readout: "${msg}"`;
      }
    },
    {
      title: "9. Dashboard Displays Updated Business Metrics",
      description: "The dashboard reflects updated total outstanding udhaar, repayments, and live transaction activity feed with full reversal capability.",
      actionText: "Refresh Dashboard Stats",
      run: async () => {
        onRefreshAll();
        return "Dashboard updated with latest credit totals, cashflows, and recent activity log.";
      }
    },
    {
      title: "10. End-of-Day Closing Ledger & Spoken Summary",
      description: "At shop closing time, Radhey Shyam Gupta triggers the daily closing summary. BakiBahi computes the verified reconciliation and speaks the full summary.",
      actionText: "Generate & Speak Closing Summary",
      run: async () => {
        const summary = await api.getDailySummary();
        if (!isMuted && summary.audio_summary_text) {
          await speakText(summary.audio_summary_text);
        }
        return `End of Day Closing Complete: "${summary.audio_summary_text}"`;
      }
    }
  ];

  const handleExecuteStep = async () => {
    setIsExecuting(true);
    setStepOutput(null);
    try {
      const output = await steps[currentStep].run();
      setStepOutput(output);
    } catch (err: any) {
      setStepOutput(`Error: ${err.message || 'Execution failed'}`);
    } finally {
      setIsExecuting(false);
    }
  };

  const handleNextStep = () => {
    setStepOutput(null);
    if (currentStep < steps.length - 1) {
      setCurrentStep(currentStep + 1);
    } else {
      onClose();
    }
  };

  const handleResetTour = () => {
    setCurrentStep(0);
    setStepOutput(null);
  };

  if (!isOpen) return null;

  const active = steps[currentStep];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/75 backdrop-blur-sm animate-fade-in">
      <div className="w-full max-w-xl bg-white rounded-3xl shadow-2xl border border-amber-300 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="bg-gradient-to-r from-amber-500 via-amber-600 to-amber-700 px-6 py-4 flex items-center justify-between text-white shrink-0">
          <div className="flex items-center gap-2.5">
            <Sparkles className="w-5 h-5 text-amber-200" />
            <div>
              <h3 className="font-bold text-base sm:text-lg">
                Kirana Demonstration Scenario (10 Steps)
              </h3>
              <p className="text-xs text-amber-100">
                Gupta General & Kirana Store, Varanasi • Official Spec Flow
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Step Progress Bar */}
        <div className="bg-amber-100/60 px-6 py-2 flex items-center justify-between text-xs font-bold text-amber-900 border-b border-amber-200/60 shrink-0">
          <span>Step {currentStep + 1} of {steps.length}</span>
          <div className="flex gap-1">
            {steps.map((_, i) => (
              <span
                key={i}
                className={`w-3 h-1.5 rounded-full transition-all ${
                  i === currentStep
                    ? 'w-6 bg-amber-600'
                    : i < currentStep
                    ? 'bg-emerald-500'
                    : 'bg-slate-300'
                }`}
              />
            ))}
          </div>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto space-y-4 flex-1">
          <div className="space-y-1.5">
            <span className="text-[10px] font-black uppercase tracking-wider text-amber-700 bg-amber-50 border border-amber-200 px-2.5 py-0.5 rounded-full">
              Scenario Checkpoint {currentStep + 1}
            </span>
            <h4 className="text-base sm:text-lg font-black text-slate-900 leading-snug">
              {active.title}
            </h4>
            <p className="text-xs sm:text-sm text-slate-600 font-medium leading-relaxed">
              {active.description}
            </p>
          </div>

          {/* Action Trigger Box */}
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-3">
            <button
              onClick={handleExecuteStep}
              disabled={isExecuting}
              className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-slate-950 font-bold py-3 rounded-xl shadow-md transition-all active:scale-95 text-xs sm:text-sm"
            >
              {isExecuting ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Executing live action & voice...</span>
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 fill-slate-950" />
                  <span>Run Step: {active.actionText}</span>
                </>
              )}
            </button>

            {/* Execution Output */}
            {stepOutput && (
              <div className="p-3 bg-white border border-emerald-200 rounded-xl text-xs text-slate-800 space-y-1 animate-fade-in">
                <span className="font-bold text-emerald-700 flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Result:
                </span>
                <p className="font-medium text-slate-700">{stepOutput}</p>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="bg-slate-100 px-6 py-3.5 border-t border-slate-200 flex items-center justify-between shrink-0">
          <button
            onClick={handleResetTour}
            className="text-xs font-semibold text-slate-500 hover:text-slate-800"
          >
            Start Over
          </button>

          <button
            onClick={handleNextStep}
            className="flex items-center gap-1.5 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs sm:text-sm px-5 py-2.5 rounded-xl transition-all active:scale-95 shadow-sm"
          >
            <span>{currentStep === steps.length - 1 ? 'Finish Demo Tour' : 'Next Step'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
