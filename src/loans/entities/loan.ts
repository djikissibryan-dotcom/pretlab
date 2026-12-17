export type LoanStatus = 'active' | 'returned';

export interface Loan {
  id: string;
  equipment_id: string;
  borrower_id: string;
  status: LoanStatus;
}

/** Règle métier : nombre maximal de prêts actifs par emprunteur. */
export const MAX_ACTIVE_LOANS = 3;
