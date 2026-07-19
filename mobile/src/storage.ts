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
  const filtered = items.filter((i: Note) => i.id !== id);
  localStorage.setItem(`vault_${subDir}`, JSON.stringify(filtered));
}
