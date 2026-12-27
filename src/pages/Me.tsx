import React, { useState } from 'react';
import { UserPreferences, Board, SavedItem } from '../types';
import {
  User,
  Settings,
  Shield,
  Download,
  Trash2,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  Cloud,
  Key,
  Database,
  ExternalLink,
} from 'lucide-react';

interface MeProps {
  userPrefs: UserPreferences;
  onUpdateUserPrefs: (prefs: UserPreferences) => void;
  boards: Board[];
  savedItems: SavedItem[];
  isAiLive: boolean;
  onResetData: () => void;
}

const ARCHETYPES = [
  'Direct with High Empathy',
  'Warm Diplomat',
  'Crisp Minimalist',
  'Gentle Boundary Setter',
  'Executive & Strategic',
];

export const Me: React.FC<MeProps> = ({
  userPrefs,
  onUpdateUserPrefs,
  boards,
  savedItems,
  isAiLive,
  onResetData,
}) => {
  const [prefs, setPrefs] = useState<UserPreferences>(userPrefs);
  const [savedFeedback, setSavedFeedback] = useState(false);
  const [simulatedCloud, setSimulatedCloud] = useState(false);

  const handleSavePreferences = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateUserPrefs(prefs);
    setSavedFeedback(true);
    setTimeout(() => setSavedFeedback(false), 2000);
  };

  const handleExportData = () => {
    const data = {
      app: 'Ask Jordi Johnny',
      exportedAt: new Date().toISOString(),
      userPreferences: prefs,
      boards,
      savedItems,
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ask-jordi-johnny-backup-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-[#121316] text-[#FAF8F5] pb-24">
      {/* Header */}
      <div className="border-b border-[#282C36] bg-[#16181D]/60 py-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto">
          <div className="flex items-center gap-2 text-xs text-[#14B8A6] font-semibold uppercase tracking-wider mb-2">
            <User className="w-3.5 h-3.5" />
            <span>Profile & System Status</span>
          </div>
          <h1 className="font-serif text-2xl sm:text-4xl font-normal text-cream-100 mb-1">
            Communication Profile & Preferences
          </h1>
          <p className="text-xs sm:text-sm text-stone-400">
            Customize your baseline tone, view applet architecture, and manage your saved
            data.
          </p>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Personal Style Settings Form */}
        <form
          onSubmit={handleSavePreferences}
          className="p-6 sm:p-8 rounded-2xl bg-[#16181D] border border-[#282C36] shadow-sm space-y-6"
        >
          <div className="flex items-center justify-between pb-4 border-b border-[#282C36]">
            <div>
              <h2 className="font-serif text-lg font-medium text-cream-100">
                Your Communication Archetype
              </h2>
              <p className="text-xs text-stone-400">
                Tailors default tone recommendations across the Studio.
              </p>
            </div>
            {savedFeedback && (
              <span className="inline-flex items-center gap-1 text-xs text-[#2DD4BF] font-medium animate-in fade-in">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Saved!</span>
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label className="block text-xs font-medium text-stone-300 mb-1.5">
                Display Name
              </label>
              <input
                type="text"
                value={prefs.name}
                onChange={(e) => setPrefs({ ...prefs, name: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#121316] border border-[#282C36] text-xs text-cream-100 focus:outline-none focus:border-[#14B8A6]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-stone-300 mb-1.5">
                Communication Archetype
              </label>
              <select
                value={prefs.communicationStyle}
                onChange={(e) => setPrefs({ ...prefs, communicationStyle: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#121316] border border-[#282C36] text-xs text-cream-100 focus:outline-none focus:border-[#14B8A6]"
              >
                {ARCHETYPES.map((arch) => (
                  <option key={arch} value={arch}>
                    {arch}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-stone-300 mb-1.5">
                Default Recipient Context
              </label>
              <select
                value={prefs.defaultRecipient}
                onChange={(e) =>
                  setPrefs({ ...prefs, defaultRecipient: e.target.value as any })
                }
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#121316] border border-[#282C36] text-xs text-cream-100 focus:outline-none focus:border-[#14B8A6]"
              >
                <option value="Colleague / Boss">Colleague / Boss</option>
                <option value="Close Friend">Close Friend</option>
                <option value="Family Member">Family Member</option>
                <option value="Partner / Date">Partner / Date</option>
                <option value="Client / Customer">Client / Customer</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-stone-300 mb-1.5">
                Preferred Script Tier
              </label>
              <select
                value={prefs.preferredLevel}
                onChange={(e) =>
                  setPrefs({ ...prefs, preferredLevel: e.target.value as any })
                }
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#121316] border border-[#282C36] text-xs text-cream-100 focus:outline-none focus:border-[#14B8A6]"
              >
                <option value="best">Best (High-EQ Master Script)</option>
                <option value="better">Better (Balanced & Nuanced)</option>
                <option value="good">Good (Direct & Concise)</option>
              </select>
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-[#0F766E] hover:bg-[#14B8A6] text-white text-xs font-semibold tracking-wide transition-all shadow-md"
            >
              Update Preferences
            </button>
          </div>
        </form>

        {/* Transparent System Architecture Card */}
        <div className="p-6 sm:p-8 rounded-2xl bg-[#16181D] border border-[#282C36] shadow-sm space-y-6">
          <div className="flex items-center gap-2 pb-4 border-b border-[#282C36]">
            <Settings className="w-5 h-5 text-[#14B8A6]" />
            <div>
              <h2 className="font-serif text-lg font-medium text-cream-100">
                Application Architecture & Status
              </h2>
              <p className="text-xs text-stone-400">
                Transparent breakdown of live capabilities, local storage, and future integrations.
              </p>
            </div>
          </div>

          <div className="space-y-4">
            {/* Live AI Status */}
            <div className="p-4 rounded-xl bg-[#121316] border border-[#282C36] flex items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <Key className="w-5 h-5 text-[#2DD4BF] shrink-0 mt-0.5" />
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-cream-100">
                      AI Generation Service:
                    </span>
                    <span
                      className={`text-[11px] font-mono px-2 py-0.5 rounded-full ${
                        isAiLive
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                          : 'bg-[#0F766E]/20 text-[#2DD4BF] border border-[#0F766E]/30'
                      }`}
                    >
                      {isAiLive ? 'Google Gemini 3.8 Flash (Active)' : 'Curated Intelligence Engine (Active)'}
                    </span>
                  </div>
                  <p className="text-xs text-stone-400 mt-1 leading-relaxed">
                    {isAiLive
                      ? 'Server-side Gemini 3.8 Flash API is connected via your environment secrets. Inference calls run through secure proxy endpoints.'
                      : 'Running in curated demo mode. High-quality responses are synthesized using verified psychological communication frameworks without requiring any external billing or card.'}
                  </p>
                </div>
              </div>
            </div>

            {/* Local Storage Vault */}
            <div className="p-4 rounded-xl bg-[#121316] border border-[#282C36] flex items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <Database className="w-5 h-5 text-[#2DD4BF] shrink-0 mt-0.5" />
                <div>
                  <span className="text-xs font-semibold text-cream-100">
                    Local Storage Vault:
                  </span>
                  <p className="text-xs text-stone-400 mt-1 leading-relaxed">
                    All {boards.length} boards and {savedItems.length} saved scripts are
                    persisted in your local browser sandbox. No user data is transmitted to
                    third-party tracking servers.
                  </p>
                </div>
              </div>
            </div>

            {/* Cloud Authentication & Sync (Clearly identified as future setup) */}
            <div className="p-4 rounded-xl bg-[#121316] border border-dashed border-[#282C36] flex items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <Cloud className="w-5 h-5 text-stone-500 shrink-0 mt-0.5" />
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-cream-100">
                      User Authentication & Multi-Device Sync:
                    </span>
                    <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded bg-[#282C36] text-stone-400">
                      Future Integration
                    </span>
                  </div>
                  <p className="text-xs text-stone-400 mt-1 leading-relaxed">
                    Authentication (Firebase Auth / Google Workspace OAuth) is not yet
                    configured. The app currently operates in local privacy mode.
                  </p>
                  <div className="mt-3 flex items-center gap-3">
                    <label className="flex items-center gap-2 text-xs text-stone-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={simulatedCloud}
                        onChange={(e) => setSimulatedCloud(e.target.checked)}
                        className="rounded border-[#282C36] text-[#14B8A6] focus:ring-0"
                      />
                      <span>Simulate cloud sync preview in UI</span>
                    </label>
                    {simulatedCloud && (
                      <span className="text-[11px] text-amber-300 italic">
                        (Simulated: will connect to live Firebase backend when provisioned)
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Data Backup & Reset */}
        <div className="p-6 rounded-2xl bg-[#16181D] border border-[#282C36] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="font-serif text-base font-medium text-cream-100 mb-1">
              Data Management & Portability
            </h3>
            <p className="text-xs text-stone-400">
              Export your saved scripts as a clean JSON file or restore default sample data.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={handleExportData}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#1C1F26] border border-[#282C36] text-xs font-medium text-stone-300 hover:text-white transition-all"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export JSON</span>
            </button>
            <button
              onClick={onResetData}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs font-medium text-rose-300 hover:bg-rose-500/20 transition-all"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Reset to Defaults</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
