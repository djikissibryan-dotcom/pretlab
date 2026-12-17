import type { Borrower } from './entities/borrower.ts';
import type { BorrowerService } from './services/borrowerService.ts';

/** Point d'entrée public du module borrowers. */
export interface BorrowersApi {
  findById(id: string): Borrower | undefined;
}

export function createBorrowersApi(service: BorrowerService): BorrowersApi {
  return { findById: id => service.findById(id) };
}
