import type { EquipmentRepository } from '../repositories/equipmentRepository.ts';
import type { Equipment, EquipmentView } from '../entities/equipment.ts';
import type { LoansApi } from '../../loans/api.ts';

export interface EquipmentService {
  list(): EquipmentView[];
  findById(id: string): Equipment | undefined;
}

/** `loans` est fourni paresseusement : equipment et loans se connaissent mutuellement (cf. schéma). */
export function createEquipmentService(repository: EquipmentRepository, loans: () => LoansApi): EquipmentService {
  return {
    list() {
      const loaned = loans().activeEquipmentIds();
      return repository.findAll().map(e => ({ ...e, available: loaned.has(e.id) ? 0 : 1 }));
    },
    findById: id => repository.findById(id),
  };
}
