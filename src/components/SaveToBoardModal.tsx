import React, { useState, useEffect } from 'react';
import { Board, SavedItem, ResponseLevel } from '../types';
import { X, FolderPlus, Bookmark, Check, AlertCircle } from 'lucide-react';

interface SaveToBoardModalProps {
  isOpen: boolean;
  onClose: () => void;
  boards: Board[];
  onCreateBoard: (name: string, description: string) => Board;
  onSaveItem: (item: Omit<SavedItem, 'id' | 'createdAt'>) => boolean;
  initialText: string;
  initialWhyItWorks?: string;
  initialSituation?: string;
  initialLevel?: ResponseLevel;
}

export const SaveToBoardModal: React.FC<SaveToBoardModalProps> = ({
  isOpen,
  onClose,
  boards,
  onCreateBoard,
  onSaveItem,
  initialText,
  initialWhyItWorks,
  initialSituation,
  initialLevel = 'best',
}) => {
  const [selectedBoardId, setSelectedBoardId] = useState<string>(boards[0]?.id || '');
  const [title, setTitle] = useState<string>('');
  const [isCreatingNewBoard, setIsCreatingNewBoard] = useState(false);
  const [newBoardName, setNewBoardName] = useState('');
  const [newBoardDesc, setNewBoardDesc] = useState('');
  const [error, setError] = useState<string>('');

  // Reset and sync state when opened
  useEffect(() => {
    if (isOpen) {
      if (initialSituation && initialSituation.trim()) {
        const clean = initialSituation.trim();
        setTitle(clean.length > 55 ? clean.slice(0, 52) + '...' : clean);
      } else {
        setTitle(`Saved ${initialLevel.toUpperCase()} response`);
      }
      setSelectedBoardId(boards[0]?.id || '');
      setIsCreatingNewBoard(false);
      setNewBoardName('');
      setNewBoardDesc('');
      setError('');
    }
  }, [isOpen, initialSituation, initialLevel, boards]);

  if (!isOpen) return null;

  const handleSave = () => {
    setError('');
    let targetBoardId = selectedBoardId;

    if (isCreatingNewBoard) {
      const trimmedName = newBoardName.trim();
      if (!trimmedName) {
        setError('Please enter a name for the new board.');
        return;
      }
      try {
        const created = onCreateBoard(trimmedName, newBoardDesc.trim());
        targetBoardId = created.id;
      } catch (err: any) {
        setError(err?.message || 'Failed to create new board.');
        return;
      }
    }

    if (!targetBoardId) {
      if (boards.length > 0) {
        targetBoardId = boards[0].id;
      } else {
        setError('Please select or create a board first.');
        return;
      }
    }

    try {
      const success = onSaveItem({
        boardId: targetBoardId,
        title: title.trim() || 'Untitled Response',
        text: initialText,
        whyItWorks: initialWhyItWorks,
        situation: initialSituation,
        level: initialLevel,
        tags: [initialLevel.toUpperCase()],
      });

      if (success !== false) {
        onClose();
      } else {
        setError('Failed to save response. Browser storage may be full or restricted.');
      }
    } catch (err: any) {
      setError(err?.message || 'Failed to save response to board.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in">
      <div className="relative w-full max-w-md bg-[#16181D] border border-[#282C36] rounded-2xl p-6 shadow-2xl text-[#FAF8F5]">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-[#282C36]">
          <div className="flex items-center gap-2.5">
            <Bookmark className="w-5 h-5 text-[#14B8A6]" />
            <h3 className="font-serif text-lg font-medium text-cream-100">Save to Boards</h3>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-stone-400 hover:text-white rounded-lg transition-colors hover:bg-[#282C36]"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="mt-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
            <span>{error}</span>
          </div>
        )}

        {/* Content Preview */}
        <div className="my-4 p-3 rounded-xl bg-[#1C1F26] border border-[#282C36]/60 text-xs text-stone-300 italic line-clamp-3">
          "{initialText}"
        </div>

        {/* Title Input */}
        <div className="mb-4">
          <label className="block text-xs font-medium text-stone-300 mb-1.5">
            Title / Quick Reference
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Boundary with manager about weekend hours"
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#1C1F26] border border-[#282C36] text-sm text-cream-100 focus:outline-none focus:border-[#14B8A6] transition-colors"
          />
        </div>

        {/* Choose Board */}
        {!isCreatingNewBoard ? (
          <div className="mb-5">
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-medium text-stone-300">Select Board</label>
              <button
                type="button"
                onClick={() => {
                  setError('');
                  setIsCreatingNewBoard(true);
                }}
                className="text-xs text-[#14B8A6] hover:underline flex items-center gap-1"
              >
                <FolderPlus className="w-3.5 h-3.5" />
                New Board
              </button>
            </div>
            <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
              {boards.map((b) => {
                const isSelected = selectedBoardId === b.id;
                return (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => {
                      setSelectedBoardId(b.id);
                      setError('');
                    }}
                    className={`w-full text-left px-3.5 py-2.5 rounded-xl border text-sm transition-all flex items-center justify-between ${
                      isSelected
                        ? 'bg-[#14B8A6]/10 border-[#14B8A6]/60 text-cream-100 font-medium'
                        : 'bg-[#1C1F26] border-[#282C36] text-stone-300 hover:border-stone-500'
                    }`}
                  >
                    <div>
                      <div className="font-medium text-cream-100">{b.name}</div>
                      <div className="text-xs text-stone-400 truncate">{b.description}</div>
                    </div>
                    {isSelected && <Check className="w-4 h-4 text-[#14B8A6] shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="mb-5 p-3.5 rounded-xl bg-[#1C1F26] border border-[#14B8A6]/40 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#14B8A6]">Create New Board</span>
              <button
                type="button"
                onClick={() => {
                  setError('');
                  setIsCreatingNewBoard(false);
                }}
                className="text-xs text-stone-400 hover:text-white"
              >
                Cancel
              </button>
            </div>
            <div>
              <input
                type="text"
                placeholder="Board Name (e.g. Tough Client Talks)"
                value={newBoardName}
                onChange={(e) => {
                  setNewBoardName(e.target.value);
                  if (error) setError('');
                }}
                className="w-full px-3 py-2 rounded-lg bg-[#121316] border border-[#282C36] text-xs text-cream-100 focus:outline-none focus:border-[#14B8A6]"
                autoFocus
              />
            </div>
            <div>
              <input
                type="text"
                placeholder="Optional description"
                value={newBoardDesc}
                onChange={(e) => setNewBoardDesc(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#121316] border border-[#282C36] text-xs text-cream-100 focus:outline-none focus:border-[#14B8A6]"
              />
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-[#282C36]">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium text-stone-400 hover:text-white transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="px-5 py-2.5 rounded-xl bg-[#0F766E] hover:bg-[#14B8A6] text-white text-xs font-semibold tracking-wide transition-all shadow-md hover:shadow-[#14B8A6]/20"
          >
            Save to Board
          </button>
        </div>
      </div>
    </div>
  );
};
