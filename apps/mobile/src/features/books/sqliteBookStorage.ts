import { openDatabaseAsync, SQLiteDatabase } from 'expo-sqlite';

import { OfflineStorage } from './offlineBookRepository';

type PersistedState = {
  value: string;
};

const STATE_KEY = 'bookhunter.offlineBooks.v1';

export async function createSQLiteBookStorage(databaseName = 'bookhunter.db'): Promise<OfflineStorage> {
  const db = await openDatabaseAsync(databaseName);
  await migrate(db);
  return {
    async load() {
      const row = await db.getFirstAsync<PersistedState>(
        'SELECT value FROM app_state WHERE key = ?',
        STATE_KEY,
      );
      return row ? JSON.parse(row.value) : null;
    },
    async save(state) {
      await db.runAsync(
        'INSERT OR REPLACE INTO app_state (key, value, updated_at) VALUES (?, ?, ?)',
        STATE_KEY,
        JSON.stringify(state),
        new Date().toISOString(),
      );
    },
  };
}

async function migrate(db: SQLiteDatabase) {
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS app_state (
      key TEXT PRIMARY KEY NOT NULL,
      value TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
  `);
}
