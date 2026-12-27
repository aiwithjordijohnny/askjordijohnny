import React, { useState, useMemo } from 'react';
import { AdviceCard, CommunicationObjective, RecipientType } from '../types';
import { DISCOVER_ADVICE_CARDS } from '../data/initialData';
import {
  Search,
  Compass,
  Bookmark,
  Share2,
  ArrowRight,
  Sparkles,
  Check,
  CheckCircle2,
} from 'lucide-react';

interface DiscoverProps {
  onUseThis: (data: {
    situation: string;
    objective: CommunicationObjective;
    recipient: RecipientType;
  }) => void;
  onSaveToBoard: (item: {
    text: string;
    situation: string;
    whyItWorks?: string;
    level: 'good' | 'better' | 'best';
  }) => void;
  onOpenCreateCard: (text: string, title?: string) => void;
  onCopyText: (text: string) => void;
}

const CATEGORIES = [
  'All',
  'Workplace',
  'Friendship',
  'Family & Boundaries',
  'Career & Money',
  'Dating & Love',
  'Grief & Loss',
  'Accountability',
];

export const Discover: React.FC<DiscoverProps> = ({
  onUseThis,
  onSaveToBoard,
  onOpenCreateCard,
  onCopyText,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedTier, setSelectedTier] = useState<{ [cardId: string]: 'good' | 'better' | 'best' }>({});
  const [copiedCardId, setCopiedCardId] = useState<string | null>(null);

  const filteredCards = useMemo(() => {
    return DISCOVER_ADVICE_CARDS.filter((card) => {
      const matchesCategory =
        selectedCategory === 'All' || card.category.toLowerCase().includes(selectedCategory.toLowerCase());
      const query = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !query ||
        card.title.toLowerCase().includes(query) ||
        card.dilemma.toLowerCase().includes(query) ||
        card.principle.toLowerCase().includes(query) ||
        card.tags.some((t) => t.toLowerCase().includes(query)) ||
        card.best.toLowerCase().includes(query);

      return matchesCategory && matchesSearch;
    });
  }, [searchQuery, selectedCategory]);

  const handleCopy = (cardId: string, text: string) => {
    onCopyText(text);
    setCopiedCardId(cardId);
    setTimeout(() => setCopiedCardId(null), 2000);
  };

  return (
    <div className="min-h-screen bg-[#121316] text-[#FAF8F5] pb-24">
      {/* Page Header */}
      <div className="border-b border-[#282C36] bg-[#16181D]/60 py-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-6xl mx-auto">
          <div className="flex items-center gap-2 text-xs text-[#14B8A6] font-semibold uppercase tracking-wider mb-2">
            <Compass className="w-3.5 h-3.5" />
            <span>Discover Knowledge Base</span>
          </div>
          <h1 className="font-serif text-2xl sm:text-4xl font-normal text-cream-100 mb-2">
            Original Advice & Field-Tested Scripts
          </h1>
          <p className="text-xs sm:text-sm text-stone-400 max-w-2xl leading-relaxed">
            Browse real dilemmas, learn the underlying emotional principles, and save or
            customize tested scripts for your own conversations.
          </p>

          {/* Search Bar */}
          <div className="mt-6 max-w-xl relative">
            <Search className="w-4 h-4 text-stone-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by dilemma, keyword (e.g. money, late, boss, dinner)..."
              className="w-full pl-10 pr-4 py-3 rounded-xl bg-[#121316] border border-[#282C36] text-xs sm:text-sm text-cream-100 placeholder:text-stone-600 focus:outline-none focus:border-[#14B8A6] transition-colors"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs text-stone-500 hover:text-white"
              >
                Clear
              </button>
            )}
          </div>

          {/* Category Filter Tabs */}
          <div className="mt-5 flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
            {CATEGORIES.map((cat) => {
              const isSelected = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-all ${
                    isSelected
                      ? 'bg-[#14B8A6] text-white shadow-sm'
                      : 'bg-[#1C1F26] text-stone-400 hover:text-white hover:bg-[#282C36]'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Cards Grid */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        {filteredCards.length === 0 ? (
          <div className="p-12 rounded-2xl bg-[#16181D] border border-dashed border-[#282C36] text-center">
            <h3 className="font-serif text-lg font-medium text-cream-100 mb-2">
              No advice cards found
            </h3>
            <p className="text-xs text-stone-400 mb-4">
              Try searching for different terms or reset your category filter.
            </p>
            <button
              onClick={() => {
                setSearchQuery('');
                setSelectedCategory('All');
              }}
              className="px-4 py-2 rounded-xl bg-[#1C1F26] border border-[#282C36] text-xs font-medium text-cream-200 hover:border-stone-500"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {filteredCards.map((card) => {
              const activeTier = selectedTier[card.id] || 'best';
              const currentScript =
                activeTier === 'best'
                  ? card.best
                  : activeTier === 'better'
                  ? card.better
                  : card.good;

              return (
                <div
                  key={card.id}
                  className="p-6 rounded-2xl bg-[#16181D] border border-[#282C36] hover:border-[#282C36] transition-all flex flex-col justify-between"
                >
                  <div>
                    {/* Metadata zero-pill clean text */}
                    <div className="flex items-center gap-2 text-xs text-stone-400 mb-2.5">
                      <span className="font-medium text-[#2DD4BF]">{card.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{card.tags.join(', ')}</span>
                    </div>

                    <h2 className="font-serif text-lg font-medium text-cream-100 mb-2 leading-snug">
                      {card.title}
                    </h2>

                    <div className="text-xs text-stone-300 mb-4 leading-relaxed">
                      <strong className="text-stone-400 font-normal block mb-0.5">
                        The Situation:
                      </strong>
                      {card.dilemma}
                    </div>

                    {/* Principle Callout */}
                    <div className="p-3 rounded-xl bg-[#121316] border border-[#282C36] mb-5">
                      <span className="text-[11px] font-semibold text-[#14B8A6] block mb-1 uppercase tracking-wider">
                        Core Principle
                      </span>
                      <p className="text-xs text-cream-200 leading-relaxed italic">
                        "{card.principle}"
                      </p>
                    </div>

                    {/* Tier Selector (Good / Better / Best) */}
                    <div className="mb-3">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-[11px] font-medium text-stone-400 uppercase tracking-wide">
                          Response Tier
                        </span>
                        <span className="text-[11px] text-stone-500">
                          {activeTier === 'best'
                            ? 'High-EQ Master Script'
                            : activeTier === 'better'
                            ? 'Emotionally Aware'
                            : 'Direct & Clear'}
                        </span>
                      </div>
                      <div className="flex items-center gap-1 p-1 bg-[#121316] rounded-xl border border-[#282C36]">
                        {(['good', 'better', 'best'] as const).map((tier) => {
                          const isTierSelected = activeTier === tier;
                          return (
                            <button
                              key={tier}
                              onClick={() =>
                                setSelectedTier((prev) => ({ ...prev, [card.id]: tier }))
                              }
                              className={`flex-1 py-1 text-xs font-medium rounded-lg capitalize transition-all ${
                                isTierSelected
                                  ? tier === 'best'
                                    ? 'bg-[#0F766E] text-white shadow-sm'
                                    : 'bg-[#282C36] text-white'
                                  : 'text-stone-400 hover:text-stone-200'
                              }`}
                            >
                              {tier}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Script Output */}
                    <div className="p-4 rounded-xl bg-[#1C1F26] border border-[#282C36] mb-3 select-text">
                      <p className="font-serif text-sm text-cream-100 leading-relaxed italic">
                        "{currentScript}"
                      </p>
                    </div>

                    {/* Why this works */}
                    <div className="text-[11px] text-stone-400 leading-relaxed mb-4">
                      <strong className="text-stone-300 font-semibold">Why this works: </strong>
                      {card.whyItWorks}
                    </div>
                  </div>

                  {/* Actions Footer: Use This, Save, Share */}
                  <div className="pt-4 border-t border-[#282C36] flex items-center justify-between">
                    <button
                      onClick={() =>
                        onUseThis({
                          situation: card.dilemma,
                          objective: 'Set a Boundary',
                          recipient: 'Colleague / Boss',
                        })
                      }
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0F766E] hover:bg-[#14B8A6] text-white text-xs font-semibold tracking-wide transition-all shadow-md"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Use This in Studio</span>
                    </button>

                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => handleCopy(card.id, currentScript)}
                        className={`p-2 rounded-xl border text-xs transition-all ${
                          copiedCardId === card.id
                            ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300'
                            : 'bg-[#1C1F26] border-[#282C36] text-stone-300 hover:text-white hover:border-stone-500'
                        }`}
                        title="Copy text"
                      >
                        {copiedCardId === card.id ? (
                          <Check className="w-3.5 h-3.5" />
                        ) : (
                          <span className="text-[11px] font-medium px-1">Copy</span>
                        )}
                      </button>

                      <button
                        onClick={() =>
                          onSaveToBoard({
                            text: currentScript,
                            situation: card.dilemma,
                            whyItWorks: card.whyItWorks,
                            level: activeTier,
                          })
                        }
                        className="p-2 rounded-xl bg-[#1C1F26] border border-[#282C36] text-stone-300 hover:text-white hover:border-stone-500 transition-all"
                        title="Save to Board"
                      >
                        <Bookmark className="w-3.5 h-3.5" />
                      </button>

                      <button
                        onClick={() => onOpenCreateCard(currentScript, card.title)}
                        className="p-2 rounded-xl bg-[#1C1F26] border border-[#282C36] text-stone-300 hover:text-white hover:border-stone-500 transition-all"
                        title="Share as Quote Graphic"
                      >
                        <Share2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
