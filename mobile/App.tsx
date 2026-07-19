import React, { useState, useEffect } from 'react';
import { StyleSheet, View, SafeAreaView, useColorScheme, Platform, StatusBar as RNStatusBar } from 'react-native';
import { initVault, Note, syncWithServer } from './src/storage';
import ListScreen from './src/components/ListScreen';
import EditorScreen from './src/components/EditorScreen';

export type Tab = 'notes' | 'tasks' | 'reminders' | 'trash';

export default function App() {
  const systemColorScheme = useColorScheme();
  const isDarkMode = systemColorScheme === 'dark';

  const [isReady, setIsReady] = useState(false);
  const [currentTab, setCurrentTab] = useState<Tab>('notes');
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<number>(0);

  useEffect(() => {
    initVault().then(() => setIsReady(true));

    // Auto-sync with server every 10 seconds
    syncWithServer().then(() => setLastUpdated(Date.now()));
    const syncInterval = setInterval(() => {
      syncWithServer().then(() => setLastUpdated(Date.now()));
    }, 10000);
    
    return () => clearInterval(syncInterval);
  }, []);

  if (!isReady) {
    return <View style={[styles.container, isDarkMode ? styles.darkContainer : styles.lightContainer]} />;
  }

  return (
    <SafeAreaView style={[styles.safeArea, isDarkMode ? styles.darkContainer : styles.lightContainer]}>
      <View style={styles.container}>
        {selectedItemId ? (
          <EditorScreen
            isDarkMode={isDarkMode}
            itemId={selectedItemId}
            currentTab={currentTab}
            onBack={() => setSelectedItemId(null)}
          />
        ) : (
          <ListScreen
            isDarkMode={isDarkMode}
            currentTab={currentTab}
            setCurrentTab={setCurrentTab}
            onSelectItem={(id) => setSelectedItemId(id)}
            lastUpdated={lastUpdated}
          />
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    paddingTop: Platform.OS === 'android' ? RNStatusBar.currentHeight : 0,
  },
  container: {
    flex: 1,
  },
  lightContainer: {
    backgroundColor: '#ffffff',
  },
  darkContainer: {
    backgroundColor: '#18181b', // zinc-900
  },
});
