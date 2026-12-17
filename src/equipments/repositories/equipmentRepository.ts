import type { DatabaseSync } from 'node:sqlite';
import type { Equipment } from '../entities/equipment.ts';

export interface EquipmentRepository {
  findAll(): Equipment[];
  findById(id: string): Equipment | undefined;
}

export function createEquipmentRepository(db: DatabaseSync): EquipmentRepository {
  return {
    findAll: () => db.prepare('SELECT * FROM equipment ORDER BY id').all() as unknown as Equipment[],
    findById: id => db.prepare('SELECT * FROM equipment WHERE id=?').get(id) as unknown as Equipment | undefined,
  };
}
