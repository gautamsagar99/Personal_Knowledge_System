import React, { useState, useEffect } from 'react';
import { StyleSheet, View, Text, TouchableOpacity, TextInput, FlatList, Modal, Pressable } from 'react-native';
import { Menu, Search, FileText, CheckCircle2, Bell, Trash2, Plus } from 'lucide-react';
import { Tab } from '../../App';
import { Note, readDir, writeItem } from '../storage';

interface ListScreenProps {
  isDarkMode: boolean;
  currentTab: Tab;
  setCurrentTab: (tab: Tab) => void;
  onSelectItem: (id: string) => void;
  lastUpdated?: number;
}

export default function ListScreen({ isDarkMode, currentTab, setCurrentTab, onSelectItem, lastUpdated }: ListScreenProps) {
  const [items, setItems] = useState<Note[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  useEffect(() => {
    loadItems();
  }, [currentTab, lastUpdated]);

  const loadItems = async () => {
    const data = await readDir(currentTab);
    const validData = currentTab === 'trash' ? data.filter(d => d.deleted) : data.filter(d => !d.deleted);
    setItems(validData.sort((a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime()));
  };

  const handleCreateNew = async () => {
    const newNote: Note = {
      id: Date.now().toString(),
      title: 'Untitled',
      content: '',
      type: currentTab === 'tasks' ? 'task' : currentTab === 'reminders' ? 'reminder' : 'note',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      version: 1,
      deleted: false,
    };
    await writeItem(currentTab, newNote);
    onSelectItem(newNote.id);
  };

  const filteredItems = items.filter(item => 
    item.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
    item.content.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const colors = {
    bg: isDarkMode ? '#18181b' : '#ffffff',
    text: isDarkMode ? '#f4f4f5' : '#18181b',
    subText: isDarkMode ? '#a1a1aa' : '#71717a',
    border: isDarkMode ? '#27272a' : '#e4e4e7',
    primary: '#2563eb',
    hoverBg: isDarkMode ? '#27272a' : '#f4f4f5',
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.bg }]}>
      {/* Header */}
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <TouchableOpacity onPress={() => setIsSidebarOpen(true)} style={styles.iconButton}>
          <Menu color={colors.text} size={24} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }]}>
          {currentTab.charAt(0).toUpperCase() + currentTab.slice(1)}
        </Text>
        <TouchableOpacity onPress={handleCreateNew} style={styles.iconButton}>
          <Plus color={colors.primary} size={24} />
        </TouchableOpacity>
      </View>

      {/* Search */}
      <View style={[styles.searchContainer, { borderBottomColor: colors.border }]}>
        <Search color={colors.subText} size={20} style={styles.searchIcon} />
        <TextInput
          style={[styles.searchInput, { color: colors.text, backgroundColor: colors.hoverBg }]}
          placeholder="Search..."
          placeholderTextColor={colors.subText}
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
      </View>

      {/* List */}
      <FlatList
        data={filteredItems}
        keyExtractor={item => item.id}
        renderItem={({ item }) => (
          <TouchableOpacity 
            style={[styles.listItem, { borderBottomColor: colors.border }]}
            onPress={() => onSelectItem(item.id)}
          >
            <Text style={[styles.itemTitle, { color: colors.text }]} numberOfLines={1}>{item.title}</Text>
            <Text style={[styles.itemPreview, { color: colors.subText }]} numberOfLines={1}>{(item.content || '').substring(0, 50)}</Text>
            <Text style={[styles.itemDate, { color: colors.subText }]}>{new Date(item.updated_at).toLocaleDateString()}</Text>
          </TouchableOpacity>
        )}
      />

      {/* Sidebar Modal */}
      <Modal visible={isSidebarOpen} transparent={true} animationType="fade">
        <View style={styles.modalOverlay}>
          <Pressable style={styles.modalBackdrop} onPress={() => setIsSidebarOpen(false)} />
          <View style={[styles.sidebar, { backgroundColor: colors.bg }]}>
            <Text style={[styles.sidebarTitle, { color: colors.text }]}>Personal Todo</Text>
            
            <TouchableOpacity 
              style={[styles.sidebarTab, currentTab === 'notes' && { backgroundColor: colors.hoverBg }]}
              onPress={() => { setCurrentTab('notes'); setIsSidebarOpen(false); }}
            >
              <FileText color={currentTab === 'notes' ? colors.primary : colors.text} size={20} />
              <Text style={[styles.sidebarTabText, { color: currentTab === 'notes' ? colors.primary : colors.text }]}>Notes</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={[styles.sidebarTab, currentTab === 'tasks' && { backgroundColor: colors.hoverBg }]}
              onPress={() => { setCurrentTab('tasks'); setIsSidebarOpen(false); }}
            >
              <CheckCircle2 color={currentTab === 'tasks' ? colors.primary : colors.text} size={20} />
              <Text style={[styles.sidebarTabText, { color: currentTab === 'tasks' ? colors.primary : colors.text }]}>Tasks</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={[styles.sidebarTab, currentTab === 'reminders' && { backgroundColor: colors.hoverBg }]}
              onPress={() => { setCurrentTab('reminders'); setIsSidebarOpen(false); }}
            >
              <Bell color={currentTab === 'reminders' ? colors.primary : colors.text} size={20} />
              <Text style={[styles.sidebarTabText, { color: currentTab === 'reminders' ? colors.primary : colors.text }]}>Reminders</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={[styles.sidebarTab, currentTab === 'trash' && { backgroundColor: colors.hoverBg }]}
              onPress={() => { setCurrentTab('trash'); setIsSidebarOpen(false); }}
            >
              <Trash2 color={currentTab === 'trash' ? colors.primary : colors.text} size={20} />
              <Text style={[styles.sidebarTabText, { color: currentTab === 'trash' ? colors.primary : colors.text }]}>Trash</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  headerTitle: { fontSize: 18, fontWeight: 'bold' },
  iconButton: { padding: 4 },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderBottomWidth: 1,
  },
  searchIcon: { position: 'absolute', left: 24, zIndex: 1 },
  searchInput: {
    flex: 1,
    height: 40,
    borderRadius: 8,
    paddingLeft: 40,
    paddingRight: 16,
    fontSize: 16,
  },
  listItem: {
    padding: 16,
    borderBottomWidth: 1,
  },
  itemTitle: { fontSize: 16, fontWeight: '600', marginBottom: 4 },
  itemPreview: { fontSize: 14, marginBottom: 4 },
  itemDate: { fontSize: 12 },
  modalOverlay: {
    flex: 1,
    flexDirection: 'row',
  },
  modalBackdrop: {
    position: 'absolute',
    top: 0, bottom: 0, left: 0, right: 0,
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  sidebar: {
    width: '70%',
    height: '100%',
    paddingTop: 60,
    paddingHorizontal: 20,
  },
  sidebarTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 30,
  },
  sidebarTab: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    marginBottom: 8,
  },
  sidebarTabText: {
    fontSize: 16,
    fontWeight: '500',
    marginLeft: 16,
  },
});
