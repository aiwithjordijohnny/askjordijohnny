import React, { useState, useEffect, useRef } from 'react';
import { CardGraphicConfig, CardLayoutType } from '../types';
import { drawCardToCanvas } from '../utils/canvasExport';
import {
  Download,
  Copy,
  Share2,
  Check,
  Sparkles,
  RotateCw,
  Layout,
  Palette,
  AlertCircle,
  Eye,
  Sliders,
  Heart,
  Feather,
  Zap,
  ShieldCheck,
  Smile,
  Edit3,
} from 'lucide-react';

interface CreateCardProps {
  initialText?: string;
  initialTitle?: string;
  onCopyText: (text: string) => void;
}

export type QuoteStyle = 'Encouraging' | 'Calm' | 'Bold' | 'Healing' | 'Self-Love';

const EXAMPLE_TOPICS = [
  'Self-Respect',
  'Healing',
  'Confidence',
  'Relationships',
  'Motivation',
  'Setting Boundaries',
];

const STYLE_OPTIONS: Array<{
  id: QuoteStyle;
  label: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    id: 'Encouraging',
    label: 'Encouraging',
    description: 'Uplifting & empowering',
    icon: Smile,
  },
  {
    id: 'Calm',
    label: 'Calm',
    description: 'Grounding & peaceful',
    icon: Feather,
  },
  {
    id: 'Bold',
    label: 'Bold',
    description: 'Clear & uncompromising',
    icon: Zap,
  },
  {
    id: 'Healing',
    label: 'Healing',
    description: 'Gentle & restorative',
    icon: Heart,
  },
  {
    id: 'Self-Love',
    label: 'Self-Love',
    description: 'Loyalty to your worth',
    icon: ShieldCheck,
  },
];

const LAYOUT_OPTIONS: Array<{
  id: CardLayoutType;
  label: string;
  description: string;
}> = [
  {
    id: 'editorial',
    label: 'Classic Editorial',
    description: 'Serif quote with subtle accent line',
  },
  {
    id: 'minimal-frame',
    label: 'Minimal Frame',
    description: 'Architectural inset border with corner ticks',
  },
  {
    id: 'bold-poster',
    label: 'Bold Statement',
    description: 'High-impact poster with vertical indicator',
  },
  {
    id: 'warm-literary',
    label: 'Literary Serif',
    description: 'Centered bookplate with flourish rules',
  },
];

const THEME_OPTIONS = [
  { id: 'dark-charcoal' as const, name: 'Dark Charcoal', color: 'bg-[#181A20] border-[#282C36]' },
  { id: 'warm-cream' as const, name: 'Warm Cream', color: 'bg-[#FAF8F5] border-[#DFD5C7]' },
  { id: 'muted-teal' as const, name: 'Muted Teal', color: 'bg-[#0C2B27] border-[#16433E]' },
  { id: 'editorial' as const, name: 'Monochrome', color: 'bg-[#131418] border-stone-700' },
  { id: 'terracotta' as const, name: 'Terracotta Earth', color: 'bg-[#251613] border-[#3D231E]' },
];

