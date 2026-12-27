import React, { useState, useEffect } from 'react';
import {
  CommunicationObjective,
  RecipientType,
  TonalAdjustment,
  GeneratedResponses,
  ResponseLevel,
  PageTab,
} from '../types';
import {
  Sparkles,
  RotateCcw,
  Copy,
  Check,
  Bookmark,
  Share2,
  Edit3,
  SlidersHorizontal,
  Info,
  RefreshCw,
  Lightbulb,
  AlertTriangle,
  CheckCircle2,
  Download,
} from 'lucide-react';

interface ResponseStudioProps {
  initialSituation?: string;
  initialObjective?: CommunicationObjective;
  initialRecipient?: RecipientType;
  onClearInitialSituation?: () => void;
  onSaveToBoard: (item: {
    text: string;
    situation: string;
    whyItWorks?: string;
    level: ResponseLevel;
  }) => void;
  onOpenCreateCard: (text: string, title?: string) => void;
  onCopyText: (text: string) => void;
  isAiLive: boolean;
  setActiveTab: (tab: PageTab) => void;
}

const OBJECTIVES: CommunicationObjective[] = [
  'Set a Boundary',
  'Express Empathy',
  'Decline Gracefully',
  'Ask for What I Need',
  'Apologize Authentically',
  'Give Constructive Feedback',
  'Address Conflict',
  'Follow Up Politely',
];

const RECIPIENTS: RecipientType[] = [
  'Colleague / Boss',
  'Close Friend',
  'Family Member',
  'Partner / Date',
  'Client / Customer',
  'Acquaintance / Other',
];

const ADJUSTMENTS: { id: TonalAdjustment; label: string; desc: string }[] = [
  { id: 'warmer', label: 'Warmer', desc: 'Adds appreciation, care, and softer framing' },
  { id: 'firmer', label: 'Firmer', desc: 'Unambiguous boundary, zero hedging' },
  { id: 'less emotional', label: 'Less Emotional', desc: 'Factual, neutral, and dispassionate' },
  { id: 'more natural', label: 'More Natural', desc: 'Spoken cadence, zero corporate jargon' },
  { id: 'confident', label: 'Confident', desc: 'Decisive, steady, no self-diminishing words' },
  { id: 'direct', label: 'Direct', desc: 'Leads with bottom-line immediately' },
  { id: 'empathetic', label: 'Empathetic', desc: 'Validates other party’s perspective' },
  { id: 'shorter', label: 'Shorter', desc: '1-2 concise, high-impact sentences' },
  { id: 'professional', label: 'Professional', desc: 'Polished executive composure' },
  { id: 'casual', label: 'Casual', desc: 'Relaxed, friendly chat tone' },
];

