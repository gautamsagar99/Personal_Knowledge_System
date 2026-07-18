import { useState } from 'react';
import { Folder } from 'lucide-react';

interface VaultSetupProps {
  onVaultSelected: (path: string) => void;
}

export function VaultSetup({ onVaultSelected }: VaultSetupProps) {
  const [error, setError] = useState<string | null>(null);
  const [isInitializing, setIsInitializing] = useState(false);

  const handleSelectVault = async () => {
    try {
      setError(null);
      setIsInitializing(true);
      
      const folderPath = await window.api.selectVaultFolder();
      
      if (!folderPath) {
        setIsInitializing(false);
        return; // User canceled
      }

      const initResult = await window.api.initializeVault(folderPath);
      
      if (initResult.success) {
        await window.api.setConfig({ vaultPath: folderPath });
        onVaultSelected(folderPath);
      } else {
        setError(`Failed to initialize vault: ${initResult.error}`);
      }
    } catch (err: any) {
      setError(`An unexpected error occurred: ${err.message}`);
    } finally {
      setIsInitializing(false);
    }
  };

  return (
    <div className="flex h-screen w-full items-center justify-center bg-white dark:bg-zinc-950 p-4 transition-colors">
      <div className="flex flex-col items-center justify-center space-y-6 max-w-md text-center">
        <div className="bg-blue-100 dark:bg-blue-900/30 p-4 rounded-full">
          <Folder className="w-12 h-12 text-blue-600 dark:text-blue-400" />
        </div>
        
        <div className="space-y-2">
          <h1 className="text-3xl font-bold tracking-tight text-gray-900 dark:text-zinc-100">Welcome to your Personal Brain</h1>
          <p className="text-gray-500 dark:text-zinc-400">
            To get started, select a folder on your computer where your knowledge system will securely store all its data locally.
          </p>
        </div>

        {error && (
          <div className="bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400 p-3 rounded-md text-sm w-full">
            {error}
          </div>
        )}

        <button
          onClick={handleSelectVault}
          disabled={isInitializing}
          className="bg-blue-600 dark:bg-blue-500 text-white hover:bg-blue-700 dark:hover:bg-blue-600 inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium h-10 px-8 py-2 disabled:opacity-50 disabled:pointer-events-none transition-colors"
        >
          {isInitializing ? 'Setting up...' : 'Select Vault Folder'}
        </button>
      </div>
    </div>
  );
}
