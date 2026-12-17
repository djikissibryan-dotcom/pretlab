import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

export function openDatabase(filename: string): DatabaseSync {
  if (filename !== ':memory:') mkdirSync(dirname(resolve(filename)), { recursive: true });
  const db = new DatabaseSync(filename);
  db.exec(`PRAGMA foreign_keys=ON;
    CREATE TABLE IF NOT EXISTS equipment(id TEXT PRIMARY KEY, name TEXT NOT NULL, maintenance INTEGER NOT NULL DEFAULT 0 CHECK(maintenance IN (0,1)));
    CREATE TABLE IF NOT EXISTS borrowers(id TEXT PRIMARY KEY, name TEXT NOT NULL, suspended INTEGER NOT NULL DEFAULT 0 CHECK(suspended IN (0,1)));
    CREATE TABLE IF NOT EXISTS loans(id TEXT PRIMARY KEY, equipment_id TEXT NOT NULL REFERENCES equipment(id), borrower_id TEXT NOT NULL REFERENCES borrowers(id), status TEXT NOT NULL CHECK(status IN ('active','returned')));
    CREATE UNIQUE INDEX IF NOT EXISTS one_active_loan ON loans(equipment_id) WHERE status='active';`);
  const insertEquipment = db.prepare('INSERT OR IGNORE INTO equipment(id,name) VALUES (?,?)');
  for (let n = 1; n <= 6; n++) insertEquipment.run(`eq-${n}`, `Matériel ${n}`);
  const insertBorrower = db.prepare('INSERT OR IGNORE INTO borrowers(id,name,suspended) VALUES (?,?,?)');
  insertBorrower.run('alice', 'Alice', 0);
  insertBorrower.run('bob', 'Bob', 0);
  insertBorrower.run('sam', 'Sam', 1);
  return db;
}

/** Exécute `work` dans une transaction immédiate : COMMIT si tout va bien, ROLLBACK sinon. */
export type Transaction = <T>(work: () => T) => T;

export function createTransaction(db: DatabaseSync): Transaction {
  return <T>(work: () => T): T => {
    db.exec('BEGIN IMMEDIATE');
    try {
      const result = work();
      db.exec('COMMIT');
      return result;
    } catch (e) {
      db.exec('ROLLBACK');
      throw e;
    }
  };
}
