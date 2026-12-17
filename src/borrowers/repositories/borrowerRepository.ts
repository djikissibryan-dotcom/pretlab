import type { DatabaseSync } from 'node:sqlite';
import type { Borrower } from '../entities/borrower.ts';

export interface BorrowerRepository {
  findAll(): Borrower[];
  findById(id: string): Borrower | undefined;
}

export function createBorrowerRepository(db: DatabaseSync): BorrowerRepository {
  return {
    findAll: () => db.prepare('SELECT * FROM borrowers ORDER BY id').all() as unknown as Borrower[],
    findById: id => db.prepare('SELECT * FROM borrowers WHERE id=?').get(id) as unknown as Borrower | undefined,
  };
}
