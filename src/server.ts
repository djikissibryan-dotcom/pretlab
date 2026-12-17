import { createServer } from 'node:http';
import { failure, send } from './shared/http.ts';
import type { Controller } from './shared/http.ts';
import { createTransaction, openDatabase } from './shared/db.ts';

import { createEquipmentRepository } from './equipments/repositories/equipmentRepository.ts';
import { createEquipmentService } from './equipments/services/equipmentService.ts';
import { createEquipmentApi } from './equipments/api.ts';
import { createEquipmentController } from './equipments/controllers/equipmentController.ts';

import { createBorrowerRepository } from './borrowers/repositories/borrowerRepository.ts';
import { createBorrowerService } from './borrowers/services/borrowerService.ts';
import { createBorrowersApi } from './borrowers/api.ts';
import { createBorrowerController } from './borrowers/controllers/borrowerController.ts';

import { createLoanRepository } from './loans/repositories/loanRepository.ts';
import { createLoanService } from './loans/services/loanService.ts';
import { createLoansApi } from './loans/api.ts';
import type { LoansApi } from './loans/api.ts';
import { createLoanController } from './loans/controllers/loanController.ts';

// --- Composition : on assemble les modules, qui ne communiquent que par leur api.ts ---
const db = openDatabase(process.env.DB_PATH ?? 'data/prets.sqlite');
const transaction = createTransaction(db);

let loansApi: LoansApi; // equipment <-> loans : liaison tardive (dépendance mutuelle du schéma)

const equipmentService = createEquipmentService(createEquipmentRepository(db), () => loansApi);
const equipmentApi = createEquipmentApi(equipmentService);

const borrowerService = createBorrowerService(createBorrowerRepository(db));
const borrowersApi = createBorrowersApi(borrowerService);

const loanService = createLoanService(createLoanRepository(db), equipmentApi, borrowersApi, transaction);
loansApi = createLoansApi(loanService);

const controllers: Controller[] = [
  createEquipmentController(equipmentService),
  createBorrowerController(borrowerService),
  createLoanController(loanService),
];

const server = createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', 'http://localhost');
  try {
    for (const controller of controllers) {
      if (await controller.handle(req, res, url)) return;
    }
    send(res, 404, { error: 'NOT_FOUND' });
  } catch (e) {
    failure(res, e);
  }
});

server.listen(Number(process.env.PORT ?? 3000), '127.0.0.1', () => console.log('PrêtLab prêt'));
for (const signal of ['SIGTERM', 'SIGINT'] as const) {
  process.on(signal, () => server.close(() => { db.close(); process.exit(0); }));
}
