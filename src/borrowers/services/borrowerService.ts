import type { BorrowerRepository } from '../repositories/borrowerRepository.ts';
import type { Borrower } from '../entities/borrower.ts';

export interface BorrowerService {
  list(): Borrower[];
  findById(id: string): Borrower | undefined;
}

export function createBorrowerService(repository: BorrowerRepository): BorrowerService {
  return {
    list: () => repository.findAll(),
    findById: id => repository.findById(id),
  };
}
