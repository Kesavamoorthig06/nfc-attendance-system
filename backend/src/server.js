import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import sqlite3 from 'sqlite3';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DB_PATH = path.join(__dirname, '..', 'data', 'nfc_logs.sqlite');
const PORT = process.env.PORT || 4000;

const app = express();
app.use(cors());
app.use(express.json());

let db;

async function initDb() {
  return new Promise((resolve, reject) => {
    db = new sqlite3.Database(DB_PATH, (err) => {
      if (err) reject(err);
      else {
        db.run(`
          CREATE TABLE IF NOT EXISTS logs (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            tag_id TEXT NOT NULL,
            tech TEXT,
            device_name TEXT,
            raw_payload TEXT,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
          );
        `, (createErr) => {
          if (createErr) reject(createErr);
          else {
            // Create users table for NFC tag name mapping
            db.run(`
              CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                tag_id TEXT UNIQUE NOT NULL,
                name TEXT NOT NULL,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP
              );
            `, (userErr) => {
              if (userErr) reject(userErr);
              else resolve();
            });
          }
        });
      }
    });
  });
}

app.get('/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.get('/api/logs', (req, res) => {
  const limit = Math.min(parseInt(req.query.limit, 10) || 50, 200);
  db.all(
    `SELECT l.id, l.tag_id, l.tech, l.device_name, l.raw_payload, l.created_at, u.name as user_name 
     FROM logs l 
     LEFT JOIN users u ON l.tag_id = u.tag_id 
     ORDER BY l.created_at DESC LIMIT ?`,
    [limit],
    (err, rows) => {
      if (err) {
        console.error('Failed to fetch logs', err);
        return res.status(500).json({ error: 'Failed to fetch logs' });
      }
      res.json(rows);
    }
  );
});

app.post('/api/logs', (req, res) => {
  const { tagId, tech, deviceName, rawPayload } = req.body || {};

  if (!tagId) {
    return res.status(400).json({ error: 'tagId is required' });
  }

  db.run(
    'INSERT INTO logs (tag_id, tech, device_name, raw_payload) VALUES (?, ?, ?, ?)',
    [tagId, tech || null, deviceName || null, rawPayload ? JSON.stringify(rawPayload) : null],
    (err) => {
      if (err) {
        console.error('Failed to store log', err);
        return res.status(500).json({ error: 'Failed to store log' });
      }
      res.status(201).json({ success: true });
    }
  );
});

app.delete('/api/logs', (_req, res) => {
  db.run('DELETE FROM logs', (err) => {
    if (err) {
      console.error('Failed to clear logs', err);
      return res.status(500).json({ error: 'Failed to clear logs' });
    }
    res.json({ success: true });
  });
});

// Get all users (NFC tag name mappings)
app.get('/api/users', (req, res) => {
  db.all(
    'SELECT id, tag_id, name, created_at FROM users ORDER BY name ASC',
    [],
    (err, rows) => {
      if (err) {
        console.error('Failed to fetch users', err);
        return res.status(500).json({ error: 'Failed to fetch users' });
      }
      res.json(rows);
    }
  );
});

// Add or update user name for NFC tag
app.post('/api/users', (req, res) => {
  const { tagId, name } = req.body || {};

  if (!tagId || !name) {
    return res.status(400).json({ error: 'tagId and name are required' });
  }

  // Use INSERT OR REPLACE to handle both new and existing tags
  db.run(
    'INSERT OR REPLACE INTO users (tag_id, name) VALUES (?, ?)',
    [tagId, name.trim()],
    (err) => {
      if (err) {
        console.error('Failed to store user', err);
        return res.status(500).json({ error: 'Failed to store user' });
      }
      res.status(201).json({ success: true, tagId, name: name.trim() });
    }
  );
});

// Get user by tag ID
app.get('/api/users/:tagId', (req, res) => {
  const { tagId } = req.params;
  
  db.get(
    'SELECT id, tag_id, name, created_at FROM users WHERE tag_id = ?',
    [tagId],
    (err, row) => {
      if (err) {
        console.error('Failed to fetch user', err);
        return res.status(500).json({ error: 'Failed to fetch user' });
      }
      if (!row) {
        return res.status(404).json({ error: 'User not found' });
      }
      res.json(row);
    }
  );
});

initDb()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`✅ NFC log backend running on port ${PORT}`);
    });
  })
  .catch((error) => {
    console.error('Database initialization failed', error);
    process.exit(1);
  });
