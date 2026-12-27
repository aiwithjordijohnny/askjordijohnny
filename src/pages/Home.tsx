import React, { useState } from 'react';
import { PageTab, CommunicationObjective, RecipientType, AdviceCard } from '../types';
import { HOME_EXAMPLE_SITUATIONS, DISCOVER_ADVICE_CARDS } from '../data/initialData';
import {
  Sparkles,
  ArrowRight,
  ShieldCheck,
  HeartHandshake,
  Lightbulb,
  CheckCircle2,
  Bookmark,
  Share2,
} from 'lucide-react';

interface HomeProps {
  setActiveTab: (tab: PageTab) => void;
  onSelectSituation: (data: {
    situation: string;
    objective: CommunicationObjective;
    recipient: RecipientType;
  }) => void;
  onOpenCreateWithText: (text: string, title?: string) => void;
  onSaveToBoardClick: (item: { text: string; situation: string; whyItWorks: string }) => void;
}

export const Home: React.FC<HomeProps> = ({
  setActiveTab,
  onSelectSituation,
  onOpenCreateWithText,
  onSaveToBoardClick,
}) => {
  const [quickInput, setQuickInput] = useState('');

  const handleQuickSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickInput.trim()) {
      setActiveTab('studio');
      return;
    }
    onSelectSituation({
      situation: quickInput.trim(),
      objective: 'Set a Boundary',
      recipient: 'Colleague / Boss',
    });
  };

  const featuredAdvice = DISCOVER_ADVICE_CARDS.slice(0, 3);

  return (
    <div className="min-h-screen bg-[#121316] text-[#FAF8F5] pb-24">
      {/* Hero Section */}
      <section className="relative pt-12 sm:pt-20 pb-16 px-4 sm:px-6 lg:px-8 max-w-5xl mx-auto text-center">
        {/* Subtle ambient light */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-96 h-96 bg-[#0F766E]/15 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#1C1F26] border border-[#282C36] text-xs font-medium text-[#2DD4BF] mb-6">
            <Sparkles className="w-3.5 h-3.5 text-[#14B8A6]" />
            <span>Find the right words for any moment</span>
          </div>

          <h1 className="font-serif text-3xl sm:text-5xl lg:text-6xl font-normal tracking-tight text-cream-100 leading-[1.15] max-w-4xl mx-auto mb-6">
            Sometimes you know what you feel.
            <span className="block italic text-[#14B8A6] mt-2">
              You just don't know what to say.
            </span>
          </h1>

          <p className="text-base sm:text-lg text-cream-400 max-w-2xl mx-auto leading-relaxed mb-10">
            Ask Jordi Johnny is your emotional communication companion. Transform internal
            hesitation, frustration, or reactive impulses into clear, dignified responses
            that protect boundaries and preserve relationships.
          </p>

          {/* Quick Find My Words Launch Box */}
          <form
            onSubmit={handleQuickSubmit}
            className="max-w-2xl mx-auto bg-[#16181D] border border-[#282C36] rounded-2xl p-2.5 sm:p-3 shadow-2xl transition-all focus-within:border-[#14B8A6]/70 focus-within:ring-2 focus-within:ring-[#14B8A6]/20"
          >
            <div className="flex flex-col sm:flex-row items-stretch gap-2.5">
              <input
                type="text"
                value={quickInput}
                onChange={(e) => setQuickInput(e.target.value)}
                placeholder="What's the situation? e.g. Coworker asking for favors at 5 PM on Friday..."
                className="flex-1 bg-transparent px-4 py-3 text-sm text-cream-100 placeholder:text-stone-500 focus:outline-none"
              />
              <button
                type="submit"
                className="flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#0F766E] hover:bg-[#14B8A6] text-white text-sm font-semibold tracking-wide transition-all shadow-lg shadow-[#0F766E]/25 shrink-0"
              >
                <span>Find My Words</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </form>
        </div>
      </section>

      {/* Example Situations Grid */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-8 gap-4">
          <div>
            <div className="text-xs uppercase tracking-widest text-[#14B8A6] font-semibold mb-1">
              Curated Dilemmas
            </div>
            <h2 className="font-serif text-2xl sm:text-3xl font-medium text-cream-100">
              Start with a real-life situation
            </h2>
          </div>
          <button
            onClick={() => setActiveTab('studio')}
            className="text-xs text-stone-400 hover:text-cream-100 flex items-center gap-1 transition-colors self-start sm:self-auto"
          >
            <span>Custom Situation</span>
            <ArrowRight className="w-3.5 h-3.5 text-[#14B8A6]" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {HOME_EXAMPLE_SITUATIONS.map((ex, idx) => (
            <div
              key={idx}
              onClick={() =>
                onSelectSituation({
                  situation: ex.description,
                  objective: ex.objective,
                  recipient: ex.recipient,
                })
              }
              className="group cursor-pointer p-5 rounded-2xl bg-[#16181D] border border-[#282C36] hover:border-[#14B8A6]/60 hover:bg-[#1C1F26] transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center gap-2 text-xs text-stone-400 mb-3">
                  <span>{ex.recipient}</span>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#2DD4BF] font-medium">{ex.objective}</span>
                </div>
                <h3 className="font-serif text-base font-medium text-cream-100 group-hover:text-white mb-2 leading-snug">
                  {ex.title}
                </h3>
                <p className="text-xs text-cream-400 leading-relaxed line-clamp-2">
                  {ex.description}
                </p>
              </div>

              <div className="mt-5 pt-3 border-t border-[#282C36]/60 flex items-center justify-between text-xs text-[#14B8A6] font-medium">
                <span>View Good / Better / Best</span>
                <ArrowRight className="w-3.5 h-3.5 transform group-hover:translate-x-1 transition-transform" />
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Before vs. After Transformation Showcase */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="p-8 sm:p-10 rounded-3xl bg-gradient-to-b from-[#1C1F26] to-[#16181D] border border-[#282C36] shadow-xl">
          <div className="text-center max-w-xl mx-auto mb-10">
            <span className="text-xs uppercase tracking-widest text-[#14B8A6] font-semibold">
              The Evolution of Tone
            </span>
            <h3 className="font-serif text-2xl sm:text-3xl font-medium text-cream-100 mt-2">
              From impulsive reaction to masterful resolution
            </h3>
            <p className="text-xs text-stone-400 mt-2">
              Scenario: Pushing back on unrealistic weekend demands from a superior.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* The Impulse */}
            <div className="p-6 rounded-2xl bg-[#121316] border border-rose-500/20 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2 text-xs font-semibold text-rose-400 mb-3">
                  <span className="w-2 h-2 rounded-full bg-rose-500" />
                  <span>The Reactive Impulse (Anxious or Passive-Aggressive)</span>
                </div>
                <p className="font-serif text-sm italic text-stone-300 leading-relaxed">
                  "I guess I can try to log on later, but I already have plans and this wasn't on my plate earlier. It's really hard when everything is always an emergency."
                </p>
              </div>
              <div className="mt-5 pt-4 border-t border-[#282C36] text-[11px] text-stone-400 leading-relaxed">
                <strong>Why it backfires:</strong> Leaks resentment without actually declining. You sacrifice your personal time while sounding grudging and unprofessional.
              </div>
            </div>

            {/* The Ask Jordi Johnny "Best" */}
            <div className="p-6 rounded-2xl bg-[#121316] border border-[#14B8A6]/40 flex flex-col justify-between shadow-lg shadow-[#14B8A6]/5">
              <div>
                <div className="flex items-center gap-2 text-xs font-semibold text-[#2DD4BF] mb-3">
                  <span className="w-2 h-2 rounded-full bg-[#14B8A6]" />
                  <span>The Ask Jordi Johnny "Best" Response</span>
                </div>
                <p className="font-serif text-sm italic text-cream-100 leading-relaxed">
                  "I want to make sure this deliverable gets the focus it requires. My commitments are fully locked for the weekend, so I will prioritize this first thing Monday at 9 AM. If this timeline doesn't work, let me know who can step in to cover."
                </p>
              </div>
              <div className="mt-5 pt-4 border-t border-[#282C36] text-[11px] text-[#2DD4BF]/90 leading-relaxed">
                <strong>Why it works:</strong> Zero defensive excuses. Establishes a calm, immovable boundary while framing the delay around quality and offering clear operational clarity.
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Core Communication Principles */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <span className="text-xs uppercase tracking-widest text-[#14B8A6] font-semibold">
            Our Foundation
          </span>
          <h2 className="font-serif text-2xl sm:text-3xl font-medium text-cream-100 mt-2">
            The Three Principles of Dignified Communication
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="p-6 rounded-2xl bg-[#16181D] border border-[#282C36]">
            <div className="w-10 h-10 rounded-xl bg-[#0F766E]/20 text-[#14B8A6] flex items-center justify-center mb-4">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <h3 className="font-serif text-lg font-medium text-cream-100 mb-2">
              01. Never Assume Malice
            </h3>
            <p className="text-xs text-cream-400 leading-relaxed">
              When context is ambiguous, never assume another person's negative intentions.
              State observable facts calmly and leave room for clarification without accusing.
            </p>
          </div>

          <div className="p-6 rounded-2xl bg-[#16181D] border border-[#282C36]">
            <div className="w-10 h-10 rounded-xl bg-[#0F766E]/20 text-[#14B8A6] flex items-center justify-center mb-4">
              <HeartHandshake className="w-5 h-5" />
            </div>
            <h3 className="font-serif text-lg font-medium text-cream-100 mb-2">
              02. Boundaries Without Apology
            </h3>
            <p className="text-xs text-cream-400 leading-relaxed">
              You do not need to fabricate fake excuses or illness to justify resting or
              saying no. True kindness is clean, prompt clarity rather than delayed resentment.
            </p>
          </div>

          <div className="p-6 rounded-2xl bg-[#16181D] border border-[#282C36]">
            <div className="w-10 h-10 rounded-xl bg-[#0F766E]/20 text-[#14B8A6] flex items-center justify-center mb-4">
              <Lightbulb className="w-5 h-5" />
            </div>
            <h3 className="font-serif text-lg font-medium text-cream-100 mb-2">
              03. Preserving Dignity
            </h3>
            <p className="text-xs text-cream-400 leading-relaxed">
              Winning an argument by embarrassing the other person always loses in the long
              run. Phrasing should allow both parties to walk away with self-respect intact.
            </p>
          </div>
        </div>
      </section>

      {/* Featured Advice from Discover */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="flex items-center justify-between mb-8">
          <div>
            <span className="text-xs uppercase tracking-widest text-[#14B8A6] font-semibold">
              From the Library
            </span>
            <h2 className="font-serif text-2xl sm:text-3xl font-medium text-cream-100 mt-1">
              Featured Communication Scripts
            </h2>
          </div>
          <button
            onClick={() => setActiveTab('discover')}
            className="text-xs text-[#14B8A6] hover:underline flex items-center gap-1"
          >
            <span>Explore All</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {featuredAdvice.map((card) => (
            <div
              key={card.id}
              className="p-6 rounded-2xl bg-[#16181D] border border-[#282C36] flex flex-col justify-between"
            >
              <div>
                <div className="text-xs text-stone-400 mb-2">{card.category}</div>
                <h3 className="font-serif text-base font-medium text-cream-100 mb-3">
                  {card.title}
                </h3>
                <div className="p-3 rounded-xl bg-[#121316] border border-[#282C36] text-xs text-stone-300 italic mb-4">
                  "{card.best}"
                </div>
                <p className="text-[11px] text-cream-400 leading-relaxed">
                  <strong>Principle:</strong> {card.principle}
                </p>
              </div>

              <div className="mt-5 pt-4 border-t border-[#282C36] flex items-center justify-between text-xs">
                <button
                  onClick={() =>
                    onSelectSituation({
                      situation: card.dilemma,
                      objective: 'Set a Boundary',
                      recipient: 'Colleague / Boss',
                    })
                  }
                  className="text-[#14B8A6] hover:underline font-medium"
                >
                  Use in Studio →
                </button>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() =>
                      onSaveToBoardClick({
                        text: card.best,
                        situation: card.dilemma,
                        whyItWorks: card.whyItWorks,
                      })
                    }
                    className="p-1.5 text-stone-400 hover:text-white rounded-lg hover:bg-[#282C36]"
                    title="Save to Board"
                  >
                    <Bookmark className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => onOpenCreateWithText(card.best, card.title)}
                    className="p-1.5 text-stone-400 hover:text-white rounded-lg hover:bg-[#282C36]"
                    title="Create Card Graphic"
                  >
                    <Share2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Bottom CTA Banner */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-10">
        <div className="text-center p-10 rounded-3xl bg-gradient-to-r from-[#16181D] via-[#1C1F26] to-[#16181D] border border-[#14B8A6]/30">
          <h2 className="font-serif text-2xl sm:text-3xl font-medium text-cream-100 mb-3">
            Have a conversation on your mind right now?
          </h2>
          <p className="text-xs sm:text-sm text-stone-300 max-w-lg mx-auto mb-6">
            Describe what happened in your own words. We'll give you Good, Better, and
            Best variations in seconds.
          </p>
          <button
            onClick={() => setActiveTab('studio')}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#0F766E] hover:bg-[#14B8A6] text-white text-sm font-semibold tracking-wide transition-all shadow-lg"
          >
            <span>Open Response Studio</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </section>
    </div>
  );
};
