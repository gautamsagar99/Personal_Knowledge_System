import React, { useState, useEffect } from 'react';
import { StyleSheet, View, Text, TouchableOpacity, TextInput, ScrollView, Switch } from 'react-native';
import { ChevronLeft, Save, Trash2 } from 'lucide-react';
import { Tab } from '../../App';
import { Note, readDir, writeItem, deleteItem } from '../storage';

interface EditorScreenProps {
  isDarkMode: boolean;
  itemId: string;
  currentTab: Tab;
  onBack: () => void;
}

export default function EditorScreen({ isDarkMode, itemId, currentTab, onBack }: EditorScreenProps) {
  const [note, setNote] = useState<Note | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    loadNote();
  }, [itemId]);

  const loadNote = async () => {
    const data = await readDir(currentTab);
    const found = data.find(n => n.id === itemId);
    if (found) setNote(found);
  };

  const handleSave = async () => {
    if (!note) return;
    setIsSaving(true);
    const updatedNote = { ...note, updated_at: new Date().toISOString(), version: note.version + 1 };
    await writeItem(currentTab, updatedNote);
    setNote(updatedNote);
    setIsSaving(false);
  };

  const handleDelete = async () => {
    if (!note) return;
    if (currentTab === 'trash') {
      await deleteItem('trash', note.id);
    } else {
      const deletedNote = { ...note, deleted: true, updated_at: new Date().toISOString(), version: note.version + 1 };
      await writeItem('trash', deletedNote);
      await deleteItem(currentTab, note.id);
    }
    onBack();
  };

  if (!note) {
    return <View style={styles.container}><Text>Loading...</Text></View>;
  }

  const colors = {
    bg: isDarkMode ? '#18181b' : '#ffffff',
    text: isDarkMode ? '#f4f4f5' : '#18181b',
    subText: isDarkMode ? '#a1a1aa' : '#71717a',
    border: isDarkMode ? '#27272a' : '#e4e4e7',
    primary: '#2563eb',
    danger: '#ef4444',
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.bg }]}>
      {/* Header */}
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <TouchableOpacity onPress={() => { handleSave(); onBack(); }} style={styles.iconButton}>
          <ChevronLeft color={colors.text} size={28} />
        </TouchableOpacity>
        
        <View style={styles.headerRight}>
          <TouchableOpacity onPress={handleSave} style={[styles.iconButton, { marginRight: 8 }]}>
            <Save color={isSaving ? colors.subText : colors.primary} size={24} />
          </TouchableOpacity>
          <TouchableOpacity onPress={handleDelete} style={styles.iconButton}>
            <Trash2 color={colors.danger} size={24} />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView style={styles.scrollArea}>
        {/* Title */}
        <TextInput
          style={[styles.titleInput, { color: colors.text }]}
          value={note.title}
          onChangeText={(text) => setNote({ ...note, title: text })}
          placeholder="Note Title"
          placeholderTextColor={colors.subText}
        />

        {/* Reminders / Tasks logic */}
        {currentTab === 'reminders' && (
          <View style={[styles.metadataContainer, { borderBottomColor: colors.border }]}>
            <Text style={[styles.metaLabel, { color: colors.text }]}>Enable Reminder:</Text>
            <Switch
              value={note.isReminderEnabled || false}
              onValueChange={(val) => setNote({ ...note, isReminderEnabled: val })}
            />
            {note.isReminderEnabled && (
              <TextInput
                style={[styles.dateInput, { color: colors.text, borderColor: colors.border }]}
                value={note.reminderDate || ''}
                onChangeText={(text) => setNote({ ...note, reminderDate: text })}
                placeholder="YYYY-MM-DD HH:MM"
                placeholderTextColor={colors.subText}
              />
            )}
          </View>
        )}

        {/* Editor */}
        <TextInput
          style={[styles.contentInput, { color: colors.text }]}
          value={note.content}
          onChangeText={(text) => setNote({ ...note, content: text })}
          placeholder="Start writing..."
          placeholderTextColor={colors.subText}
          multiline
          textAlignVertical="top"
        />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  headerRight: { flexDirection: 'row' },
  iconButton: { padding: 8 },
  scrollArea: { flex: 1, padding: 16 },
  titleInput: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  metadataContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingBottom: 16,
    marginBottom: 16,
    borderBottomWidth: 1,
  },
  metaLabel: { fontSize: 16, marginRight: 16 },
  dateInput: {
    flex: 1,
    marginLeft: 16,
    borderWidth: 1,
    borderRadius: 8,
    padding: 8,
  },
  contentInput: {
    fontSize: 16,
    minHeight: 300,
    lineHeight: 24,
  },
});
