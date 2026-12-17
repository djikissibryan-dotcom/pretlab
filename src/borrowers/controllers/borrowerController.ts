import type { Controller } from '../../shared/http.ts';
import { send } from '../../shared/http.ts';
import type { BorrowerService } from '../services/borrowerService.ts';

export function createBorrowerController(service: BorrowerService): Controller {
  return {
    async handle(req, res, url) {
      if (req.method === 'GET' && url.pathname === '/borrowers') {
        send(res, 200, service.list());
        return true;
      }
      return false;
    },
  };
}
