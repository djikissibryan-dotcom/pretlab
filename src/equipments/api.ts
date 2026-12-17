import type { Equipment } from './entities/equipment.ts';
import type { EquipmentService } from './services/equipmentService.ts';

/** Point d'entrée public du module : seul moyen pour les autres modules d'atteindre equipment. */
export interface EquipmentApi {
  findById(id: string): Equipment | undefined;
}

export function createEquipmentApi(service: EquipmentService): EquipmentApi {
  return { findById: id => service.findById(id) };
}
