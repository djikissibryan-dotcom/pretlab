import type { Controller } from '../../shared/http.ts';
import { send } from '../../shared/http.ts';
import type { EquipmentService } from '../services/equipmentService.ts';

export function createEquipmentController(service: EquipmentService): Controller {
  return {
    async handle(req, res, url) {
      if (req.method === 'GET' && url.pathname === '/equipment') {
        send(res, 200, service.list());
        return true;
      }
      return false;
    },
  };
}
