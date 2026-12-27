import React, { useState } from 'react';
import { Board, SavedItem, PageTab, CommunicationObjective, RecipientType } from '../types';
import {
  Bookmark,
  FolderPlus,
  Trash2,
  Copy,
  Check,
  Share2,
  ArrowRight,
  Sparkles,
  Sliders,
  Briefcase,
  HeartHandshake,
  Shield,
  MessageSquare,
  Search,
} from 'lucide-react';

interface BoardsProps {
  boards: Board[];
  savedItems: SavedItem[];
  onCreateBoard: (name: string, description: string) => Board;
  onDeleteBoard: (boardId: string) => void;
  onDeleteItem: (itemId: string) => void;
  onOpenInStudio: (data: {
    situation: string;
    objective: CommunicationObjective;
    recipient: RecipientType;
  }) => void;
  onOpenInCreateCard: (text: string, title?: string) => void;
  onCopyText: (text: string) => void;
  setActiveTab: (tab: PageTab) => void;
}

export const Boards: React.FC<BoardsProps> = ({
  boards,
  savedItems,
  onCreateBoard,
  onDeleteBoard,
  onDeleteItem,
  onOpenInStudio,
  onOpenInCreateCard,
  onCopyText,
  setActiveTab,
}) => {
  const [selectedBoardId, setSelectedBoardId] = useState<string>('all');
  const [searchFilter, setSearchFilter] = useState('');
  const [copiedItemId, setCopiedItemId] = useState<string | null>(null);

  // New Board modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newBoardName, setNewBoardName] = useState('');
  const [newBoardDesc, setNewBoardDesc] = useState('');

  const filteredItems = savedItems.filter((item) => {
    const matchesBoard = selectedBoardId === 'all' || item.boardId === selectedBoardId;
    const query = searchFilter.toLowerCase().trim();
    const matchesSearch =
      !query ||
      item.title.toLowerCase().includes(query) ||
      item.text.toLowerCase().includes(query) ||
      (item.situation && item.situation.toLowerCase().includes(query)) ||
      (item.tags && item.tags.some((t) => t.toLowerCase().includes(query)));

    return matchesBoard && matchesSearch;
  });

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBoardName.trim()) return;
    const created = onCreateBoard(newBoardName.trim(), newBoardDesc.trim());
    setSelectedBoardId(created.id);
    setNewBoardName('');
    setNewBoardDesc('');
    setIsModalOpen(false);
  };

  const handleCopy = (itemId: string, text: string) => {
    onCopyText(text);
    setCopiedItemId(itemId);
    setTimeout(() => setCopiedItemId(null), 2000);
  };

  const getBoardIcon = (iconName: string) => {
    switch (iconName) {
      case 'briefcase':
        return Briefcase;
      case 'heart-handshake':
        return HeartHandshake;
      case 'shield':
        return Shield;
      default:
        return MessageSquare;
    }
  };

  return (
    <div className="min-h-screen bg-[#121316] text-[#FAF8F5] pb-24">
      {/* Header */}
      <div className="border-b border-[#282C36] bg-[#16181D]/60 py-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs text-[#14B8A6] font-semibold uppercase tracking-wider mb-2">
              <Bookmark className="w-3.5 h-3.5" />
              <span>Personal Knowledge Vault</span>
            </div>
            <h1 className="font-serif text-2xl sm:text-4xl font-normal text-cream-100 mb-1">
              Your Boards & Saved Scripts
            </h1>
            <p className="text-xs sm:text-sm text-stone-400">
              Organized collections of high-EQ responses, ready for any conversation.
            </p>
          </div>

          <button
            onClick={() => setIsModalOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0F766E] hover:bg-[#14B8A6] text-white text-xs font-semibold tracking-wide transition-all shadow-md self-start sm:self-auto"
          >
            <FolderPlus className="w-4 h-4" />
            <span>Create New Board</span>
          </button>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Board Selectors */}
        <div className="flex items-center gap-2 overflow-x-auto pb-4 mb-6 scrollbar-none">
          <button
            onClick={() => setSelectedBoardId('all')}
            className={`px-4 py-2 rounded-xl text-xs font-medium whitespace-nowrap transition-all border ${
              selectedBoardId === 'all'
                ? 'bg-[#14B8A6] border-[#14B8A6] text-white shadow-sm'
                : 'bg-[#16181D] border-[#282C36] text-stone-400 hover:text-white'
            }`}
          >
            All Saved ({savedItems.length})
          </button>

          {boards.map((b) => {
            const count = savedItems.filter((i) => i.boardId === b.id).length;
            const isSelected = selectedBoardId === b.id;
            const Icon = getBoardIcon(b.iconName);
            return (
              <div key={b.id} className="flex items-center">
                <button
                  onClick={() => setSelectedBoardId(b.id)}
                  className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-medium whitespace-nowrap transition-all border ${
                    isSelected
                      ? 'bg-[#14B8A6] border-[#14B8A6] text-white shadow-sm'
                      : 'bg-[#16181D] border-[#282C36] text-stone-400 hover:text-white'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{b.name}</span>
                  <span className="opacity-70 text-[10px]">({count})</span>
                </button>
              </div>
            );
          })}
        </div>

        {/* Search Bar for Saved Items */}
        <div className="max-w-md mb-8 relative">
          <Search className="w-4 h-4 text-stone-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchFilter}
            onChange={(e) => setSearchFilter(e.target.value)}
            placeholder="Search saved responses by keyword..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#16181D] border border-[#282C36] text-xs text-cream-100 placeholder:text-stone-600 focus:outline-none focus:border-[#14B8A6]"
          />
        </div>

        {/* Items List */}
        {filteredItems.length === 0 ? (
          <div className="p-12 rounded-2xl bg-[#16181D] border border-dashed border-[#282C36] text-center max-w-lg mx-auto">
            <Bookmark className="w-8 h-8 text-stone-500 mx-auto mb-3" />
            <h3 className="font-serif text-lg font-medium text-cream-100 mb-1">
              No saved responses here yet
            </h3>
            <p className="text-xs text-stone-400 mb-6">
              Generate responses in the Studio or browse the Discover library, and click
              "Save" to keep them handy.
            </p>
            <div className="flex items-center justify-center gap-3">
              <button
                onClick={() => setActiveTab('studio')}
                className="px-4 py-2 rounded-xl bg-[#0F766E] text-white text-xs font-semibold hover:bg-[#14B8A6]"
              >
                Go to Studio
              </button>
              <button
                onClick={() => setActiveTab('discover')}
                className="px-4 py-2 rounded-xl bg-[#1C1F26] text-stone-300 text-xs font-medium hover:text-white border border-[#282C36]"
              >
                Explore Discover
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {filteredItems.map((item) => {
              const currentBoard = boards.find((b) => b.id === item.boardId);
              return (
                <div
                  key={item.id}
                  className="p-6 rounded-2xl bg-[#16181D] border border-[#282C36] hover:border-stone-600 transition-all flex flex-col justify-between"
                >
                  <div>
                    {/* Header info */}
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2 text-xs text-stone-400">
                        <span className="font-medium text-[#2DD4BF]">
                          {currentBoard?.name || 'General Board'}
                        </span>
                        {item.level && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="uppercase text-[10px] tracking-wider text-stone-400">
                              {item.level} tier
                            </span>
                          </>
                        )}
                      </div>
                      <button
                        onClick={() => onDeleteItem(item.id)}
                        className="text-stone-500 hover:text-rose-400 p-1 rounded-md transition-colors"
                        title="Remove from board"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <h3 className="font-serif text-base font-medium text-cream-100 mb-2">
                      {item.title}
                    </h3>

                    {item.situation && (
                      <p className="text-xs text-stone-400 mb-3 italic">
                        Context: "{item.situation}"
                      </p>
                    )}

                    {/* Script content */}
                    <div className="p-4 rounded-xl bg-[#121316] border border-[#282C36] mb-3 select-text">
                      <p className="font-serif text-sm text-cream-100 leading-relaxed italic">
                        "{item.text}"
                      </p>
                    </div>

                    {item.whyItWorks && (
                      <div className="text-[11px] text-stone-400 leading-relaxed mb-4">
                        <strong className="text-stone-300">Why it works: </strong>
                        {item.whyItWorks}
                      </div>
                    )}
                  </div>

                  {/* Actions Bar */}
                  <div className="pt-3 border-t border-[#282C36] flex items-center justify-between">
                    <button
                      onClick={() =>
                        onOpenInStudio({
                          situation: item.situation || item.title,
                          objective: 'Set a Boundary',
                          recipient: 'Colleague / Boss',
                        })
                      }
                      className="text-xs text-[#14B8A6] hover:underline font-medium flex items-center gap-1"
                    >
                      <Sliders className="w-3 h-3" />
                      <span>Reopen in Studio</span>
                    </button>

                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => handleCopy(item.id, item.text)}
                        className={`flex items-center gap-1 px-3 py-1.5 rounded-lg border text-xs font-medium transition-all ${
                          copiedItemId === item.id
                            ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                            : 'bg-[#1C1F26] border-[#282C36] text-stone-300 hover:text-white'
                        }`}
                      >
                        {copiedItemId === item.id ? (
                          <Check className="w-3 h-3 text-emerald-400" />
                        ) : (
                          <Copy className="w-3 h-3" />
                        )}
                        <span>{copiedItemId === item.id ? 'Copied' : 'Copy'}</span>
                      </button>

                      <button
                        onClick={() => onOpenInCreateCard(item.text, item.title)}
                        className="p-1.5 rounded-lg bg-[#1C1F26] border border-[#282C36] text-stone-300 hover:text-white hover:border-stone-500"
                        title="Create Quote Card"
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

      {/* New Board Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in">
          <form
            onSubmit={handleCreateSubmit}
            className="w-full max-w-md bg-[#16181D] border border-[#282C36] rounded-2xl p-6 shadow-2xl text-[#FAF8F5]"
          >
            <h3 className="font-serif text-lg font-medium text-cream-100 mb-4">
              Create New Board
            </h3>
            <div className="space-y-4 mb-6">
              <div>
                <label className="block text-xs font-medium text-stone-300 mb-1.5">
                  Board Name
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Tough Conversations with Partner"
                  value={newBoardName}
                  onChange={(e) => setNewBoardName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#121316] border border-[#282C36] text-xs text-cream-100 focus:outline-none focus:border-[#14B8A6]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-stone-300 mb-1.5">
                  Description
                </label>
                <textarea
                  rows={2}
                  placeholder="Brief note on what situations this board is for..."
                  value={newBoardDesc}
                  onChange={(e) => setNewBoardDesc(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl bg-[#121316] border border-[#282C36] text-xs text-cream-100 focus:outline-none focus:border-[#14B8A6] resize-none"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="px-4 py-2 text-xs font-medium text-stone-400 hover:text-white"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-[#0F766E] hover:bg-[#14B8A6] text-white text-xs font-semibold"
              >
                Create Board
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
