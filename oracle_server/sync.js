const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = 48201;

// Middlewares
app.use(cors());
app.use(express.json({ limit: '50mb' }));

// Setup vault directory
const VAULT_DIR = '/home/ubuntu/todo/files';
const DIRS = ['notes', 'tasks', 'reminders', 'trash'];

function ensureDirs() {
  if (!fs.existsSync(VAULT_DIR)) fs.mkdirSync(VAULT_DIR, { recursive: true });
  for (const dir of DIRS) {
    const p = path.join(VAULT_DIR, dir);
    if (!fs.existsSync(p)) fs.mkdirSync(p, { recursive: true });
  }
}
ensureDirs();

// Read all items from the server
function readAllItems() {
  const allItems = [];
  for (const dir of DIRS) {
    const dirPath = path.join(VAULT_DIR, dir);
    const files = fs.readdirSync(dirPath);
    for (const file of files) {
      if (file.endsWith('.json')) {
        try {
          const content = fs.readFileSync(path.join(dirPath, file), 'utf-8');
          allItems.push(JSON.parse(content));
        } catch (e) {
          console.error(`Error reading ${file}`, e);
        }
      }
    }
  }
  return allItems;
}

// Fetch all items endpoint
app.get('/api/sync', (req, res) => {
  const items = readAllItems();
  res.json({ items });
});

// Sync items endpoint (Last-Write-Wins)
app.post('/api/sync', (req, res) => {
  const clientItems = req.body.items || [];
  let updatedCount = 0;

  for (const item of clientItems) {
    const subDir = item.type === 'note' ? 'notes' 
                 : item.type === 'task' ? 'tasks'
                 : item.type === 'reminder' ? 'reminders'
                 : 'trash';
    
    const actualDir = item.deleted ? 'trash' : subDir;
    const filePath = path.join(VAULT_DIR, actualDir, `${item.id}.json`);
    
    let shouldWrite = true;
    let existingItem = null;

    // Search ALL directories for the existing item to compare timestamps
    for (const dir of DIRS) {
      const p = path.join(VAULT_DIR, dir, `${item.id}.json`);
      if (fs.existsSync(p)) {
        try {
          existingItem = JSON.parse(fs.readFileSync(p, 'utf-8'));
          break; // Found it
        } catch (e) {
          // ignore parse error
        }
      }
    }

    if (existingItem) {
      const clientTime = new Date(item.updated_at).getTime();
      const serverTime = new Date(existingItem.updated_at).getTime();
      if (serverTime >= clientTime) {
        shouldWrite = false;
      }
    }

    if (shouldWrite) {
      // Delete from other dirs to prevent duplicates when moving to/from trash
      for (const other of DIRS) {
        if (other !== actualDir) {
          const oldPath = path.join(VAULT_DIR, other, `${item.id}.json`);
          if (fs.existsSync(oldPath)) {
            fs.unlinkSync(oldPath);
          }
        }
      }

      fs.writeFileSync(filePath, JSON.stringify(item, null, 2));
      updatedCount++;
    }
  }

  // After processing, send the newly merged server state back to client
  const allItems = readAllItems();
  res.json({ success: true, updatedCount, items: allItems });
});

app.listen(PORT, () => {
  console.log(`Oracle Sync Server running on port ${PORT}`);
  console.log(`Vault directory: ${VAULT_DIR}`);
});
