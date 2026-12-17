import type { DatabaseSync } from 'node:sqlite';
import type { Loan } from '../entities/loan.ts';

export interface LoanRepository {
  findAll(): Loan[];
  findByBorrower(borrowerId: string): Loan[];
  findById(id: string): Loan | undefined;
  hasActiveLoanForEquipment(equipmentId: string): boolean;
  activeEquipmentIds(): string[];
  countActiveByBorrower(borrowerId: string): number;
  insertActive(id: string, equipmentId: string, borrowerId: string): void;
  markReturned(id: string): void;
}

export function createLoanRepository(db: DatabaseSync): LoanRepository {
  return {
    findAll: () => db.prepare('SELECT * FROM loans ORDER BY rowid').all() as unknown as Loan[],
    findByBorrower: borrowerId => db.prepare('SELECT * FROM loans WHERE borrower_id=? ORDER BY rowid').all(borrowerId) as unknown as Loan[],
    findById: id => db.prepare('SELECT * FROM loans WHERE id=?').get(id) as unknown as Loan | undefined,
    hasActiveLoanForEquipment: equipmentId =>
      db.prepare("SELECT id FROM loans WHERE equipment_id=? AND status='active'").get(equipmentId) !== undefined,
    activeEquipmentIds: () =>
      (db.prepare("SELECT equipment_id FROM loans WHERE status='active'").all() as unknown as { equipment_id: string }[]).map(r => r.equipment_id),
    countActiveByBorrower: borrowerId =>
      Number((db.prepare("SELECT count(*) AS n FROM loans WHERE borrower_id=? AND status='active'").get(borrowerId) as { n: number }).n),
    insertActive: (id, equipmentId, borrowerId) => {
      db.prepare("INSERT INTO loans VALUES (?,?,?,'active')").run(id, equipmentId, borrowerId);
    },
    markReturned: id => {
      db.prepare("UPDATE loans SET status='returned' WHERE id=?").run(id);
    },
  };
}
