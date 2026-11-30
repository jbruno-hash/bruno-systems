// db.js — the DATABASE layer.
//
// This file is the only place that talks to SQLite. The server (server.js)
// calls these three functions and never writes SQL itself. Keeping the SQL
// here means you could swap databases later without touching the routes.
//
// We use Node's built-in SQLite module (node:sqlite), so there is nothing
// extra to install. The data lives in a single file: messages.db.

const { DatabaseSync } = require("node:sqlite");
const path = require("node:path");

// Open (or create, if it doesn't exist yet) the database file next to this script.
const DB_FILE = path.join(__dirname, "messages.db");
const db = new DatabaseSync(DB_FILE);

// Create the messages table if it isn't there already.
// Safe to call every time the server starts: "IF NOT EXISTS" means it
// does nothing when the table already exists, so existing messages are kept.
function createTable() {
  try {
    db.exec(`
      CREATE TABLE IF NOT EXISTS messages (
        id         INTEGER PRIMARY KEY AUTOINCREMENT,
        content    TEXT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    console.log(`[db] Ready: ${DB_FILE}`);
  } catch (err) {
    console.error("[db] Could not create the messages table:", err.message);
    throw err; // The app can't work without its table, so stop the server.
  }
}

// Save one message and return the full saved row (with its new id and timestamp).
// The "?" is a placeholder: SQLite inserts the value safely, which prevents
// SQL injection (someone typing SQL into the message box to attack the database).
function saveMessage(content) {
  try {
    const result = db
      .prepare("INSERT INTO messages (content) VALUES (?)")
      .run(content);
    return db
      .prepare("SELECT id, content, created_at FROM messages WHERE id = ?")
      .get(result.lastInsertRowid);
  } catch (err) {
    console.error("[db] Could not save message:", err.message);
    throw err; // Let the server decide what to tell the browser.
  }
}

// Get every message, newest first, as an array of plain objects.
function getAllMessages() {
  try {
    return db
      .prepare("SELECT id, content, created_at FROM messages ORDER BY id DESC")
      .all();
  } catch (err) {
    console.error("[db] Could not read messages:", err.message);
    throw err;
  }
}

module.exports = { createTable, saveMessage, getAllMessages };