export const CreateCard: React.FC<CreateCardProps> = ({
  initialText = "You do not need permission to outgrow what depletes you.",
  initialTitle = "SELF-RESPECT",
  onCopyText,
}) => {
  // Quote Generation State
  const [topic, setTopic] = useState('');
  const [selectedStyle, setSelectedStyle] = useState<QuoteStyle>('Encouraging');
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationError, setGenerationError] = useState<string | null>(null);
  const [engineNotice, setEngineNotice] = useState<string | null>(null);
  const [hasGenerated, setHasGenerated] = useState(false);

  // Mobile View Tab (Controls vs Preview)
  const [mobileTab, setMobileTab] = useState<'editor' | 'preview'>('editor');

  // Card Design Configuration
  const [config, setConfig] = useState<CardGraphicConfig>({
    text: initialText,
    attribution: 'Ask Jordi Johnny',
    title: initialTitle,
    theme: 'dark-charcoal',
    layout: 'editorial',
    aspect: '1:1',
    fontSize: 'md',
    showBranding: true,
  });

  const [copiedImage, setCopiedImage] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // If redirected with initialText (e.g. from Response Studio or Discover)
  useEffect(() => {
    if (initialText) {
      setConfig((prev) => ({
        ...prev,
        text: initialText,
        title: initialTitle || prev.title,
      }));
    }
  }, [initialText, initialTitle]);

  // Re-draw canvas whenever config updates
  useEffect(() => {
    if (canvasRef.current) {
      drawCardToCanvas({
        canvas: canvasRef.current,
        config,
        targetWidth: 1080,
      });
    }
  }, [config]);

  // Handle AI Quote Generation
  const handleGenerateQuote = async (styleOverride?: QuoteStyle) => {
    const activeTopic = topic.trim();
    if (!activeTopic) {
      setGenerationError('Please enter a topic or pick an example topic above.');
      return;
    }

    const activeStyle = styleOverride || selectedStyle;
    setIsGenerating(true);
    setGenerationError(null);
    setEngineNotice(null);

    try {
      const response = await fetch('/api/generate-quote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic: activeTopic,
          style: activeStyle,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || `Server responded with status ${response.status}`);
      }

      const resData = await response.json();
      if (!resData || !resData.data || !resData.data.quote) {
        throw new Error('No quote was returned from the generator.');
      }

      const quoteData = resData.data;

      // Update card config with short, memorable generated quote
      setConfig((prev) => ({
        ...prev,
        text: quoteData.quote,
        title: quoteData.title || activeTopic.toUpperCase(),
        attribution: quoteData.attribution || 'Ask Jordi Johnny',
      }));

      setHasGenerated(true);
      if (resData.notice) {
        setEngineNotice(resData.notice);
      }
    } catch (err: unknown) {
      console.error('Quote generation failed:', err);
      const errMsg = err instanceof Error ? err.message : 'Failed to generate quote. Please try again.';
      setGenerationError(errMsg);
    } finally {
      setIsGenerating(false);
    }
  };

  // Download high-resolution 1080px PNG from canvas
  const handleDownload = () => {
    if (!canvasRef.current) return;
    try {
      const dataUrl = canvasRef.current.toDataURL('image/png');
      const link = document.createElement('a');
      const safeTitle = (config.title || 'quote')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
      link.download = `ask-jordi-johnny-${safeTitle}-${Date.now()}.png`;
      link.href = dataUrl;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err) {
      console.error('Canvas download failed:', err);
    }
  };

  // Copy PNG to clipboard
  const handleCopyImage = async () => {
    if (!canvasRef.current) return;
    try {
      canvasRef.current.toBlob(async (blob) => {
        if (!blob) {
          onCopyText(config.text);
          return;
        }
        try {
          // @ts-ignore
          if (navigator.clipboard && window.ClipboardItem) {
            // @ts-ignore
            await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
            setCopiedImage(true);
            setTimeout(() => setCopiedImage(false), 2200);
          } else {
            onCopyText(config.text);
          }
        } catch {
          onCopyText(config.text);
        }
      });
    } catch {
      onCopyText(config.text);
    }
  };

  // Share graphic via Web Share API or download
  const handleShare = async () => {
    if (!canvasRef.current) return;
    try {
      if (navigator.share) {
        canvasRef.current.toBlob(async (blob) => {
          if (!blob) {
            handleDownload();
            return;
          }
          const file = new File([blob], 'ask-jordi-johnny-quote.png', { type: 'image/png' });
          if (navigator.canShare && navigator.canShare({ files: [file] })) {
            await navigator.share({
              title: config.title || 'Ask Jordi Johnny',
              text: `"${config.text}" — via Ask Jordi Johnny`,
              files: [file],
            });
          } else {
            await navigator.share({
              title: config.title || 'Ask Jordi Johnny',
              text: `"${config.text}" — via Ask Jordi Johnny`,
            });
          }
        });
      } else {
        handleDownload();
      }
    } catch {
      handleDownload();
    }
  };

  const wordCount = config.text.trim().split(/\s+/).filter(Boolean).length;

  return (
    <div className="min-h-screen bg-[#121316] text-[#FAF8F5] pb-24">
      {/* Header Banner */}
      <div className="border-b border-[#282C36] bg-[#16181D]/80 backdrop-blur-sm sticky top-16 z-20 py-4 px-4 sm:px-6 lg:px-8">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs text-[#14B8A6] font-semibold uppercase tracking-wider mb-1">
              <Sparkles className="w-3.5 h-3.5 text-[#14B8A6]" />
              <span>Quote Card Studio</span>
            </div>
            <h1 className="font-serif text-2xl sm:text-3xl font-normal text-cream-100">
              Create a Quote Card
            </h1>
            <p className="text-xs text-stone-400 mt-0.5">
              Generate short, memorable words on any topic and craft a finished social graphic.
            </p>
          </div>

          {/* Quick Header Actions */}
          <div className="flex items-center gap-2">
            <button
              onClick={handleCopyImage}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#1C1F26] border border-[#282C36] text-xs font-medium text-stone-300 hover:text-white hover:border-stone-500 transition-all cursor-pointer"
              title="Copy card image to clipboard"
            >
              {copiedImage ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span className="text-emerald-400">Copied Image!</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy Image</span>
                </>
              )}
            </button>

            <button
              onClick={handleDownload}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0F766E] hover:bg-[#14B8A6] text-white text-xs font-semibold tracking-wide transition-all shadow-md shadow-[#0F766E]/20 cursor-pointer"
              title="Download high-resolution 1080px PNG"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download PNG</span>
            </button>
          </div>
        </div>

        {/* Mobile View Toggle */}
        <div className="lg:hidden flex items-center gap-2 mt-3 pt-3 border-t border-[#282C36]">
          <button
            onClick={() => setMobileTab('editor')}
            className={`flex-1 py-1.5 text-xs font-medium rounded-lg flex items-center justify-center gap-1.5 transition-all ${
              mobileTab === 'editor'
                ? 'bg-[#14B8A6] text-stone-950 font-semibold'
                : 'bg-[#1C1F26] text-stone-400 hover:text-white'
            }`}
          >
            <Sliders className="w-3.5 h-3.5" />
            <span>Generate & Edit</span>
          </button>
          <button
            onClick={() => setMobileTab('preview')}
            className={`flex-1 py-1.5 text-xs font-medium rounded-lg flex items-center justify-center gap-1.5 transition-all ${
              mobileTab === 'preview'
                ? 'bg-[#14B8A6] text-stone-950 font-semibold'
                : 'bg-[#1C1F26] text-stone-400 hover:text-white'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Live Preview</span>
          </button>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Controls Column (lg:col-span-6) */}
          <div
            className={`lg:col-span-6 space-y-6 ${
              mobileTab === 'preview' ? 'hidden lg:block' : 'block'
            }`}
          >
            {/* 1. AI Quote Generator Card */}
            <div className="p-6 rounded-2xl bg-[#16181D] border border-[#282C36] shadow-xl">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-[#0F766E]/20 text-[#14B8A6] flex items-center justify-center border border-[#0F766E]/30">
                    <Sparkles className="w-4 h-4" />
                  </div>
                  <div>
                    <h2 className="text-sm font-semibold text-cream-100">Generate a Quote</h2>
                    <p className="text-[11px] text-stone-400">Short, memorable words tailored to your topic (5–18 words)</p>
                  </div>
                </div>

                {hasGenerated && (
                  <button
                    onClick={() => handleGenerateQuote()}
                    disabled={isGenerating || !topic.trim()}
                    className="flex items-center gap-1 text-xs text-[#14B8A6] hover:text-[#2DD4BF] disabled:opacity-50 transition-colors cursor-pointer"
                    title="Generate another variation"
                  >
                    <RotateCw className={`w-3.5 h-3.5 ${isGenerating ? 'animate-spin' : ''}`} />
                    <span>Generate Another</span>
                  </button>
                )}
              </div>

              {/* Topic Field */}
              <div className="space-y-2 mb-4">
                <label className="block text-xs font-medium text-stone-300">
                  What would you like a quote about?
                </label>
                <div className="relative">
                  <input
                    type="text"
                    value={topic}
                    onChange={(e) => {
                      setTopic(e.target.value);
                      if (generationError) setGenerationError(null);
                    }}
                    placeholder="e.g. self-respect, setting boundaries, healing..."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#121316] border border-[#282C36] text-xs sm:text-sm text-cream-100 placeholder:text-stone-600 focus:outline-none focus:border-[#14B8A6] transition-colors"
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !isGenerating) {
                        e.preventDefault();
                        handleGenerateQuote();
                      }
                    }}
                  />
                  {topic && (
                    <button
                      onClick={() => setTopic('')}
                      className="absolute right-3 top-2.5 text-stone-500 hover:text-stone-300 text-xs cursor-pointer"
                    >
                      Clear
                    </button>
                  )}
                </div>

                {/* Example Topic Chips */}
                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  <span className="text-[11px] text-stone-500 font-medium mr-1">Examples:</span>
                  {EXAMPLE_TOPICS.map((ex) => (
                    <button
                      key={ex}
                      type="button"
                      onClick={() => {
                        setTopic(ex);
                        if (generationError) setGenerationError(null);
                      }}
                      className={`text-[11px] px-2.5 py-1 rounded-full border transition-all cursor-pointer ${
                        topic.toLowerCase() === ex.toLowerCase()
                          ? 'bg-[#14B8A6]/20 border-[#14B8A6] text-[#2DD4BF] font-medium'
                          : 'bg-[#121316] border-[#282C36] text-stone-400 hover:text-stone-200 hover:border-stone-500'
                      }`}
                    >
                      {ex}
                    </button>
                  ))}
                </div>
              </div>

              {/* Style Selector */}
              <div className="space-y-2 mb-5">
                <label className="block text-xs font-medium text-stone-300">
                  Select Quote Style
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {STYLE_OPTIONS.map((style) => {
                    const Icon = style.icon;
                    const isSelected = selectedStyle === style.id;
                    return (
                      <button
                        key={style.id}
                        type="button"
                        onClick={() => setSelectedStyle(style.id)}
                        className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-[#14B8A6]/15 border-[#14B8A6] text-[#2DD4BF]'
                            : 'bg-[#121316] border-[#282C36] text-stone-400 hover:text-stone-200 hover:border-stone-600'
                        }`}
                      >
                        <div className="flex items-center gap-1.5">
                          <Icon className={`w-3.5 h-3.5 ${isSelected ? 'text-[#14B8A6]' : 'text-stone-500'}`} />
                          <span className="text-xs font-medium text-stone-200">{style.label}</span>
                        </div>
                        <p className="text-[10px] text-stone-500 mt-0.5 truncate">{style.description}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Primary Action Button: "Generate Quote" or "Generate Another" */}
              <button
                type="button"
                onClick={() => handleGenerateQuote()}
                disabled={isGenerating || !topic.trim()}
                className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-[#0F766E] to-[#14B8A6] hover:from-[#115E59] hover:to-[#0F766E] disabled:opacity-50 text-white text-xs sm:text-sm font-semibold tracking-wide transition-all shadow-lg shadow-[#0F766E]/25 flex items-center justify-center gap-2 cursor-pointer disabled:cursor-not-allowed"
              >
                {isGenerating ? (
                  <>
                    <RotateCw className="w-4 h-4 animate-spin text-white" />
                    <span>Crafting original quote...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4 text-emerald-200" />
                    <span>{hasGenerated ? 'Generate Another' : 'Generate Quote'}</span>
                  </>
                )}
              </button>

              {/* Error State */}
              {generationError && (
                <div className="mt-3 p-3 rounded-xl bg-red-950/40 border border-red-800/60 flex items-start gap-2.5 text-xs text-red-200">
                  <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                  <div className="flex-1">
                    <p className="font-medium">{generationError}</p>
                    <p className="text-[11px] text-red-300/80 mt-0.5">
                      You can type your own quote directly in the editor below or try again with a different topic.
                    </p>
                  </div>
                  <button
                    onClick={() => handleGenerateQuote()}
                    className="underline text-[11px] text-red-300 hover:text-white shrink-0 ml-1 cursor-pointer"
                  >
                    Retry
                  </button>
                </div>
              )}

              {/* Engine notice */}
              {engineNotice && !generationError && (
                <div className="mt-3 p-2.5 rounded-xl bg-[#1C1F26] border border-[#282C36] text-[11px] text-stone-400 flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-[#14B8A6] shrink-0" />
                  <span>{engineNotice}</span>
                </div>
              )}
            </div>

            {/* 2. Text & Content Editor */}
            <div className="p-6 rounded-2xl bg-[#16181D] border border-[#282C36] shadow-xl">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-stone-300">
                  <Edit3 className="w-3.5 h-3.5 text-[#14B8A6]" />
                  <span>Edit Quote & Text</span>
                </div>
                <div className="flex items-center gap-2 text-[10px] text-stone-500">
                  <span className="font-mono">{wordCount} words</span>
                  <span>•</span>
                  <span>Live sync</span>
                </div>
              </div>

              <textarea
                value={config.text}
                onChange={(e) => setConfig({ ...config, text: e.target.value })}
                rows={3}
                placeholder="Type or paste your quote here (press Enter for custom line breaks)..."
                className="w-full p-3.5 rounded-xl bg-[#121316] border border-[#282C36] text-xs sm:text-sm text-cream-100 placeholder:text-stone-600 focus:outline-none focus:border-[#14B8A6] resize-none leading-relaxed mb-4 transition-colors font-serif"
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-medium text-stone-400 mb-1">
                    Card Title / Topic Kicker
                  </label>
                  <input
                    type="text"
                    value={config.title || ''}
                    onChange={(e) => setConfig({ ...config, title: e.target.value })}
                    placeholder="e.g. SELF-RESPECT"
                    className="w-full px-3 py-2 rounded-xl bg-[#121316] border border-[#282C36] text-xs text-cream-100 placeholder:text-stone-600 focus:outline-none focus:border-[#14B8A6]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-stone-400 mb-1">
                    Attribution
                  </label>
                  <input
                    type="text"
                    value={config.attribution}
                    onChange={(e) => setConfig({ ...config, attribution: e.target.value })}
                    placeholder="e.g. Ask Jordi Johnny"
                    className="w-full px-3 py-2 rounded-xl bg-[#121316] border border-[#282C36] text-xs text-cream-100 placeholder:text-stone-600 focus:outline-none focus:border-[#14B8A6]"
                  />
                </div>
              </div>
            </div>

            {/* 3. Card Layout & Theme Design Options */}
            <div className="p-6 rounded-2xl bg-[#16181D] border border-[#282C36] shadow-xl space-y-5">
              {/* Distinct Card Layouts */}
              <div>
                <div className="flex items-center gap-1.5 text-xs font-semibold text-stone-300 mb-2.5">
                  <Layout className="w-3.5 h-3.5 text-[#14B8A6]" />
                  <span>Card Layout & Style</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {LAYOUT_OPTIONS.map((lay) => {
                    const isSelected = (config.layout || 'editorial') === lay.id;
                    return (
                      <button
                        key={lay.id}
                        type="button"
                        onClick={() => setConfig({ ...config, layout: lay.id })}
                        className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-[#14B8A6]/15 border-[#14B8A6] text-[#2DD4BF]'
                            : 'bg-[#121316] border-[#282C36] text-stone-400 hover:text-stone-200 hover:border-stone-600'
                        }`}
                      >
                        <div className="text-xs font-semibold text-stone-200 flex items-center justify-between">
                          <span>{lay.label}</span>
                          {isSelected && <span className="w-1.5 h-1.5 rounded-full bg-[#14B8A6]" />}
                        </div>
                        <p className="text-[10px] text-stone-500 mt-0.5">{lay.description}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Theme Palettes */}
              <div>
                <div className="flex items-center gap-1.5 text-xs font-semibold text-stone-300 mb-2.5">
                  <Palette className="w-3.5 h-3.5 text-[#14B8A6]" />
                  <span>Color Theme</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {THEME_OPTIONS.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setConfig({ ...config, theme: t.id })}
                      className={`px-3 py-2 rounded-xl border text-xs font-medium text-left flex items-center justify-between transition-all cursor-pointer ${
                        config.theme === t.id
                          ? 'border-[#14B8A6] bg-[#14B8A6]/10 text-white'
                          : 'border-[#282C36] bg-[#121316] text-stone-400 hover:border-stone-500'
                      }`}
                    >
                      <span className="truncate pr-1">{t.name}</span>
                      <span className={`w-3.5 h-3.5 rounded-full border shrink-0 ${t.color}`} />
                    </button>
                  ))}
                </div>
              </div>

              {/* Aspect Ratio */}
              <div>
                <div className="flex items-center gap-1.5 text-xs font-semibold text-stone-300 mb-2">
                  <span>Aspect Ratio</span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: '1:1' as const, label: 'Square (1:1)', desc: 'Feed & Quotes' },
                    { id: '9:16' as const, label: 'Story (9:16)', desc: 'Stories & Reels' },
                    { id: '16:9' as const, label: 'Banner (16:9)', desc: 'X & LinkedIn' },
                  ].map((asp) => (
                    <button
                      key={asp.id}
                      type="button"
                      onClick={() => setConfig({ ...config, aspect: asp.id })}
                      className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                        config.aspect === asp.id
                          ? 'bg-[#14B8A6]/15 border-[#14B8A6] text-[#2DD4BF] font-medium'
                          : 'bg-[#121316] border-[#282C36] text-stone-400 hover:text-white'
                      }`}
                    >
                      <div className="text-xs font-medium">{asp.label}</div>
                      <div className="text-[10px] text-stone-500 mt-0.5">{asp.desc}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Sizing & Watermark */}
              <div className="pt-3 border-t border-[#282C36] flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span className="text-xs text-stone-400">Typography Scale:</span>
                  <div className="flex items-center gap-1 bg-[#121316] p-1 rounded-lg border border-[#282C36]">
                    {(['sm', 'md', 'lg'] as const).map((sz) => (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => setConfig({ ...config, fontSize: sz })}
                        className={`px-2.5 py-0.5 rounded text-[11px] uppercase font-medium cursor-pointer transition-colors ${
                          config.fontSize === sz
                            ? 'bg-[#282C36] text-white font-semibold'
                            : 'text-stone-500 hover:text-stone-300'
                        }`}
                      >
                        {sz}
                      </button>
                    ))}
                  </div>
                </div>

                <label className="flex items-center gap-2 cursor-pointer text-xs text-stone-300">
                  <input
                    type="checkbox"
                    checked={config.showBranding}
                    onChange={(e) => setConfig({ ...config, showBranding: e.target.checked })}
                    className="rounded border-[#282C36] text-[#14B8A6] focus:ring-0"
                  />
                  <span>Watermark brand</span>
                </label>
              </div>
            </div>
          </div>

          {/* Live Canvas Preview Column (lg:col-span-6) */}
          <div
            className={`lg:col-span-6 flex flex-col items-center sticky top-36 ${
              mobileTab === 'editor' ? 'hidden lg:flex' : 'flex'
            }`}
          >
            {/* Top Toolbar */}
            <div className="w-full flex items-center justify-between mb-3 px-1">
              <span className="text-xs text-stone-400 font-medium flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span>Live 1080px Canvas Graphic</span>
              </span>
              <button
                onClick={handleShare}
                className="text-xs text-[#14B8A6] hover:text-[#2DD4BF] flex items-center gap-1 cursor-pointer transition-colors"
                title="Share graphic"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>Share Card</span>
              </button>
            </div>

            {/* Canvas Container with balanced presentation */}
            <div className="w-full p-4 sm:p-6 rounded-3xl bg-[#0D0E11] border border-[#282C36] flex items-center justify-center shadow-2xl overflow-hidden min-h-[380px]">
              <canvas
                ref={canvasRef}
                className="max-w-full max-h-[520px] w-auto h-auto rounded-2xl shadow-2xl object-contain border border-[#282C36]/60 transition-all"
              />
            </div>

            {/* Preview Action Buttons */}
            <div className="w-full grid grid-cols-2 gap-3 mt-4">
              <button
                onClick={handleCopyImage}
                className="py-2.5 px-4 rounded-xl bg-[#1C1F26] border border-[#282C36] hover:border-stone-500 text-xs font-medium text-stone-300 hover:text-white flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                {copiedImage ? (
                  <>
                    <Check className="w-4 h-4 text-emerald-400" />
                    <span className="text-emerald-400">Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" />
                    <span>Copy to Clipboard</span>
                  </>
                )}
              </button>

              <button
                onClick={handleDownload}
                className="py-2.5 px-4 rounded-xl bg-[#0F766E] hover:bg-[#14B8A6] text-white text-xs font-semibold flex items-center justify-center gap-2 transition-all shadow-md shadow-[#0F766E]/20 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>Download PNG</span>
              </button>
            </div>

            <p className="text-[11px] text-stone-500 mt-3 text-center">
              Rendered uncompressed at 1080px resolution for high-definition sharing.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
