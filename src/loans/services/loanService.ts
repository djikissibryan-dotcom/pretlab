import { randomUUID } from 'node:crypto';
import { HttpError } from '../../shared/http.ts';
import type { Transaction } from '../../shared/db.ts';
import type { LoanRepository } from '../repositories/loanRepository.ts';
import { MAX_ACTIVE_LOANS } from '../entities/loan.ts';
import type { Loan } from '../entities/loan.ts';
import type { EquipmentApi } from '../../equipments/api.ts';
import type { BorrowersApi } from '../../borrowers/api.ts';

export interface LoanService {
  list(borrowerId?: string): Loan[];
  create(equipmentId: string, borrowerId: string): { id: string; equipmentId: string; borrowerId: string; status: 'active' };
  giveBack(id: string): { id: string; status: 'returned' };
  activeEquipmentIds(): Set<string>;
}

export function createLoanService(
  repository: LoanRepository,
  equipment: EquipmentApi,
  borrowers: BorrowersApi,
  transaction: Transaction,
): LoanService {
  return {
    list: borrowerId => (borrowerId ? repository.findByBorrower(borrowerId) : repository.findAll()),

    create(equipmentId, borrowerId) {
      return transaction(() => {
        if (!equipment.findById(equipmentId)) throw new HttpError(404, 'EQUIPMENT_NOT_FOUND');
        const borrower = borrowers.findById(borrowerId);
        if (!borrower) throw new HttpError(404, 'BORROWER_NOT_FOUND');
        if (borrower.suspended) throw new HttpError(409, 'BORROWER_SUSPENDED');
        if (repository.hasActiveLoanForEquipment(equipmentId)) throw new HttpError(409, 'EQUIPMENT_UNAVAILABLE');
        if (repository.countActiveByBorrower(borrowerId) >= MAX_ACTIVE_LOANS) throw new HttpError(409, 'LOAN_LIMIT');
        const id = randomUUID();
        repository.insertActive(id, equipmentId, borrowerId);
        return { id, equipmentId, borrowerId, status: 'active' as const };
      });
    },

    giveBack(id) {
      const loan = repository.findById(id);
      if (!loan) throw new HttpError(404, 'LOAN_NOT_FOUND');
      if (loan.status !== 'active') throw new HttpError(409, 'LOAN_ALREADY_RETURNED');
      repository.markReturned(id);
      return { id, status: 'returned' as const };
    },

    activeEquipmentIds: () => new Set(repository.activeEquipmentIds()),
  };
}
