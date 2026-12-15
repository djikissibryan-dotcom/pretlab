import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
function openDatabase(filename: string) {
  if (filename !== ':memory:') mkdirSync(dirname(resolve(filename)), { recursive: true });
  const db = new DatabaseSync(filename);
  db.exec(`PRAGMA foreign_keys=ON;
    CREATE TABLE IF NOT EXISTS equipment(id TEXT PRIMARY KEY, name TEXT NOT NULL, maintenance INTEGER NOT NULL DEFAULT 0 CHECK(maintenance IN (0,1)));
    CREATE TABLE IF NOT EXISTS borrowers(id TEXT PRIMARY KEY, name TEXT NOT NULL, suspended INTEGER NOT NULL DEFAULT 0 CHECK(suspended IN (0,1)));
    CREATE TABLE IF NOT EXISTS loans(id TEXT PRIMARY KEY, equipment_id TEXT NOT NULL REFERENCES equipment(id), borrower_id TEXT NOT NULL REFERENCES borrowers(id), status TEXT NOT NULL CHECK(status IN ('active','returned')));
    CREATE UNIQUE INDEX IF NOT EXISTS one_active_loan ON loans(equipment_id) WHERE status='active';`);
  const insertEquipment = db.prepare('INSERT OR IGNORE INTO equipment(id,name) VALUES (?,?)');
  for (let n=1;n<=6;n++) insertEquipment.run(`eq-${n}`, `Matériel ${n}`);
  db.prepare('INSERT OR IGNORE INTO borrowers(id,name,suspended) VALUES (?,?,?)').run('alice','Alice',0);
  db.prepare('INSERT OR IGNORE INTO borrowers(id,name,suspended) VALUES (?,?,?)').run('bob','Bob',0);
  db.prepare('INSERT OR IGNORE INTO borrowers(id,name,suspended) VALUES (?,?,?)').run('sam','Sam',1);
  return db;
}

import { createServer } from 'node:http';
import type { IncomingMessage, ServerResponse } from 'node:http';
class HttpError extends Error {
  status: number;
  constructor(status: number, code: string) { super(code); this.status=status; }
}
function send(res: ServerResponse, status: number, body: unknown) {
  res.writeHead(status, {'content-type':'application/json; charset=utf-8'});
  res.end(JSON.stringify(body));
}
async function body(req: IncomingMessage): Promise<Record<string, unknown>> {
  const chunks: Buffer[]=[]; let size=0;
  for await (const chunk of req) {
    size+=chunk.length; if(size>16384) throw new HttpError(413,'BODY_TOO_LARGE');
    chunks.push(Buffer.from(chunk));
  }
  let value: unknown;
  try { value=JSON.parse(Buffer.concat(chunks).toString('utf8')); }
  catch { throw new HttpError(400,'INVALID_JSON'); }
  if(!value || typeof value!=='object' || Array.isArray(value)) throw new HttpError(400,'INVALID_BODY');
  return value as Record<string, unknown>;
}
function identifier(value: unknown): string {
  if(typeof value!=='string' || !/^[a-zA-Z0-9-]{1,64}$/.test(value)) throw new HttpError(400,'INVALID_ID');
  return value;
}
function failure(res: ServerResponse, e: unknown) {
  send(res,e instanceof HttpError?e.status:500,{error:e instanceof HttpError?e.message:'INTERNAL_ERROR'});
}

import { randomUUID } from 'node:crypto';
const db = openDatabase(process.env.DB_PATH ?? 'data/prets.sqlite');
const server = createServer(async (req,res) => {
  const url=new URL(req.url ?? '/', 'http://localhost');
  try {
    if(req.method==='GET' && url.pathname==='/equipment') {
      return send(res,200,db.prepare(`SELECT e.*, NOT EXISTS(SELECT 1 FROM loans l WHERE l.equipment_id=e.id AND l.status='active') AS available FROM equipment e ORDER BY e.id`).all());
    }
    if(req.method==='GET' && url.pathname==='/borrowers') return send(res,200,db.prepare('SELECT * FROM borrowers ORDER BY id').all());
    if(req.method==='GET' && url.pathname==='/loans') {
      const borrower=url.searchParams.get('borrowerId');
      return send(res,200,borrower?db.prepare('SELECT * FROM loans WHERE borrower_id=? ORDER BY rowid').all(identifier(borrower)):db.prepare('SELECT * FROM loans ORDER BY rowid').all());
    }
    if(req.method==='POST' && url.pathname==='/loans') {
      const input=await body(req), equipmentId=identifier(input.equipmentId), borrowerId=identifier(input.borrowerId);
      db.exec('BEGIN IMMEDIATE');
      try {
        const equipment=db.prepare('SELECT * FROM equipment WHERE id=?').get(equipmentId);
        if(!equipment) throw new HttpError(404,'EQUIPMENT_NOT_FOUND');
        const borrower=db.prepare('SELECT * FROM borrowers WHERE id=?').get(borrowerId);
        if(!borrower) throw new HttpError(404,'BORROWER_NOT_FOUND');
        if(borrower.suspended) throw new HttpError(409,'BORROWER_SUSPENDED');
        if(db.prepare("SELECT id FROM loans WHERE equipment_id=? AND status='active'").get(equipmentId)) throw new HttpError(409,'EQUIPMENT_UNAVAILABLE');
        const count=db.prepare("SELECT count(*) AS n FROM loans WHERE borrower_id=? AND status='active'").get(borrowerId)!;
        if(Number(count.n)>=3) throw new HttpError(409,'LOAN_LIMIT');
        const id=randomUUID();
        db.prepare("INSERT INTO loans VALUES (?,?,?,'active')").run(id,equipmentId,borrowerId);
        db.exec('COMMIT'); return send(res,201,{id,equipmentId,borrowerId,status:'active'});
      } catch(e) { db.exec('ROLLBACK'); throw e; }
    }
    const match=url.pathname.match(/^\/loans\/([^/]+)\/return$/);
    if(req.method==='POST' && match) {
      const id=identifier(match[1]);
      const loan=db.prepare('SELECT * FROM loans WHERE id=?').get(id);
      if(!loan) throw new HttpError(404,'LOAN_NOT_FOUND');
      if(loan.status!=='active') throw new HttpError(409,'LOAN_ALREADY_RETURNED');
      db.prepare("UPDATE loans SET status='returned' WHERE id=?").run(id);
      return send(res,200,{id,status:'returned'});
    }
    send(res,404,{error:'NOT_FOUND'});
  } catch(e) { failure(res,e); }
});
server.listen(Number(process.env.PORT ?? 3000),'127.0.0.1',()=>console.log('PrêtLab prêt'));
for(const signal of ['SIGTERM','SIGINT'] as const) process.on(signal,()=>server.close(()=>{db.close();process.exit(0);}));
