import React, { useState, useEffect, useCallback } from 'react';
import {
  PageTab,
  CommunicationObjective,
  RecipientType,
  ResponseLevel,
  Board,
  SavedItem,
  UserPreferences,
} from './types';
import {
  getStoredBoards,
  saveStoredBoards,
  getStoredSavedItems,
  saveStoredSavedItems,
  getStoredUserPrefs,
  saveStoredUserPrefs,
} from './utils/storage';
import { INITIAL_BOARDS, INITIAL_SAVED_ITEMS } from './data/initialData';
import { Navbar } from './components/Navbar';
import { ToastContainer, ToastMessage } from './components/Toast';
import { SaveToBoardModal } from './components/SaveToBoardModal';
import { Home } from './pages/Home';
import { ResponseStudio } from './pages/ResponseStudio';
import { Discover } from './pages/Discover';
import { Boards } from './pages/Boards';
import { CreateCard } from './pages/CreateCard';
import { Me } from './pages/Me';

export default function App() {
  const [activeTab, setActiveTab] = useState<PageTab>('home');
  const [isAiLive, setIsAiLive] = useState(false);

  // Core Persistent State
  const [boards, setBoards] = useState<Board[]>(() => getStoredBoards());
  const [savedItems, setSavedItems] = useState<SavedItem[]>(() => getStoredSavedItems());
  const [userPrefs, setUserPrefs] = useState<UserPreferences>(() => getStoredUserPrefs());

  // Inter-page State Transfer
  const [studioSituation, setStudioSituation] = useState('');
  const [studioObjective, setStudioObjective] = useState<CommunicationObjective>('Set a Boundary');
  const [studioRecipient, setStudioRecipient] = useState<RecipientType>('Colleague / Boss');

  const [createCardText, setCreateCardText] = useState(
    'You do not need permission to outgrow what depletes you.'
  );
  const [createCardTitle, setCreateCardTitle] = useState('SELF-RESPECT');

  // Save Modal State
  const [saveModalOpen, setSaveModalOpen] = useState(false);
  const [modalItemToSave, setModalItemToSave] = useState<{
    text: string;
    situation?: string;
    whyItWorks?: string;
    level?: ResponseLevel;
  } | null>(null);

  // Toast System
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const addToast = useCallback((message: string, type: 'success' | 'error' | 'info' = 'success') => {
    const id = `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  }, []);

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  // Check Backend AI Status
  useEffect(() => {
    async function checkStatus() {
      try {
        const res = await fetch('/api/status');
        if (res.ok) {
          const data = await res.json();
          setIsAiLive(Boolean(data.liveAiAvailable));
        }
      } catch (err) {
        console.warn('API status check offline, defaulting to curated engine:', err);
      }
    }
    checkStatus();
  }, []);

  // Sync to LocalStorage
  useEffect(() => {
    try {
      saveStoredBoards(boards);
    } catch (err) {
      console.warn('Failed to persist boards to localStorage:', err);
    }
  }, [boards]);

  useEffect(() => {
    try {
      saveStoredSavedItems(savedItems);
    } catch (err) {
      console.warn('Failed to persist saved items to localStorage:', err);
    }
  }, [savedItems]);

  useEffect(() => {
    try {
      saveStoredUserPrefs(userPrefs);
    } catch (err) {
      console.warn('Failed to persist user prefs to localStorage:', err);
    }
  }, [userPrefs]);

  // Board Actions
  const handleCreateBoard = (name: string, description: string): Board => {
    const newBoard: Board = {
      id: `board-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      name: name.trim(),
      description: description.trim(),
      iconName: 'folder',
      createdAt: new Date().toISOString(),
    };
    try {
      const updated = [...boards, newBoard];
      saveStoredBoards(updated);
      setBoards(updated);
      addToast(`Board "${newBoard.name}" created!`, 'success');
      return newBoard;
    } catch (err: any) {
      console.error('Failed to create board:', err);
      addToast('Failed to create board. Storage quota may be full.', 'error');
      throw err;
    }
  };

  const handleDeleteBoard = (boardId: string) => {
    try {
      const updatedBoards = boards.filter((b) => b.id !== boardId);
      const updatedItems = savedItems.filter((i) => i.boardId !== boardId);
      saveStoredBoards(updatedBoards);
      saveStoredSavedItems(updatedItems);
      setBoards(updatedBoards);
      setSavedItems(updatedItems);
      addToast('Board and its saved items removed', 'info');
    } catch (err) {
      console.error('Failed to delete board:', err);
      addToast('Error removing board from storage.', 'error');
    }
  };

  const handleSaveItem = (itemData: Omit<SavedItem, 'id' | 'createdAt'>): boolean => {
    try {
      const newItem: SavedItem = {
        ...itemData,
        id: `save-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
        createdAt: new Date().toISOString(),
      };
      const updated = [newItem, ...savedItems];
      saveStoredSavedItems(updated);
      setSavedItems(updated);

      const targetBoard = boards.find((b) => b.id === itemData.boardId);
      const boardLabel = targetBoard ? `"${targetBoard.name}"` : 'your board';
      addToast(`Response saved to ${boardLabel}!`, 'success');
      return true;
    } catch (err: any) {
      console.error('Failed to save response to board:', err);
      addToast('Failed to save response. Storage quota may be full or disabled.', 'error');
      return false;
    }
  };

  const handleDeleteItem = (itemId: string) => {
    try {
      const updated = savedItems.filter((i) => i.id !== itemId);
      saveStoredSavedItems(updated);
      setSavedItems(updated);
      addToast('Item removed from board', 'info');
    } catch (err) {
      console.error('Failed to delete item:', err);
      addToast('Error removing item from storage.', 'error');
    }
  };

  const handleResetData = () => {
    try {
      setBoards(INITIAL_BOARDS);
      setSavedItems(INITIAL_SAVED_ITEMS);
      saveStoredBoards(INITIAL_BOARDS);
      saveStoredSavedItems(INITIAL_SAVED_ITEMS);
      addToast('Reset to default curated boards and scripts', 'info');
    } catch (err) {
      console.error('Failed to reset data:', err);
      addToast('Error resetting default data.', 'error');
    }
  };

  // Navigation and cross-tab helpers
  const handleSelectSituationFromOutside = (data: {
    situation: string;
    objective: CommunicationObjective;
    recipient: RecipientType;
  }) => {
    setStudioSituation(data.situation);
    setStudioObjective(data.objective);
    setStudioRecipient(data.recipient);
    setActiveTab('studio');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenCreateWithText = (text: string, title?: string) => {
    setCreateCardText(text);
    if (title) setCreateCardTitle(title);
    setActiveTab('create');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenSaveModal = (item: {
    text: string;
    situation?: string;
    whyItWorks?: string;
    level?: ResponseLevel;
  }) => {
    setModalItemToSave(item);
    setSaveModalOpen(true);
  };

  const handleCopyText = (text: string) => {
    navigator.clipboard.writeText(text);
    addToast('Copied to clipboard!');
  };

  return (
    <div className="min-h-screen bg-[#121316] text-[#FAF8F5] flex flex-col font-sans selection:bg-[#0F766E]/40 selection:text-white">
      {/* Navigation */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        isAiLive={isAiLive}
        savedCount={savedItems.length}
      />

      {/* Main Page Content */}
      <main className="flex-1">
        {activeTab === 'home' && (
          <Home
            setActiveTab={setActiveTab}
            onSelectSituation={handleSelectSituationFromOutside}
            onOpenCreateWithText={handleOpenCreateWithText}
            onSaveToBoardClick={handleOpenSaveModal}
          />
        )}

        {activeTab === 'studio' && (
          <ResponseStudio
            initialSituation={studioSituation}
            initialObjective={studioObjective}
            initialRecipient={studioRecipient}
            onClearInitialSituation={() => setStudioSituation('')}
            onSaveToBoard={handleOpenSaveModal}
            onOpenCreateCard={handleOpenCreateWithText}
            onCopyText={handleCopyText}
            isAiLive={isAiLive}
            setActiveTab={setActiveTab}
          />
        )}

        {activeTab === 'discover' && (
          <Discover
            onUseThis={handleSelectSituationFromOutside}
            onSaveToBoard={handleOpenSaveModal}
            onOpenCreateCard={handleOpenCreateWithText}
            onCopyText={handleCopyText}
          />
        )}

        {activeTab === 'boards' && (
          <Boards
            boards={boards}
            savedItems={savedItems}
            onCreateBoard={handleCreateBoard}
            onDeleteBoard={handleDeleteBoard}
            onDeleteItem={handleDeleteItem}
            onOpenInStudio={handleSelectSituationFromOutside}
            onOpenInCreateCard={handleOpenCreateWithText}
            onCopyText={handleCopyText}
            setActiveTab={setActiveTab}
          />
        )}

        {activeTab === 'create' && (
          <CreateCard
            initialText={createCardText}
            initialTitle={createCardTitle}
            onCopyText={handleCopyText}
          />
        )}

        {activeTab === 'me' && (
          <Me
            userPrefs={userPrefs}
            onUpdateUserPrefs={(newPrefs) => {
              setUserPrefs(newPrefs);
              addToast('Preferences updated');
            }}
            boards={boards}
            savedItems={savedItems}
            isAiLive={isAiLive}
            onResetData={handleResetData}
          />
        )}
      </main>

      {/* Save To Board Modal */}
      {saveModalOpen && modalItemToSave && (
        <SaveToBoardModal
          isOpen={saveModalOpen}
          onClose={() => {
            setSaveModalOpen(false);
            setModalItemToSave(null);
          }}
          boards={boards}
          onCreateBoard={handleCreateBoard}
          onSaveItem={handleSaveItem}
          initialText={modalItemToSave.text}
          initialWhyItWorks={modalItemToSave.whyItWorks}
          initialSituation={modalItemToSave.situation}
          initialLevel={modalItemToSave.level}
        />
      )}

      {/* Global Toast Alerts */}
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
