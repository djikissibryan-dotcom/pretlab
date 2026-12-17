import type { Controller } from '../../shared/http.ts';
import { readJsonBody, send } from '../../shared/http.ts';
import { identifier } from '../../services/validationService.ts';
import type { LoanService } from '../services/loanService.ts';

export function createLoanController(service: LoanService): Controller {
  return {
    async handle(req, res, url) {
      if (req.method === 'GET' && url.pathname === '/loans') {
        const borrower = url.searchParams.get('borrowerId');
        send(res, 200, service.list(borrower ? identifier(borrower) : undefined));
        return true;
      }
      if (req.method === 'POST' && url.pathname === '/loans') {
        const input = await readJsonBody(req);
        const equipmentId = identifier(input.equipmentId);
        const borrowerId = identifier(input.borrowerId);
        send(res, 201, service.create(equipmentId, borrowerId));
        return true;
      }
      const match = url.pathname.match(/^\/loans\/([^/]+)\/return$/);
      if (req.method === 'POST' && match) {
        send(res, 200, service.giveBack(identifier(match[1])));
        return true;
      }
      return false;
    },
  };
}
