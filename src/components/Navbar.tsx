import React from 'react';
import { PageTab } from '../types';
import {
  Sparkles,
  Compass,
  Bookmark,
  PenTool,
  User,
  Home,
  Sliders,
  CheckCircle,
  HelpCircle,
} from 'lucide-react';

interface NavbarProps {
  activeTab: PageTab;
  setActiveTab: (tab: PageTab) => void;
  isAiLive: boolean;
  savedCount: number;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  setActiveTab,
  isAiLive,
  savedCount,
}) => {
  const [showStatusTooltip, setShowStatusTooltip] = React.useState(false);

  const navItems = [
    { id: 'home' as PageTab, label: 'Home', icon: Home },
    { id: 'studio' as PageTab, label: 'Response Studio', icon: Sliders },
    { id: 'discover' as PageTab, label: 'Discover', icon: Compass },
    { id: 'boards' as PageTab, label: 'Boards', icon: Bookmark, badge: savedCount > 0 ? savedCount : undefined },
    { id: 'create' as PageTab, label: 'Create Card', icon: PenTool },
    { id: 'me' as PageTab, label: 'Me', icon: User },
  ];

  return (
    <>
      {/* Top Header for Desktop & Tablet */}
      <header className="sticky top-0 z-40 w-full border-b border-[#282C36]/80 bg-[#121316]/90 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-18 flex items-center justify-between">
          {/* Brand */}
          <div
            onClick={() => setActiveTab('home')}
            className="flex items-center gap-3 cursor-pointer group"
          >
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#1C1F26] to-[#282C36] border border-[#14B8A6]/40 flex items-center justify-center text-[#14B8A6] shadow-sm group-hover:border-[#14B8A6] transition-all">
              <span className="font-serif text-lg font-bold tracking-tight">JJ</span>
            </div>
            <div>
              <div className="flex items-baseline gap-2">
                <span className="font-serif text-xl font-semibold tracking-tight text-cream-100 group-hover:text-[#2DD4BF] transition-colors">
                  Ask Jordi Johnny
                </span>
              </div>
              <p className="text-[11px] text-cream-400 hidden sm:block">
                Find the right words for any moment
              </p>
            </div>
          </div>

          {/* Desktop Navigation Links */}
          <nav className="hidden md:flex items-center gap-1 bg-[#16181D] p-1.5 rounded-2xl border border-[#282C36]">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-medium transition-all relative ${
                    isActive
                      ? 'bg-[#1C1F26] text-cream-100 shadow-sm border border-[#282C36]'
                      : 'text-stone-400 hover:text-cream-200 hover:bg-[#1C1F26]/50'
                  }`}
                >
                  <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-[#14B8A6]' : 'text-stone-400'}`} />
                  <span>{item.label}</span>
                  {item.badge !== undefined && (
                    <span className="ml-0.5 px-1.5 py-0.2 text-[10px] rounded-full bg-[#14B8A6]/20 text-[#2DD4BF] font-mono">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Engine Status & CTA */}
          <div className="flex items-center gap-3">
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowStatusTooltip(!showStatusTooltip)}
                onMouseEnter={() => setShowStatusTooltip(true)}
                onMouseLeave={() => setShowStatusTooltip(false)}
                className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#16181D] border border-[#282C36] text-[11px] text-stone-300 hover:border-stone-500 transition-colors"
              >
                <span
                  className={`w-2 h-2 rounded-full ${
                    isAiLive ? 'bg-emerald-400 animate-pulse' : 'bg-[#14B8A6]'
                  }`}
                />
                <span className="hidden sm:inline">
                  {isAiLive ? 'Gemini 3.8 Live' : 'Curated Engine'}
                </span>
                <HelpCircle className="w-3 h-3 text-stone-500" />
              </button>

              {/* Status explanation popover */}
              {showStatusTooltip && (
                <div className="absolute right-0 mt-2 w-72 p-3.5 rounded-xl bg-[#1C1F26] border border-[#282C36] shadow-2xl text-xs text-stone-300 z-50 animate-in fade-in">
                  <div className="font-semibold text-cream-100 mb-1 flex items-center gap-1.5">
                    <CheckCircle className="w-3.5 h-3.5 text-[#14B8A6]" />
                    {isAiLive ? 'Gemini Live AI Active' : 'Curated Intelligence Active'}
                  </div>
                  <p className="text-[11px] leading-relaxed text-stone-400">
                    {isAiLive
                      ? 'Responses are generated live via Google Gemini 3.8 Flash model through our secure server proxy.'
                      : 'Running in zero-cost Curated Engine mode. High-EQ responses are tailored based on your situation keywords, context, and tone. Connect a Gemini API key anytime for live dynamic inference.'}
                  </p>
                </div>
              )}
            </div>

            <button
              onClick={() => setActiveTab('studio')}
              className="hidden lg:flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0F766E] hover:bg-[#14B8A6] text-white text-xs font-semibold tracking-wide transition-all shadow-md shadow-[#0F766E]/20"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Find My Words</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Bottom Navigation Bar */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#121316]/95 border-t border-[#282C36] backdrop-blur-lg px-2 py-2 flex items-center justify-around">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`flex flex-col items-center gap-1 py-1 px-2.5 rounded-xl transition-all relative ${
                isActive ? 'text-[#14B8A6]' : 'text-stone-400'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span className="text-[10px] font-medium">{item.label}</span>
              {item.badge !== undefined && (
                <span className="absolute top-0 right-1 px-1 text-[9px] rounded-full bg-[#14B8A6] text-white font-mono">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>
    </>
  );
};
