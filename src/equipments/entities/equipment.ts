export interface Equipment {
  id: string;
  name: string;
  maintenance: number;
}

/** Équipement tel qu'exposé par l'API HTTP (avec sa disponibilité). */
export interface EquipmentView extends Equipment {
  available: number;
}
