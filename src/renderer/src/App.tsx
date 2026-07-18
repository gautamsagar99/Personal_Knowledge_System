import { useState, useEffect } from 'react';
import { VaultSetup } from './components/VaultSetup';
import { MainApp } from './components/MainApp';

function App() {
  const [vaultPath, setVaultPath] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isDarkMode, setIsDarkMode] = useState(false);

  useEffect(() => {
    async function loadConfig() {
      try {
        const config = await window.api.getConfig();
        if (config) {
          if (config.vaultPath) setVaultPath(config.vaultPath);
          if (config.isDarkMode) {
            setIsDarkMode(true);
            document.documentElement.classList.add('dark');
          }
        }
      } catch (e) {
        console.error("Failed to load config", e);
      } finally {
        setIsLoading(false);
      }
    }
    loadConfig();
  }, []);

  const toggleTheme = async () => {
    const newTheme = !isDarkMode;
    setIsDarkMode(newTheme);
    if (newTheme) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    await window.api.setConfig({ isDarkMode: newTheme });
  };

  if (isLoading) {
    return <div className="flex h-screen items-center justify-center bg-white dark:bg-zinc-950 text-gray-900 dark:text-zinc-100">Loading...</div>;
  }

  if (!vaultPath) {
    return <VaultSetup onVaultSelected={setVaultPath} />;
  }

  const handleSwitchVault = async () => {
    await window.api.setConfig({ vaultPath: null });
    setVaultPath(null);
  };

  return <MainApp 
    vaultPath={vaultPath} 
    onSwitchVault={handleSwitchVault} 
    isDarkMode={isDarkMode}
    onToggleTheme={toggleTheme}
  />;
}

export default App;
