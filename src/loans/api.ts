import type { LoanService } from './services/loanService.ts';

/** Point d'entrée public du module loans. */
export interface LoansApi {
  activeEquipmentIds(): Set<string>;
}

export function createLoansApi(service: LoanService): LoansApi {
  return { activeEquipmentIds: () => service.activeEquipmentIds() };
}
