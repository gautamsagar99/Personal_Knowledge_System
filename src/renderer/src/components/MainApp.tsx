import { useState, useEffect, useRef } from 'react';
import { Search, FolderSync, Trash2, FileText, CheckCircle2, RotateCcw, Moon, Sun, Bell, Menu, ArrowLeft } from 'lucide-react';
import { Editor, Note } from './Editor';

interface MainAppProps {
  vaultPath: string;
  onSwitchVault: () => void;
  isDarkMode: boolean;
  onToggleTheme: () => void;
}

type Tab = 'notes' | 'tasks' | 'reminders' | 'trash';

export function MainApp({ vaultPath, onSwitchVault, isDarkMode, onToggleTheme }: MainAppProps) {
  const [items, setItems] = useState<Note[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [currentTab, setCurrentTab] = useState<Tab>('notes');
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  
  const inputRef = useRef<HTMLInputElement>(null);

  const fetchItems = async () => {
    setIsLoading(true);
    try {
      const response = await window.api.readDir({ folderPath: vaultPath, subDir: currentTab });
      if (response.success && response.data) {
        const activeItems = response.data.sort((a, b) => 
          new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime()
        );
        setItems(activeItems);
      } else {
        setItems([]);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  const syncWithServer = async () => {
    try {
      const allLocal = [];
      const dirs = ['notes', 'tasks', 'reminders', 'trash'];
      for (const dir of dirs) {
        const response = await window.api.readDir({ folderPath: vaultPath, subDir: dir });
        if (response.success && response.data) {
          allLocal.push(...response.data);
        }
      }

      const res = await fetch('https://sagarserver.duckdns.org/api/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items: allLocal }),
      });
      
      if (!res.ok) throw new Error('Sync failed');
      const data = await res.json();
      
      if (data.items) {
        let changed = false;
        for (const item of data.items) {
          const subDir = item.deleted ? 'trash' : (item.type === 'task' ? 'tasks' : item.type === 'reminder' ? 'reminders' : 'notes');
          
          // Delete from other dirs to prevent duplicates when moving to/from trash
          const allDirs = ['notes', 'tasks', 'reminders', 'trash'];
          for (const other of allDirs) {
            if (other !== subDir) {
               await window.api.deleteFile({ folderPath: vaultPath, subDir: other, fileName: `${item.id}.json` });
            }
          }

          await window.api.writeFile({
            folderPath: vaultPath,
            subDir,
            fileName: `${item.id}.json`,
            content: item
          });
          changed = true;
        }
        if (changed) fetchItems();
      }
    } catch (e) {
      console.error('Error syncing:', e);
    }
  };

  useEffect(() => {
    fetchItems();
    setSelectedItemId(null); 
    if (inputRef.current && currentTab !== 'trash') {
      inputRef.current.focus();
    }
    
    // Auto-sync
    syncWithServer();
    const syncInterval = setInterval(syncWithServer, 10000);
    return () => clearInterval(syncInterval);
  }, [vaultPath, currentTab]);

  // Request Notification permission
  useEffect(() => {
    if (Notification.permission !== 'granted' && Notification.permission !== 'denied') {
      Notification.requestPermission();
    }
  }, []);

  // Background Reminder Engine
  useEffect(() => {
    if (!vaultPath) return;

    const checkReminders = async () => {
      try {
        const response = await window.api.readDir({ folderPath: vaultPath, subDir: 'reminders' });
        if (!response.success || !response.data) return;

        const now = new Date();
        const remindersData = response.data;
        let needsLocalRefresh = false;

        for (let i = 0; i < remindersData.length; i++) {
          const item = remindersData[i];
          if (!item.deleted && item.reminderDate && !item.reminderSent && item.isReminderEnabled !== false) {
            const reminderTime = new Date(item.reminderDate);
            if (now >= reminderTime) {
              // Trigger Notification
              if (Notification.permission === 'granted') {
                new Notification(item.title || 'Reminder', {
                  body: "It's time for your reminder!",
                  requireInteraction: true,
                  icon: 'assets/icon.png'
                });
              }

              const updatedItem = {
                ...item,
                reminderSent: true,
                updated_at: now.toISOString(),
                version: item.version + 1
              };

              // Persist
              await window.api.writeFile({
                folderPath: vaultPath,
                subDir: 'reminders',
                fileName: `${item.id}.json`,
                content: updatedItem
              });

              if (currentTab === 'reminders') {
                needsLocalRefresh = true;
              }
            }
          }
        }
        
        if (needsLocalRefresh) {
          fetchItems();
        }
      } catch (e) {
        console.error("Failed to check reminders", e);
      }
    };

    const interval = setInterval(checkReminders, 10000); 
    return () => clearInterval(interval);
  }, [vaultPath, currentTab]);

  const handleCapture = async (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && inputValue.trim()) {
      if (currentTab === 'trash') return; 
      
      const now = new Date().toISOString();
      const newItem: Note = {
        id: crypto.randomUUID(),
        title: inputValue.trim(),
        content: '',
        type: currentTab === 'tasks' ? 'task' : (currentTab === 'reminders' ? 'reminder' : 'note'),
        created_at: now,
        updated_at: now,
        version: 1,
        deleted: false,
        attachments: []
      };

      setItems(prev => [newItem, ...prev]);
      setInputValue('');
      setSelectedItemId(newItem.id);

      await window.api.writeFile({
        folderPath: vaultPath,
        subDir: currentTab,
        fileName: `${newItem.id}.json`,
        content: newItem
      });
    }
  };

  const handleUpdateItem = async (updatedItem: Note) => {
    setItems(prev => prev.map(n => n.id === updatedItem.id ? updatedItem : n));
    await window.api.writeFile({
      folderPath: vaultPath,
      subDir: currentTab,
      fileName: `${updatedItem.id}.json`,
      content: updatedItem
    });
  };

  const handleDelete = async (e: React.MouseEvent, item: Note) => {
    e.stopPropagation();
    if (selectedItemId === item.id) setSelectedItemId(null);

    if (currentTab === 'trash') {
      setItems(prev => prev.filter(n => n.id !== item.id));
      await window.api.deleteFile({ folderPath: vaultPath, subDir: 'trash', fileName: `${item.id}.json` });
    } else {
      const updatedItem = { ...item, deleted: true, updated_at: new Date().toISOString(), version: item.version + 1 };
      setItems(prev => prev.filter(n => n.id !== item.id));

      await window.api.writeFile({
        folderPath: vaultPath,
        subDir: 'trash',
        fileName: `${updatedItem.id}.json`,
        content: updatedItem
      });
      
      await window.api.deleteFile({
        folderPath: vaultPath,
        subDir: currentTab,
        fileName: `${item.id}.json`
      });
    }
  };

  const handleRestore = async (e: React.MouseEvent, item: Note) => {
    e.stopPropagation();
    if (selectedItemId === item.id) setSelectedItemId(null);

    const originalSubDir = item.type === 'task' ? 'tasks' : (item.type === 'reminder' ? 'reminders' : 'notes');
    const updatedItem = { ...item, deleted: false, updated_at: new Date().toISOString(), version: item.version + 1 };
    
    setItems(prev => prev.filter(n => n.id !== item.id));

    await window.api.writeFile({
      folderPath: vaultPath,
      subDir: originalSubDir,
      fileName: `${updatedItem.id}.json`,
      content: updatedItem
    });
    
    await window.api.deleteFile({ folderPath: vaultPath, subDir: 'trash', fileName: `${item.id}.json` });
  };

  const filteredItems = items.filter(item => {
    if (!inputValue.trim()) return true;
    const term = inputValue.toLowerCase();
    return (item.title?.toLowerCase().includes(term) || item.content?.toLowerCase().includes(term));
  });

  const selectedItem = items.find(i => i.id === selectedItemId) || null;

  return (
    <div className="flex h-screen bg-white dark:bg-zinc-950 text-gray-900 dark:text-zinc-100 overflow-hidden w-full transition-colors relative">
      
      {/* Mobile Sidebar Overlay */}
      {isSidebarOpen && (
        <div 
          className="fixed inset-0 bg-black/20 dark:bg-black/40 z-20 md:hidden"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      {/* 1. Sidebar */}
      <div className={`fixed md:relative z-30 h-full w-64 md:w-56 border-r border-gray-200 dark:border-zinc-800 flex flex-col bg-gray-50 dark:bg-zinc-900 flex-shrink-0 transition-transform duration-300 ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full md:hidden'}`}>
        <div className="p-4 border-b border-gray-200 dark:border-zinc-800 font-bold text-gray-800 dark:text-zinc-200 tracking-tight flex items-center justify-between">
          Personal Brain
          <button onClick={onToggleTheme} className="p-1 text-gray-500 hover:text-gray-900 dark:text-zinc-400 dark:hover:text-zinc-100 transition-colors rounded-md hover:bg-gray-200 dark:hover:bg-zinc-800">
            {isDarkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
        <div className="flex-1 overflow-y-auto py-4">
          <nav className="space-y-1 px-2">
            <button onClick={() => setCurrentTab('notes')} className={`w-full flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors ${currentTab === 'notes' ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400' : 'text-gray-600 dark:text-zinc-400 hover:bg-gray-200 dark:hover:bg-zinc-800 hover:text-gray-900 dark:hover:text-zinc-100'}`}>
              <FileText className="mr-3 h-4 w-4" /> Notes
            </button>
            <button onClick={() => setCurrentTab('tasks')} className={`w-full flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors ${currentTab === 'tasks' ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400' : 'text-gray-600 dark:text-zinc-400 hover:bg-gray-200 dark:hover:bg-zinc-800 hover:text-gray-900 dark:hover:text-zinc-100'}`}>
              <CheckCircle2 className="mr-3 h-4 w-4" /> Tasks
            </button>
            <button onClick={() => setCurrentTab('reminders')} className={`w-full flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors ${currentTab === 'reminders' ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400' : 'text-gray-600 dark:text-zinc-400 hover:bg-gray-200 dark:hover:bg-zinc-800 hover:text-gray-900 dark:hover:text-zinc-100'}`}>
              <Bell className="mr-3 h-4 w-4" /> Reminders
            </button>
            <button onClick={() => setCurrentTab('trash')} className={`w-full flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors ${currentTab === 'trash' ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400' : 'text-gray-600 dark:text-zinc-400 hover:bg-gray-200 dark:hover:bg-zinc-800 hover:text-gray-900 dark:hover:text-zinc-100'}`}>
              <Trash2 className="mr-3 h-4 w-4" /> Trash
            </button>
          </nav>
        </div>
        <div className="p-4 border-t border-gray-200 dark:border-zinc-800">
          <button onClick={onSwitchVault} className="flex items-center text-xs text-gray-500 dark:text-zinc-400 hover:text-gray-900 dark:hover:text-zinc-100 w-full transition-colors">
            <FolderSync className="mr-2 h-3 w-3" /> Switch Vault
          </button>
        </div>
      </div>

      {/* 2. Middle List Pane */}
      <div className={`w-full md:w-80 border-r border-gray-200 dark:border-zinc-800 flex-col bg-gray-50 dark:bg-zinc-900/50 flex-shrink-0 transition-colors ${selectedItemId ? 'hidden md:flex' : 'flex'}`}>
        <div className="p-4 border-b border-gray-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 sticky top-0 transition-colors z-10 flex gap-2">
          <button 
            className="p-2 text-gray-500 hover:bg-gray-100 dark:hover:bg-zinc-800 rounded-md transition-colors"
            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
          >
            <Menu className="w-5 h-5" />
          </button>
          <div className="relative flex items-center w-full">
            <Search className="absolute left-3 h-4 w-4 text-gray-400 dark:text-zinc-500" />
            <input
              ref={inputRef}
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={handleCapture}
              disabled={currentTab === 'trash'}
              placeholder={currentTab === 'trash' ? "Search trash..." : `Capture or search...`}
              className="w-full h-10 pl-9 pr-4 bg-gray-100 dark:bg-zinc-900 border-none rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500/30 dark:focus:ring-blue-500/50 text-sm placeholder:text-gray-400 dark:placeholder:text-zinc-500 disabled:opacity-50 text-gray-900 dark:text-zinc-100 transition-colors"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {isLoading ? (
            <div className="text-center text-gray-400 dark:text-zinc-500 text-sm py-10">Loading...</div>
          ) : filteredItems.length === 0 ? (
            <div className="text-center text-gray-400 dark:text-zinc-500 text-sm py-10">
              {inputValue ? 'No matches' : 'Empty'}
            </div>
          ) : (
            filteredItems.map((item) => (
              <div 
                key={item.id} 
                onClick={() => setSelectedItemId(item.id)}
                className={`group relative p-3 rounded-lg border cursor-pointer transition-all ${
                  selectedItemId === item.id 
                    ? 'bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800/50 shadow-sm' 
                    : 'bg-white dark:bg-zinc-900/80 border-transparent hover:border-gray-200 dark:hover:border-zinc-700 hover:shadow-sm'
                }`}
              >
                <div className="flex items-start justify-between pr-8">
                  <h4 className={`font-medium text-sm line-clamp-1 ${currentTab === 'trash' ? 'line-through text-gray-400 dark:text-zinc-500' : 'text-gray-900 dark:text-zinc-200'}`}>
                    {item.title || 'Untitled'}
                  </h4>
                </div>
                <div className="text-xs text-gray-400 dark:text-zinc-500 mt-2 flex flex-col gap-1">
                  <div className="flex items-center">
                    {new Date(item.updated_at).toLocaleDateString()}
                    {item.attachments && item.attachments.length > 0 && <span className="ml-2">• {item.attachments.length} attach</span>}
                  </div>
                  
                  {item.type === 'reminder' && item.reminderDate && (
                    <div className="flex items-center gap-3 mt-1 flex-wrap">
                      <span className={`flex items-center ${item.isReminderEnabled === false ? 'text-gray-400 dark:text-zinc-500 line-through' : (item.reminderSent ? 'text-gray-400 dark:text-zinc-500' : 'text-orange-500 dark:text-orange-400 font-medium')}`}>
                        <Bell className="w-3 h-3 mr-1" />
                        {new Date(item.reminderDate).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                  )}
                </div>
                
                <div className="absolute top-2 right-2 flex space-x-1 opacity-0 group-hover:opacity-100 transition-opacity bg-white/80 dark:bg-zinc-800/80 rounded backdrop-blur-sm">
                  {currentTab === 'trash' && (
                    <button onClick={(e) => handleRestore(e, item)} className="p-1.5 text-gray-400 dark:text-zinc-400 hover:text-blue-600 dark:hover:text-blue-400 rounded">
                      <RotateCcw className="h-3.5 w-3.5" />
                    </button>
                  )}
                  <button onClick={(e) => handleDelete(e, item)} className="p-1.5 text-gray-400 dark:text-zinc-400 hover:text-red-500 dark:hover:text-red-400 rounded">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* 3. Right Editor Pane */}
      <div className={`flex-col flex-1 bg-white dark:bg-zinc-950 overflow-hidden ${!selectedItemId ? 'hidden md:flex' : 'flex'}`}>
        {selectedItemId && (
          <div className="md:hidden border-b border-gray-200 dark:border-zinc-800 p-2 bg-gray-50 dark:bg-zinc-900">
            <button 
              onClick={() => setSelectedItemId(null)}
              className="flex items-center text-sm text-gray-600 dark:text-zinc-400 hover:text-gray-900 dark:hover:text-zinc-100"
            >
              <ArrowLeft className="w-4 h-4 mr-1" /> Back
            </button>
          </div>
        )}
        <Editor item={selectedItem} onUpdate={handleUpdateItem} vaultPath={vaultPath} />
      </div>
    </div>
  );
}
