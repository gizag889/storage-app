import { drizzle } from 'drizzle-orm/expo-sqlite';
import * as SQLite from 'expo-sqlite';

// Open synchronous SQLite database
export const expoDb = SQLite.openDatabaseSync('my-storage.db', { enableChangeListener: true });

// Pass it to drizzle
export const db = drizzle(expoDb);

export function enableForeignKeys() {
  expoDb.execSync('PRAGMA foreign_keys = ON;');
}