export const ResponseStudio: React.FC<ResponseStudioProps> = ({
  initialSituation = '',
  initialObjective = 'Set a Boundary',
  initialRecipient = 'Colleague / Boss',
  onClearInitialSituation,
  onSaveToBoard,
  onOpenCreateCard,
  onCopyText,
  isAiLive,
}) => {
  const [situation, setSituation] = useState(initialSituation);
  const [objective, setObjective] = useState<CommunicationObjective>(initialObjective);
  const [recipient, setRecipient] = useState<RecipientType>(initialRecipient);
  const [adjustments, setAdjustments] = useState<TonalAdjustment[]>([]);
  const [customConstraint, setCustomConstraint] = useState('');

  const [isLoading, setIsLoading] = useState(false);
  const [hasGenerated, setHasGenerated] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [generationSource, setGenerationSource] = useState<'gemini-live' | 'curated-fallback' | 'curated-demo'>('curated-demo');
  const [generationModel, setGenerationModel] = useState<string | null>(null);
  const [generationNotice, setGenerationNotice] = useState<string | null>(null);

  const [responses, setResponses] = useState<GeneratedResponses | null>(null);
  const [copiedLevel, setCopiedLevel] = useState<string | null>(null);

  // Editable text states
  const [editingLevel, setEditingLevel] = useState<ResponseLevel | null>(null);
  const [editableTexts, setEditableTexts] = useState<{ [key in ResponseLevel]?: string }>({});

  // Sync when initialSituation changes externally (e.g. clicked from Home or Discover)
  useEffect(() => {
    if (initialSituation) {
      setSituation(initialSituation);
      setObjective(initialObjective);
      setRecipient(initialRecipient);
      setAdjustments([]);
      setCustomConstraint('');
      setHasGenerated(false);
      setResponses(null);
      setEditableTexts({});
      generateResponses(initialSituation, initialObjective, initialRecipient, [], '');
    }
  }, [initialSituation, initialObjective, initialRecipient]);

  // Clear all state cleanly for a New Situation
  const handleStartNewSituation = () => {
    setSituation('');
    setObjective('Set a Boundary');
    setRecipient('Colleague / Boss');
    setAdjustments([]);
    setCustomConstraint('');
    setResponses(null);
    setHasGenerated(false);
    setErrorMsg(null);
    setEditingLevel(null);
    setEditableTexts({});
    setGenerationModel(null);
    setGenerationNotice(null);
    if (onClearInitialSituation) onClearInitialSituation();
  };

  const toggleAdjustment = (adj: TonalAdjustment) => {
    const updated = adjustments.includes(adj)
      ? adjustments.filter((a) => a !== adj)
      : [...adjustments, adj];
    setAdjustments(updated);

    if (hasGenerated && situation.trim()) {
      generateResponses(situation, objective, recipient, updated, customConstraint);
    }
  };

  const generateResponses = async (
    sit: string = situation,
    obj: CommunicationObjective = objective,
    rec: RecipientType = recipient,
    adj: TonalAdjustment[] = adjustments,
    notes: string = customConstraint
  ) => {
    if (!sit.trim()) {
      setErrorMsg('Please describe what happened or what you need to say.');
      return;
    }

    setIsLoading(true);
    setErrorMsg(null);
    // Clear in-place edit cache so new generation text displays freshly
    setEditableTexts({});

    try {
      const res = await fetch('/api/generate-responses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          situation: sit.trim(),
          objective: obj,
          recipient: rec,
          adjustments: adj,
          customNotes: notes.trim(),
        }),
      });

      if (!res.ok) {
        throw new Error(`Server returned status ${res.status}`);
      }

      const payload = await res.json();
      if (payload.data) {
        setResponses(payload.data);
        setGenerationSource(payload.source || 'curated-demo');
        setGenerationModel(payload.model || null);
        setGenerationNotice(payload.notice || null);
        setHasGenerated(true);
        setEditableTexts({
          good: payload.data.good.text,
          better: payload.data.better.text,
          best: payload.data.best.text,
        });
      } else {
        throw new Error('Malformed response received from server.');
      }
    } catch (err: unknown) {
      console.error('Generation request failed:', err);
      setErrorMsg('Unable to generate responses at this moment. Please check your connection and try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopy = (level: ResponseLevel, text: string) => {
    const content = editableTexts[level] || text;
    onCopyText(content);
    setCopiedLevel(level);
    setTimeout(() => setCopiedLevel(null), 2000);
  };

  const handleSave = (level: ResponseLevel, text: string, whyItWorks: string) => {
    const content = editableTexts[level] || text;
    onSaveToBoard({
      text: content,
      situation,
      whyItWorks,
      level,
    });
  };

  const handleCreateGraphic = (level: ResponseLevel, text: string) => {
    const content = editableTexts[level] || text;
    onOpenCreateCard(content, `${level.toUpperCase()} Response · Ask Jordi Johnny`);
  };

  return (
    <div className="min-h-screen bg-[#121316] text-[#FAF8F5] pb-24">
      {/* Page Header */}
      <div className="border-b border-[#282C36] bg-[#16181D]/60 py-6 px-4 sm:px-6 lg:px-8">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs text-[#14B8A6] font-semibold uppercase tracking-wider mb-1">
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Response Studio</span>
            </div>
            <h1 className="font-serif text-2xl sm:text-3xl font-medium text-cream-100">
              Craft Your Three-Tier Response
            </h1>
            <p className="text-xs text-stone-400 mt-1">
              Generate dynamic, high-EQ scripts customized to your exact situation, relationship, and tone.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={handleStartNewSituation}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#1C1F26] border border-[#282C36] text-xs font-medium text-stone-300 hover:text-white hover:border-stone-500 transition-all shadow-sm"
              title="Clear all fields and start a fresh situation"
            >
              <RotateCcw className="w-3.5 h-3.5 text-stone-400" />
              <span>New Situation</span>
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Situation Inputs (lg:col-span-5) */}
          <div className="lg:col-span-5 space-y-6">
            <div className="p-6 rounded-2xl bg-[#16181D] border border-[#282C36] shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <label className="font-serif text-base font-medium text-cream-100">
                  What is your situation?
                </label>
                <span className="text-[11px] text-stone-500">
                  {situation.length} characters
                </span>
              </div>

              <textarea
                value={situation}
                onChange={(e) => {
                  setSituation(e.target.value);
                  if (errorMsg) setErrorMsg(null);
                }}
                rows={4}
                placeholder="Describe your situation in your own words... (e.g. Telling a friend you cannot lend them money anymore, or asking a manager for a raise after taking on extra tasks)"
                className="w-full p-3.5 rounded-xl bg-[#121316] border border-[#282C36] text-sm text-cream-100 placeholder:text-stone-600 focus:outline-none focus:border-[#14B8A6] transition-colors resize-none leading-relaxed"
              />

              {errorMsg && (
                <div className="mt-2 text-xs text-rose-400 flex items-center gap-1.5">
                  <Info className="w-3.5 h-3.5 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {/* Quick Scenarios Helper */}
              {!situation && (
                <div className="mt-3 pt-3 border-t border-[#282C36]/50">
                  <span className="text-[11px] text-stone-400 block mb-2 font-medium">
                    Try a common situation:
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      {
                        label: 'Raise after extra tasks',
                        sit: 'Asking my manager for a raise after taking on additional responsibilities',
                        obj: 'Ask for What I Need' as const,
                        rec: 'Colleague / Boss' as const,
                      },
                      {
                        label: 'Cannot lend money to friend',
                        sit: 'Telling a friend you cannot lend them money anymore',
                        obj: 'Set a Boundary' as const,
                        rec: 'Close Friend' as const,
                      },
                      {
                        label: 'Late customer delivery',
                        sit: 'Responding to a customer whose order is late',
                        obj: 'Express Empathy' as const,
                        rec: 'Client / Customer' as const,
                      },
                      {
                        label: 'Decline destination wedding',
                        sit: 'Declining an invitation to a destination wedding due to travel costs',
                        obj: 'Decline Gracefully' as const,
                        rec: 'Close Friend' as const,
                      },
                    ].map((example, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => {
                          setSituation(example.sit);
                          setObjective(example.obj);
                          setRecipient(example.rec);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-[#1C1F26] text-[11px] text-stone-300 hover:text-white hover:bg-[#282C36] transition-colors"
                      >
                        {example.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Objective Selector */}
              <div className="mt-5">
                <label className="block text-xs font-medium text-stone-300 mb-2">
                  What is your primary goal?
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  {OBJECTIVES.map((obj) => {
                    const isSelected = objective === obj;
                    return (
                      <button
                        key={obj}
                        type="button"
                        onClick={() => setObjective(obj)}
                        className={`text-left px-3 py-2 rounded-xl text-xs transition-all border ${
                          isSelected
                            ? 'bg-[#14B8A6]/15 border-[#14B8A6] text-[#2DD4BF] font-medium shadow-sm'
                            : 'bg-[#121316] border-[#282C36] text-stone-400 hover:border-stone-500 hover:text-stone-200'
                        }`}
                      >
                        {obj}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Recipient / Relationship */}
              <div className="mt-5">
                <label className="block text-xs font-medium text-stone-300 mb-2">
                  Who are you speaking with?
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {RECIPIENTS.map((rec) => {
                    const isSelected = recipient === rec;
                    return (
                      <button
                        key={rec}
                        type="button"
                        onClick={() => setRecipient(rec)}
                        className={`px-2.5 py-2 rounded-xl text-xs text-center truncate transition-all border ${
                          isSelected
                            ? 'bg-[#14B8A6]/15 border-[#14B8A6] text-[#2DD4BF] font-medium'
                            : 'bg-[#121316] border-[#282C36] text-stone-400 hover:border-stone-500 hover:text-stone-200'
                        }`}
                        title={rec}
                      >
                        {rec}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Tonal Adjustments Selection (Available before and after) */}
              <div className="mt-5">
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-medium text-stone-300">
                    Tone & Nuance Controls
                  </label>
                  {adjustments.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setAdjustments([])}
                      className="text-[11px] text-[#14B8A6] hover:underline"
                    >
                      Clear ({adjustments.length})
                    </button>
                  )}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {ADJUSTMENTS.map((adj) => {
                    const isSelected = adjustments.includes(adj.id);
                    return (
                      <button
                        key={adj.id}
                        type="button"
                        onClick={() => toggleAdjustment(adj.id)}
                        title={adj.desc}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all border ${
                          isSelected
                            ? 'bg-[#14B8A6] border-[#14B8A6] text-white shadow-sm'
                            : 'bg-[#121316] border-[#282C36] text-stone-400 hover:text-stone-200 hover:border-stone-500'
                        }`}
                      >
                        {adj.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Custom constraint note */}
              <div className="mt-5">
                <label className="block text-xs font-medium text-stone-400 mb-1.5">
                  Additional Context or Constraints (optional)
                </label>
                <input
                  type="text"
                  value={customConstraint}
                  onChange={(e) => setCustomConstraint(e.target.value)}
                  placeholder="e.g. Via text message, under 2 sentences, keep it warm"
                  className="w-full px-3.5 py-2 rounded-xl bg-[#121316] border border-[#282C36] text-xs text-cream-100 placeholder:text-stone-600 focus:outline-none focus:border-[#14B8A6]"
                />
              </div>

              {/* Generate Action Button */}
              <div className="mt-6">
                <button
                  type="button"
                  disabled={isLoading || !situation.trim()}
                  onClick={() => generateResponses()}
                  className={`w-full py-3.5 px-4 rounded-xl font-semibold text-sm tracking-wide transition-all flex items-center justify-center gap-2 shadow-lg ${
                    isLoading || !situation.trim()
                      ? 'bg-[#282C36] text-stone-500 cursor-not-allowed'
                      : 'bg-[#0F766E] hover:bg-[#14B8A6] text-white shadow-[#0F766E]/25 hover:shadow-[#14B8A6]/30'
                  }`}
                >
                  {isLoading ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>Synthesizing Dynamic Responses...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      <span>Generate Words (Good, Better, Best)</span>
                    </>
                  )}
                </button>
              </div>

              {/* Principle Reminder */}
              <div className="mt-4 pt-3 border-t border-[#282C36]/60 flex items-center justify-between text-[11px] text-stone-400">
                <span className="text-stone-400">Dynamic context synthesis</span>
                <span className="text-stone-500">Never assumes hidden intent</span>
              </div>
            </div>
          </div>

          {/* Right Column: Responses Display (lg:col-span-7) */}
          <div className="lg:col-span-7 space-y-5">
            {/* Generation Status & Service Banner (Requirement 9) */}
            {hasGenerated && (
              <div
                className={`p-3.5 rounded-2xl border text-xs flex items-start gap-2.5 ${
                  generationSource === 'gemini-live'
                    ? 'bg-emerald-950/20 border-emerald-500/30 text-emerald-300'
                    : 'bg-[#1C1F26] border-[#282C36] text-stone-300'
                }`}
              >
                {generationSource === 'gemini-live' ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                ) : (
                  <Info className="w-4 h-4 text-[#14B8A6] shrink-0 mt-0.5" />
                )}
                <div className="flex-1">
                  <div className="font-semibold text-cream-100">
                    {generationSource === 'gemini-live'
                      ? `Live AI Response (${generationModel || 'Google Gemini'})`
                      : generationSource === 'curated-fallback'
                      ? 'Dynamic Situational Engine (AI Spike Fallback)'
                      : 'Ask Jordi Johnny Dynamic Engine (Demo Mode)'}
                  </div>
                  <p className="text-[11px] text-stone-400 mt-0.5 leading-relaxed">
                    {generationNotice ||
                      (generationSource === 'gemini-live'
                        ? 'Generated dynamically from your situation and tone settings via Google Gemini.'
                        : 'Responses are dynamically synthesized using verified psychological communication frameworks.')}
                  </p>
                </div>
              </div>
            )}

            {/* Quick Live Tone Switcher Toolbar (Above responses when generated) */}
            {hasGenerated && (
              <div className="p-4 rounded-2xl bg-[#16181D] border border-[#282C36] shadow-sm">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold uppercase tracking-wider text-stone-300">
                    Refine Tone & Nuance
                  </span>
                  <span className="text-[11px] text-stone-500">
                    Click any tone to instantly recalculate language
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {ADJUSTMENTS.map((adj) => {
                    const isActive = adjustments.includes(adj.id);
                    return (
                      <button
                        key={adj.id}
                        type="button"
                        onClick={() => toggleAdjustment(adj.id)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                          isActive
                            ? 'bg-[#14B8A6] text-white shadow-sm'
                            : 'bg-[#1C1F26] text-stone-300 hover:text-white hover:bg-[#282C36]'
                        }`}
                      >
                        {adj.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Situational Insight Card */}
            {responses?.situationalInsight && (
              <div className="p-4 rounded-2xl bg-[#16181D] border border-[#0F766E]/40 flex items-start gap-3">
                <Lightbulb className="w-5 h-5 text-[#2DD4BF] shrink-0 mt-0.5" />
                <div className="text-xs text-stone-300 leading-relaxed">
                  <span className="font-semibold text-cream-100 block mb-0.5">
                    Situational Insight
                  </span>
                  {responses.situationalInsight}
                </div>
              </div>
            )}

            {/* Empty State before generation */}
            {!responses && !isLoading && (
              <div className="p-12 rounded-2xl bg-[#16181D]/60 border border-dashed border-[#282C36] text-center">
                <div className="w-12 h-12 rounded-2xl bg-[#1C1F26] border border-[#282C36] flex items-center justify-center mx-auto mb-4 text-[#14B8A6]">
                  <Sparkles className="w-6 h-6" />
                </div>
                <h3 className="font-serif text-lg font-medium text-cream-100 mb-2">
                  No responses generated yet
                </h3>
                <p className="text-xs text-stone-400 max-w-md mx-auto leading-relaxed mb-6">
                  Fill in your situation on the left, pick your communication objective and tone,
                  then click "Generate Words" to produce Good, Better, and Best variations.
                </p>
                <button
                  onClick={() => {
                    const sample = 'Telling a friend you cannot lend them money anymore';
                    setSituation(sample);
                    setObjective('Set a Boundary');
                    setRecipient('Close Friend');
                    setAdjustments(['firmer']);
                    generateResponses(sample, 'Set a Boundary', 'Close Friend', ['firmer'], '');
                  }}
                  className="px-4 py-2 rounded-xl bg-[#1C1F26] border border-[#282C36] hover:border-[#14B8A6] text-xs font-medium text-cream-200 transition-colors"
                >
                  Load sample boundary dilemma
                </button>
              </div>
            )}

            {/* Loading State Skeleton */}
            {isLoading && (
              <div className="space-y-4 animate-pulse">
                <div className="p-4 rounded-2xl bg-[#16181D] border border-[#282C36] flex items-center gap-3">
                  <RefreshCw className="w-4 h-4 text-[#14B8A6] animate-spin" />
                  <span className="text-xs text-stone-300">
                    Synthesizing dynamic phrasing for: "{situation.slice(0, 45)}..."
                  </span>
                </div>
                {[1, 2, 3].map((n) => (
                  <div
                    key={n}
                    className="p-6 rounded-2xl bg-[#16181D] border border-[#282C36] space-y-3"
                  >
                    <div className="h-4 w-28 bg-[#282C36] rounded" />
                    <div className="h-16 bg-[#1C1F26] rounded-xl" />
                    <div className="h-4 w-3/4 bg-[#282C36] rounded" />
                  </div>
                ))}
              </div>
            )}

            {/* Three Response Cards: Good, Better, Best */}
            {responses && !isLoading && (
              <div className="space-y-4">
                {/* 1. GOOD */}
                <ResponseCard
                  level="good"
                  badgeTitle="GOOD · Simple, Clear & Direct"
                  badgeColor="text-stone-300 bg-[#282C36]/80 border-[#393E4B]"
                  text={editableTexts.good || responses.good.text}
                  whyItWorks={responses.good.whyItWorks}
                  isCopied={copiedLevel === 'good'}
                  isEditing={editingLevel === 'good'}
                  onStartEdit={() => setEditingLevel('good')}
                  onSaveEdit={(newVal) => {
                    setEditableTexts((prev) => ({ ...prev, good: newVal }));
                    setEditingLevel(null);
                  }}
                  onCancelEdit={() => setEditingLevel(null)}
                  onCopy={() => handleCopy('good', responses.good.text)}
                  onSave={() => handleSave('good', responses.good.text, responses.good.whyItWorks)}
                  onCreateGraphic={() => handleCreateGraphic('good', responses.good.text)}
                />

                {/* 2. BETTER */}
                <ResponseCard
                  level="better"
                  badgeTitle="BETTER · Thoughtful & Specific"
                  badgeColor="text-[#2DD4BF] bg-[#0F766E]/20 border-[#0F766E]/50"
                  text={editableTexts.better || responses.better.text}
                  whyItWorks={responses.better.whyItWorks}
                  isCopied={copiedLevel === 'better'}
                  isEditing={editingLevel === 'better'}
                  onStartEdit={() => setEditingLevel('better')}
                  onSaveEdit={(newVal) => {
                    setEditableTexts((prev) => ({ ...prev, better: newVal }));
                    setEditingLevel(null);
                  }}
                  onCancelEdit={() => setEditingLevel(null)}
                  onCopy={() => handleCopy('better', responses.better.text)}
                  onSave={() => handleSave('better', responses.better.text, responses.better.whyItWorks)}
                  onCreateGraphic={() => handleCreateGraphic('better', responses.better.text)}
                />

                {/* 3. BEST */}
                <ResponseCard
                  level="best"
                  badgeTitle="BEST · Strongest Natural Response (Recommended)"
                  badgeColor="text-white bg-gradient-to-r from-[#0F766E] to-[#14B8A6] border-teal-400 shadow-sm"
                  text={editableTexts.best || responses.best.text}
                  whyItWorks={responses.best.whyItWorks}
                  isCopied={copiedLevel === 'best'}
                  isEditing={editingLevel === 'best'}
                  isBestHighlight={true}
                  onStartEdit={() => setEditingLevel('best')}
                  onSaveEdit={(newVal) => {
                    setEditableTexts((prev) => ({ ...prev, best: newVal }));
                    setEditingLevel(null);
                  }}
                  onCancelEdit={() => setEditingLevel(null)}
                  onCopy={() => handleCopy('best', responses.best.text)}
                  onSave={() => handleSave('best', responses.best.text, responses.best.whyItWorks)}
                  onCreateGraphic={() => handleCreateGraphic('best', responses.best.text)}
                />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

interface ResponseCardProps {
  level: ResponseLevel;
  badgeTitle: string;
  badgeColor: string;
  text: string;
  whyItWorks: string;
  isCopied: boolean;
  isEditing: boolean;
  isBestHighlight?: boolean;
  onStartEdit: () => void;
  onSaveEdit: (newText: string) => void;
  onCancelEdit: () => void;
  onCopy: () => void;
  onSave: () => void;
  onCreateGraphic: () => void;
}

const ResponseCard: React.FC<ResponseCardProps> = ({
  level,
  badgeTitle,
  badgeColor,
  text,
  whyItWorks,
  isCopied,
  isEditing,
  isBestHighlight = false,
  onStartEdit,
  onSaveEdit,
  onCancelEdit,
  onCopy,
  onSave,
  onCreateGraphic,
}) => {
  const [editText, setEditText] = useState(text);

  useEffect(() => {
    setEditText(text);
  }, [text]);

  return (
    <div
      className={`p-6 rounded-2xl transition-all relative ${
        isBestHighlight
          ? 'bg-[#181B22] border-2 border-[#14B8A6]/60 shadow-xl shadow-[#14B8A6]/5'
          : 'bg-[#16181D] border border-[#282C36] hover:border-[#282C36]'
      }`}
    >
      {/* Card Header */}
      <div className="flex items-center justify-between mb-3.5">
        <span
          className={`px-3 py-1 rounded-full text-[11px] font-semibold tracking-wide border ${badgeColor}`}
        >
          {badgeTitle}
        </span>
        <div className="flex items-center gap-1.5">
          <button
            onClick={onStartEdit}
            className="p-1.5 text-stone-400 hover:text-white rounded-lg hover:bg-[#282C36] transition-colors"
            title="Edit wording"
          >
            <Edit3 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Script Text or Inline Edit */}
      {isEditing ? (
        <div className="mb-4">
          <textarea
            value={editText}
            onChange={(e) => setEditText(e.target.value)}
            rows={3}
            className="w-full p-3 rounded-xl bg-[#121316] border border-[#14B8A6] text-sm text-cream-100 focus:outline-none leading-relaxed"
          />
          <div className="flex justify-end gap-2 mt-2">
            <button
              onClick={onCancelEdit}
              className="px-3 py-1 text-xs text-stone-400 hover:text-white"
            >
              Cancel
            </button>
            <button
              onClick={() => onSaveEdit(editText)}
              className="px-3.5 py-1 text-xs font-semibold bg-[#14B8A6] text-white rounded-lg"
            >
              Save Wording
            </button>
          </div>
        </div>
      ) : (
        <div className="p-4 rounded-xl bg-[#121316] border border-[#282C36]/70 mb-4 select-text">
          <p className="font-serif text-base sm:text-lg text-cream-100 leading-relaxed italic">
            "{text}"
          </p>
        </div>
      )}

      {/* Why This Works Explanation */}
      <div className="mb-4">
        <div className="p-3 rounded-xl bg-[#1A1C22]/80 border border-[#282C36]/50 text-xs leading-relaxed text-cream-300">
          <strong className="text-[#2DD4BF] font-semibold block mb-0.5">
            Why this works:
          </strong>
          {whyItWorks}
        </div>
      </div>

      {/* Action Buttons */}
      <div className="pt-3 border-t border-[#282C36]/60 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <button
            onClick={onCopy}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium transition-all ${
              isCopied
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                : 'bg-[#1C1F26] border border-[#282C36] text-stone-300 hover:text-white hover:border-stone-500'
            }`}
          >
            {isCopied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{isCopied ? 'Copied' : 'Copy'}</span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={onSave}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#1C1F26] border border-[#282C36] hover:border-[#14B8A6] text-xs font-medium text-stone-200 hover:text-white transition-all shadow-sm group"
            title="Choose a board or create a new one to save this response"
          >
            <Bookmark className="w-3.5 h-3.5 text-[#14B8A6] group-hover:scale-110 transition-transform" />
            <span>Save to Boards</span>
          </button>
          <button
            onClick={onCreateGraphic}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#1C1F26] border border-[#282C36] hover:border-stone-500 text-xs font-medium text-stone-300 hover:text-white transition-all shadow-sm"
            title="Create and download shareable card graphic"
          >
            <Download className="w-3.5 h-3.5 text-stone-400" />
            <span>Download Card</span>
          </button>
        </div>
      </div>
    </div>
  );
};
