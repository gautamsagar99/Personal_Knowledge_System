export interface Note {
  id: string;
  title: string;
  content: string;
  type: 'note' | 'task' | 'reminder';
  created_at: string;
  updated_at: string;
  version: number;
  deleted: boolean;
  dueDate?: string;
  reminderDate?: string;
  reminderSent?: boolean;
  isReminderEnabled?: boolean;
}

export async function initVault() {
  const dirs = ['notes', 'tasks', 'reminders', 'trash'];
  for (const dir of dirs) {
    if (!localStorage.getItem(`vault_${dir}`)) {
      localStorage.setItem(`vault_${dir}`, JSON.stringify([]));
    }
  }
}

export async function writeItem(subDir: string, item: Note) {
  const items = JSON.parse(localStorage.getItem(`vault_${subDir}`) || '[]');
  const index = items.findIndex((i: Note) => i.id === item.id);
  if (index >= 0) items[index] = item;
  else items.push(item);
  localStorage.setItem(`vault_${subDir}`, JSON.stringify(items));
}

export async function readDir(subDir: string): Promise<Note[]> {
  try {
    return JSON.parse(localStorage.getItem(`vault_${subDir}`) || '[]');
  } catch {
    return [];
  }
}

export async function deleteItem(subDir: string, id: string) {
  const items = JSON.parse(localStorage.getItem(`vault_${subDir}`) || '[]');
  const itemToDel = items.find((i: Note) => i.id === id);
  
  if (itemToDel) {
    const filtered = items.filter((i: Note) => i.id !== id);
    localStorage.setItem(`vault_${subDir}`, JSON.stringify(filtered));
    
    // Move to trash
    itemToDel.deleted = true;
    itemToDel.updated_at = new Date().toISOString();
    itemToDel.version = itemToDel.version + 1;
    
    const trashItems = JSON.parse(localStorage.getItem('vault_trash') || '[]');
    trashItems.push(itemToDel);
    localStorage.setItem('vault_trash', JSON.stringify(trashItems));
  }
}

// Oracle Server Sync
export const SYNC_URL = 'https://sagarserver.duckdns.org/api/sync';

export async function syncWithServer() {
  try {
    // 1. Collect all local items
    const allLocal = [];
    const dirs = ['notes', 'tasks', 'reminders', 'trash'];
    for (const dir of dirs) {
      const items = JSON.parse(localStorage.getItem(`vault_${dir}`) || '[]');
      allLocal.push(...items);
    }

    // 2. Send to server
    const res = await fetch(SYNC_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ items: allLocal }),
    });
    
    if (!res.ok) throw new Error('Sync failed');
    const data = await res.json();
    
    // 3. Overwrite local storage with the newly merged server data
    if (data.items) {
      // Deduplicate items based on ID, keeping the highest version
      const itemMap = new Map();
      for (const item of data.items) {
        if (!itemMap.has(item.id) || itemMap.get(item.id).version < item.version) {
          itemMap.set(item.id, item);
        }
      }
      const uniqueItems = Array.from(itemMap.values());

      const mergedNotes = uniqueItems.filter((i: Note) => i.type === 'note' && !i.deleted);
      const mergedTasks = uniqueItems.filter((i: Note) => i.type === 'task' && !i.deleted);
      const mergedReminders = uniqueItems.filter((i: Note) => i.type === 'reminder' && !i.deleted);
      const mergedTrash = uniqueItems.filter((i: Note) => i.deleted);

      localStorage.setItem('vault_notes', JSON.stringify(mergedNotes));
      localStorage.setItem('vault_tasks', JSON.stringify(mergedTasks));
      localStorage.setItem('vault_reminders', JSON.stringify(mergedReminders));
      localStorage.setItem('vault_trash', JSON.stringify(mergedTrash));
    }
    
    return true;
  } catch (error) {
    console.error('Error syncing:', error);
    return false;
  }
}
