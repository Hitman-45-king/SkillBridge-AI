import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import initSqlJs from 'sql.js';
import { randomUUID } from 'node:crypto';

const defaultDatabaseDirectory = fileURLToPath(new URL('../database/', import.meta.url));
const databaseFile = path.resolve(process.env.DATABASE_FILE || path.join(defaultDatabaseDirectory, 'skillbridge.sqlite'));
const databaseDirectory = path.dirname(databaseFile);
let sqlite;
let state = {};

const persist = () => {
  const statement = sqlite.prepare('INSERT OR REPLACE INTO app_state (id, payload) VALUES (1, ?)');
  statement.run([JSON.stringify(state)]);
  statement.free();
  const bytes = sqlite.export();
  fs.writeFileSync(databaseFile, Buffer.from(bytes));
};

export const initializeDatabase = async () => {
  fs.mkdirSync(databaseDirectory, { recursive: true });
  const SQL = await initSqlJs();
  sqlite = fs.existsSync(databaseFile)
    ? new SQL.Database(new Uint8Array(fs.readFileSync(databaseFile)))
    : new SQL.Database();
  sqlite.run('CREATE TABLE IF NOT EXISTS app_state (id INTEGER PRIMARY KEY, payload TEXT NOT NULL)');
  const result = sqlite.exec('SELECT payload FROM app_state WHERE id = 1');
  if (result.length && result[0].values.length) {
    try { state = JSON.parse(result[0].values[0][0]) || {}; } catch { state = {}; }
  } else {
    state = {};
    persist();
  }
  console.log(`SQLite database ready: ${databaseFile}`);
};

const parts = (value) => String(value || '').split('/').filter(Boolean);
const getAt = (root, keys) => keys.reduce((value, key) => value == null ? undefined : value[key], root);
const setAt = (root, keys, value) => {
  if (!keys.length) { Object.keys(root).forEach((key) => delete root[key]); Object.assign(root, value || {}); return; }
  let cursor = root;
  keys.slice(0, -1).forEach((key) => { if (!cursor[key] || typeof cursor[key] !== 'object') cursor[key] = {}; cursor = cursor[key]; });
  cursor[keys.at(-1)] = value;
};
const removeAt = (root, keys) => {
  if (!keys.length) return;
  const parent = getAt(root, keys.slice(0, -1));
  if (parent && typeof parent === 'object') delete parent[keys.at(-1)];
};

class Snapshot {
  constructor(value) { this.value = value === undefined ? null : structuredClone(value); }
  exists() { return this.value !== null; }
  val() { return this.value === null ? null : structuredClone(this.value); }
}

class Reference {
  constructor(pathname) { this.pathname = pathname; this.keys = parts(pathname); this.key = this.keys.at(-1) || null; }
  async once(event) {
    if (event !== 'value') throw new Error(`Unsupported SQLite event: ${event}`);
    return new Snapshot(getAt(state, this.keys));
  }
  async set(value) { setAt(state, this.keys, structuredClone(value)); persist(); }
  async update(value) {
    const current = getAt(state, this.keys);
    const merged = { ...(current && typeof current === 'object' ? current : {}), ...structuredClone(value) };
    setAt(state, this.keys, merged); persist();
  }
  async remove() { removeAt(state, this.keys); persist(); }
  push() { return new Reference([...this.keys, `-${Date.now()}-${randomUUID().slice(0, 8)}`].join('/')); }
}

export const db = {
  ref(pathname = '') {
    if (!sqlite) throw new Error('Database is not initialized. Call initializeDatabase() first.');
    return new Reference(pathname);
  },
};
