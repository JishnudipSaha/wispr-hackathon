import React, { useState, useEffect, useRef } from 'react';
import {
  Mic, MicOff, Check, X, AlertTriangle, ArrowRight,
  Sparkles, RefreshCw, Volume2, ShieldCheck, Edit2, Play, Zap, Radio
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { ParsedOperation, VoiceProcessResponse, VoiceSample } from '../types';
import { api } from '../services/api';
import { soundEffects, speakText, createSpeechRecognizer } from '../utils/speech';

interface VoiceAssistantModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (voiceFeedback: string) => void;
  voiceSamples: VoiceSample[];
  isMuted: boolean;
  selectedLanguage: string;
}

export const VoiceAssistantModal: React.FC<VoiceAssistantModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  voiceSamples,
  isMuted,
  selectedLanguage
}) => {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [interimText, setInterimText] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [isCommitting, setIsCommitting] = useState(false);
  const [autoCommitMode, setAutoCommitMode] = useState(true); // Default to Hands-Free Auto-Commit!
  const [parsedResult, setParsedResult] = useState<VoiceProcessResponse | null>(null);
  const [manualInput, setManualInput] = useState('');
  const [showManual, setShowManual] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const recognizerRef = useRef<any>(null);

  // Initialize Speech Recognition when modal opens
  useEffect(() => {
    if (!isOpen) {
      stopListening();
      resetState();
      return;
    }

    const langCode = selectedLanguage === 'bengali' ? 'bn-IN' : selectedLanguage === 'english' ? 'en-IN' : 'hi-IN';
    recognizerRef.current = createSpeechRecognizer(
      (res) => {
        if (res.isFinal) {
          setTranscript(res.transcript);
          setInterimText('');
          handleProcessTranscript(res.transcript);
        } else {
          setInterimText(res.transcript);
        }
      },
      (err) => {
        console.warn('Speech error:', err);
        setIsListening(false);
      },
      () => {
        setIsListening(false);
      },
      langCode
    );

    return () => {
      if (recognizerRef.current) {
        try {
          recognizerRef.current.abort();
        } catch {}
      }
    };
  }, [isOpen, selectedLanguage]);

  const resetState = () => {
    setTranscript('');
    setInterimText('');
    setParsedResult(null);
    setManualInput('');
    setErrorMessage(null);
  };

  const startListening = () => {
    setErrorMessage(null);
    soundEffects.playMicStart();
    setIsListening(true);
    setParsedResult(null);
    setTranscript('');
    setInterimText('');

    if (recognizerRef.current) {
      try {
        recognizerRef.current.start();
      } catch {
        // Recognition already started or not allowed
      }
    }
  };

  const stopListening = () => {
    setIsListening(false);
    if (recognizerRef.current) {
      try {
        recognizerRef.current.stop();
      } catch {}
    }
  };

  const handleProcessTranscript = async (textToProcess: string) => {
    if (!textToProcess.trim()) return;
    setIsProcessing(true);
    setErrorMessage(null);
    try {
      if (autoCommitMode) {
        // Hands-Free Wispr Flow Auto-Commit Path
        const autoResult = await api.autoCommitVoice(textToProcess, selectedLanguage);
        setTranscript(textToProcess);

        if (autoResult.auto_committed) {
          soundEffects.playSuccessChime();
          confetti({ particleCount: 40, spread: 50, origin: { y: 0.6 } });
          if (!isMuted && autoResult.voice_feedback) {
            await speakText(autoResult.voice_feedback);
          }
          onSuccess(autoResult.voice_feedback);
          onClose();
          return;
        } else if (autoResult.has_clarifications) {
          // Needs clarification before committing
          setParsedResult(autoResult.parsed);
          soundEffects.playWarningTone();
          if (!isMuted && autoResult.voice_feedback) {
            speakText(autoResult.voice_feedback);
          }
        }
      } else {
        // Manual preview path
        const response = await api.processVoice(textToProcess, selectedLanguage);
        setParsedResult(response);
        setTranscript(textToProcess);

        if (response.has_clarifications) {
          soundEffects.playWarningTone();
          if (!isMuted && response.combined_voice_response) {
            speakText(response.combined_voice_response);
          }
        }
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Could not process speech transcript.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleApplyPreset = (sampleText: string) => {
    stopListening();
    setTranscript(sampleText);
    handleProcessTranscript(sampleText);
  };

  const handleEditOperation = (index: number, field: keyof ParsedOperation, value: any) => {
    if (!parsedResult) return;
    const updatedOps = [...parsedResult.operations];
    updatedOps[index] = {
      ...updatedOps[index],
      [field]: value,
      needs_clarification: false,
      clarification_reason: null
    };

    setParsedResult({
      ...parsedResult,
      operations: updatedOps,
      has_clarifications: updatedOps.some((op) => op.needs_clarification)
    });
  };

  const handleCommit = async () => {
    if (!parsedResult || parsedResult.operations.length === 0) return;
    setIsCommitting(true);
    try {
      const result = await api.commitTransactions(parsedResult.operations, transcript);
      soundEffects.playSuccessChime();

      // Trigger celebration confetti
      confetti({
        particleCount: 50,
        spread: 60,
        origin: { y: 0.7 }
      });

      if (!isMuted && result.voice_feedback) {
        await speakText(result.voice_feedback);
      }

      onSuccess(result.voice_feedback);
      onClose();
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to save transaction to ledger.');
    } finally {
      setIsCommitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/70 backdrop-blur-sm animate-fade-in overflow-y-auto">
      <div className="relative w-full max-w-2xl bg-white rounded-3xl shadow-2xl border border-amber-200 overflow-hidden my-auto max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="bg-gradient-to-r from-amber-500 to-amber-600 px-6 py-4 flex items-center justify-between text-white shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-white/20 flex items-center justify-center">
              <Mic className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold leading-tight">
                Voice Khata Assistant • बोलकर हिसाब लिखें
              </h2>
              <p className="text-xs text-amber-100 flex items-center gap-1">
                <span>Multi-action & regional speech enabled</span> • <span className="font-semibold uppercase tracking-wider">{selectedLanguage}</span>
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

        {/* Modal Body */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-4">
          {/* Wispr Flow Hands-Free Toggle Bar */}
          <div className="flex items-center justify-between p-2.5 sm:p-3 bg-slate-900 text-white rounded-2xl border border-slate-800 text-xs">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-lg bg-teal-500/20 text-teal-400 flex items-center justify-center shrink-0">
                <Zap className="w-3.5 h-3.5 text-teal-400" />
              </div>
              <div>
                <span className="font-bold block text-slate-100">
                  Wispr Flow Hands-Free Auto-Update
                </span>
                <span className="text-[11px] text-slate-400">
                  {autoCommitMode ? 'Speech automatically commits without touching buttons' : 'Preview & verify transactions before committing'}
                </span>
              </div>
            </div>

            <button
              onClick={() => setAutoCommitMode(!autoCommitMode)}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none shrink-0 ${
                autoCommitMode ? 'bg-emerald-500' : 'bg-slate-700'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                  autoCommitMode ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          {/* Main Microphone Interaction Circle */}
          <div className="flex flex-col items-center justify-center py-4 bg-gradient-to-b from-amber-50/70 to-slate-50/50 rounded-2xl border border-amber-100/80">
            <div className="relative">
              {isListening && (
                <>
                  <div className="absolute -inset-4 rounded-full bg-amber-400/30 animate-ripple"></div>
                  <div className="absolute -inset-8 rounded-full bg-amber-300/20 animate-ping"></div>
                </>
              )}
              <button
                onClick={isListening ? stopListening : startListening}
                className={`relative w-24 h-24 sm:w-28 sm:h-28 rounded-full flex flex-col items-center justify-center shadow-xl transition-all duration-300 hover:scale-105 active:scale-95 ${
                  isListening
                    ? 'bg-gradient-to-br from-red-500 to-rose-600 text-white ring-8 ring-rose-200 shadow-rose-500/50'
                    : 'bg-gradient-to-br from-amber-500 to-amber-600 text-slate-950 ring-8 ring-amber-100 shadow-amber-500/40'
                }`}
              >
                {isListening ? (
                  <>
                    <MicOff className="w-10 h-10 animate-pulse text-white" />
                    <span className="text-[11px] font-bold mt-1 tracking-wide">TAP TO STOP</span>
                  </>
                ) : (
                  <>
                    <Mic className="w-10 h-10 text-slate-950" />
                    <span className="text-[11px] font-bold mt-1 text-slate-900 tracking-wide">TAP TO SPEAK</span>
                  </>
                )}
              </button>
            </div>

            <p className="mt-4 text-xs font-semibold text-slate-600 flex items-center gap-1.5">
              {isListening ? (
                <span className="inline-flex items-center text-rose-600 font-bold animate-pulse">
                  <span className="w-2 h-2 rounded-full bg-rose-600 mr-1.5"></span>
                  Listening... Aap boliye, hum sun rahe hain
                </span>
              ) : (
                <span>Tap the microphone or select a sample phrase below</span>
              )}
            </p>
          </div>

          {/* Real-time Transcription Box */}
          {(transcript || interimText || isListening) && (
            <div className="bg-slate-900 text-amber-300 p-4 rounded-xl border border-slate-800 shadow-inner">
              <div className="flex items-center justify-between text-xs text-slate-400 pb-1.5 mb-1.5 border-b border-slate-800">
                <span className="flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                  Wispr Flow Speech Engine • Live Transcript
                </span>
                {parsedResult?.detected_language && (
                  <span className="text-amber-400 font-bold uppercase text-[10px] tracking-wider px-2 py-0.5 rounded bg-slate-800">
                    {parsedResult.detected_language}
                  </span>
                )}
              </div>
              <p className="text-sm sm:text-base font-medium text-slate-100 min-h-[32px]">
                {transcript}
                {interimText && <span className="text-slate-400 italic"> {interimText}...</span>}
                {!transcript && !interimText && isListening && (
                  <span className="text-slate-500 italic">Say anything like "Raju ko 300 udhaar"...</span>
                )}
              </p>
            </div>
          )}

          {/* Quick Voice Demo Chips */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1">
                <Play className="w-3.5 h-3.5 text-amber-600 fill-amber-600" />
                Quick Voice Test Chips (Try Natural Sentences)
              </span>
              <button
                onClick={() => setShowManual(!showManual)}
                className="text-xs text-amber-700 hover:text-amber-800 font-semibold underline"
              >
                {showManual ? 'Hide manual typing' : 'Type instead'}
              </button>
            </div>

            {/* Manual Typing input fallback */}
            {showManual && (
              <div className="flex gap-2">
                <input
                  type="text"
                  value={manualInput}
                  onChange={(e) => setManualInput(e.target.value)}
                  placeholder="e.g. Raju ko 300 ka udhaar, Suman ne 200 cash diye"
                  className="flex-1 px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleProcessTranscript(manualInput);
                  }}
                />
                <button
                  onClick={() => handleProcessTranscript(manualInput)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white text-xs font-semibold rounded-lg"
                >
                  Analyze
                </button>
              </div>
            )}

            <div className="flex flex-wrap gap-1.5 sm:gap-2">
              {voiceSamples.map((sample) => (
                <button
                  key={sample.id}
                  onClick={() => handleApplyPreset(sample.transcript)}
                  className="text-left text-xs bg-amber-50/80 hover:bg-amber-100/90 border border-amber-200/80 text-amber-950 px-2.5 py-1.5 rounded-lg transition-colors flex items-center gap-1.5"
                >
                  <span className="text-[10px] font-bold bg-amber-200 text-amber-900 px-1 py-0.5 rounded">
                    {sample.language}
                  </span>
                  <span className="font-medium truncate max-w-[240px] sm:max-w-[340px]">
                    "{sample.transcript}"
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Loading Indicator */}
          {isProcessing && (
            <div className="flex items-center justify-center gap-2 py-4 text-amber-700 font-semibold text-sm">
              <RefreshCw className="w-5 h-5 animate-spin text-amber-600" />
              <span>Interpreting intent, customer entities & inventory actions...</span>
            </div>
          )}

          {/* Error Message */}
          {errorMessage && (
            <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl text-xs flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-red-500 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Extracted Operations Cards */}
          {parsedResult && parsedResult.operations.length > 0 && (
            <div className="space-y-3 pt-2 border-t border-slate-200">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  Extracted Operations ({parsedResult.operations.length})
                </span>
                <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                  Confidence: {Math.round(parsedResult.overall_confidence * 100)}%
                </span>
              </div>

              {/* Clarification Alert if ambiguous */}
              {parsedResult.has_clarifications && (
                <div className="bg-amber-50 border-l-4 border-amber-500 p-3 rounded-r-xl">
                  <div className="flex items-start gap-2">
                    <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-xs font-bold text-amber-900">
                        Clarification Required Before Committing
                      </p>
                      <p className="text-xs text-amber-800 mt-0.5">
                        {parsedResult.combined_voice_response || 'Some transaction details are ambiguous. Please complete or adjust below.'}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Operations List */}
              <div className="space-y-2.5">
                {parsedResult.operations.map((op, idx) => {
                  const isCredit = op.intent === 'credit';
                  const isRepay = op.intent === 'repayment';
                  const isStockIn = op.intent === 'stock_in';
                  const isStockOut = op.intent === 'stock_out';
                  const isInquiry = op.intent === 'balance_inquiry';
                  const isAdjustment = op.intent === 'adjustment';

                  let badgeColor = 'bg-slate-100 text-slate-800 border-slate-300';
                  let badgeLabel = 'Action';
                  if (isCredit) {
                    badgeColor = 'bg-red-100 text-red-800 border-red-300';
                    badgeLabel = 'Udhaar (Credit)';
                  } else if (isRepay) {
                    badgeColor = 'bg-emerald-100 text-emerald-800 border-emerald-300';
                    badgeLabel = 'Jama (Repayment)';
                  } else if (isStockIn) {
                    badgeColor = 'bg-blue-100 text-blue-800 border-blue-300';
                    badgeLabel = 'Stock Aaya (In)';
                  } else if (isStockOut) {
                    badgeColor = 'bg-amber-100 text-amber-800 border-amber-300';
                    badgeLabel = 'Stock Bika (Out)';
                  } else if (isInquiry) {
                    badgeColor = 'bg-purple-100 text-purple-800 border-purple-300';
                    badgeLabel = 'Baki Inquiry';
                  } else if (isAdjustment) {
                    badgeColor = 'bg-orange-100 text-orange-800 border-orange-300';
                    badgeLabel = 'Balance Adjustment';
                  }

                  return (
                    <div
                      key={op.operation_id || idx}
                      className={`p-3.5 rounded-xl border transition-all ${
                        op.needs_clarification
                          ? 'border-amber-400 bg-amber-50/50 shadow-sm'
                          : 'border-slate-200 bg-white hover:border-slate-300 shadow-sm'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <div className="flex items-center gap-2">
                          <span className={`text-[11px] font-bold uppercase px-2 py-0.5 rounded-md border ${badgeColor}`}>
                            {badgeLabel}
                          </span>
                          <span className="text-xs text-slate-500 italic">
                            "{op.original_segment}"
                          </span>
                        </div>
                        {op.needs_clarification && (
                          <span className="text-[10px] font-bold text-amber-700 bg-amber-100 px-2 py-0.5 rounded">
                            Needs Info
                          </span>
                        )}
                      </div>

                      {/* Fields Grid */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                        {/* Customer or Product */}
                        {(isCredit || isRepay || isInquiry || isAdjustment) && (
                          <div>
                            <label className="text-[10px] font-bold text-slate-500 uppercase">Customer Name</label>
                            <input
                              type="text"
                              value={op.customer_name || ''}
                              onChange={(e) => handleEditOperation(idx, 'customer_name', e.target.value)}
                              placeholder="Customer Name (e.g. Raju)"
                              className="w-full mt-0.5 px-2.5 py-1.5 font-semibold text-slate-900 bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:ring-1 focus:ring-amber-500"
                            />
                          </div>
                        )}

                        {(isStockIn || isStockOut) && (
                          <div>
                            <label className="text-[10px] font-bold text-slate-500 uppercase">Product Name</label>
                            <input
                              type="text"
                              value={op.product_name || ''}
                              onChange={(e) => handleEditOperation(idx, 'product_name', e.target.value)}
                              placeholder="Product (e.g. Chini)"
                              className="w-full mt-0.5 px-2.5 py-1.5 font-semibold text-slate-900 bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:ring-1 focus:ring-amber-500"
                            />
                          </div>
                        )}

                        {/* Amount or Quantity */}
                        {(isCredit || isRepay || isAdjustment) && (
                          <div>
                            <label className="text-[10px] font-bold text-slate-500 uppercase">Amount (₹ INR)</label>
                            <div className="relative mt-0.5">
                              <span className="absolute left-2.5 top-1.5 font-bold text-slate-500">₹</span>
                              <input
                                type="number"
                                value={op.amount || ''}
                                onChange={(e) => handleEditOperation(idx, 'amount', parseFloat(e.target.value) || 0)}
                                placeholder="Amount"
                                className="w-full pl-6 pr-2.5 py-1.5 font-bold text-slate-900 bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:ring-1 focus:ring-amber-500"
                              />
                            </div>
                          </div>
                        )}

                        {(isStockIn || isStockOut) && (
                          <div className="flex gap-1.5">
                            <div className="flex-1">
                              <label className="text-[10px] font-bold text-slate-500 uppercase">Quantity</label>
                              <input
                                type="number"
                                value={op.quantity || ''}
                                onChange={(e) => handleEditOperation(idx, 'quantity', parseFloat(e.target.value) || 0)}
                                placeholder="Qty"
                                className="w-full mt-0.5 px-2.5 py-1.5 font-bold text-slate-900 bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:ring-1 focus:ring-amber-500"
                              />
                            </div>
                            <div className="w-20">
                              <label className="text-[10px] font-bold text-slate-500 uppercase">Unit</label>
                              <input
                                type="text"
                                value={op.unit || ''}
                                onChange={(e) => handleEditOperation(idx, 'unit', e.target.value)}
                                placeholder="kg/pkt"
                                className="w-full mt-0.5 px-2 py-1.5 font-semibold text-slate-900 bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:ring-1 focus:ring-amber-500"
                              />
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Clarification prompt banner if missing */}
                      {op.needs_clarification && (
                        <p className="mt-2 text-xs font-semibold text-amber-800 bg-amber-100/60 p-2 rounded-lg flex items-center gap-1.5">
                          <Volume2 className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                          <span>Clarification: {op.clarification_reason}</span>
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Voice Readout Feedback Quote */}
              {parsedResult.combined_voice_response && (
                <div className="bg-slate-50 border border-slate-200 p-3 rounded-xl flex items-start gap-2 text-xs text-slate-700">
                  <Volume2 className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold text-slate-900 block">Voice Confirmation:</span>
                    <span>"{parsedResult.combined_voice_response}"</span>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="bg-slate-100 px-6 py-3.5 border-t border-slate-200 flex items-center justify-between gap-3 shrink-0">
          <button
            onClick={() => {
              resetState();
              onClose();
            }}
            className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 rounded-xl hover:bg-slate-200 transition-colors"
          >
            Cancel
          </button>

          <div className="flex items-center gap-2">
            {parsedResult && parsedResult.operations.length > 0 && (
              <button
                onClick={handleCommit}
                disabled={isCommitting || parsedResult.has_clarifications}
                className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-xs sm:text-sm shadow-md transition-all ${
                  parsedResult.has_clarifications
                    ? 'bg-slate-300 text-slate-500 cursor-not-allowed'
                    : 'bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white shadow-emerald-600/30'
                }`}
              >
                {isCommitting ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Writing to Khata...</span>
                  </>
                ) : (
                  <>
                    <Check className="w-4 h-4" />
                    <span>Confirm & Commit (हिसाब पक्का करें)</span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
