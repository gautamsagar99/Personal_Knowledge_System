import { useState, useEffect, useRef } from 'react';
import { Search, FolderSync, Trash2, FileText, CheckCircle2, RotateCcw, Moon, Sun } from 'lucide-react';
import { Editor, Note } from './Editor';

interface MainAppProps {
  vaultPath: string;
  onSwitchVault: () => void;
  isDarkMode: boolean;
  onToggleTheme: () => void;
}

type Tab = 'notes' | 'tasks' | 'trash';

export function MainApp({ vaultPath, onSwitchVault, isDarkMode, onToggleTheme }: MainAppProps) {
  const [items, setItems] = useState<Note[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [currentTab, setCurrentTab] = useState<Tab>('notes');
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  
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
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchItems();
    setSelectedItemId(null); 
    if (inputRef.current && currentTab !== 'trash') {
      inputRef.current.focus();
    }
  }, [vaultPath, currentTab]);

  const handleCapture = async (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && inputValue.trim()) {
      if (currentTab === 'trash') return; 
      
      const now = new Date().toISOString();
      const newItem: Note = {
        id: crypto.randomUUID(),
        title: inputValue.trim(),
        content: '',
        type: currentTab === 'tasks' ? 'task' : 'note',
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

    const originalSubDir = item.type === 'task' ? 'tasks' : 'notes';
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
    <div className="flex h-screen bg-white dark:bg-zinc-950 text-gray-900 dark:text-zinc-100 overflow-hidden w-full transition-colors">
      {/* 1. Sidebar */}
      <div className="w-56 border-r border-gray-200 dark:border-zinc-800 flex flex-col bg-gray-50 dark:bg-zinc-900 flex-shrink-0 transition-colors">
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
      <div className="w-80 border-r border-gray-200 dark:border-zinc-800 flex flex-col bg-gray-50 dark:bg-zinc-900/50 flex-shrink-0 transition-colors">
        <div className="p-4 border-b border-gray-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 sticky top-0 transition-colors z-10">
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
                <div className="text-xs text-gray-400 dark:text-zinc-500 mt-1 flex items-center">
                  {new Date(item.updated_at).toLocaleDateString()}
                  {item.attachments && item.attachments.length > 0 && <span className="ml-2">• {item.attachments.length} attach</span>}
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
      <Editor item={selectedItem} onUpdate={handleUpdateItem} vaultPath={vaultPath} />
    </div>
  );
}
