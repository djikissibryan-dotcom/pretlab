import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createServer} from 'node:net';
import {once} from 'node:events';
test('contrat HTTP et règles de prêt', async t=>{
 const dir=await mkdtemp(join(tmpdir(),'pretlab-test-'));
 const reservation=createServer();reservation.listen(0,'127.0.0.1');await once(reservation,'listening');
 const address=reservation.address();if(!address||typeof address==='string')throw Error('port');const port=address.port;
 await new Promise<void>(r=>reservation.close(()=>r()));
 const child=spawn(process.execPath,['src/server.ts'],{cwd:process.cwd(),env:{...process.env,PORT:String(port),DB_PATH:join(dir,'test.sqlite')},stdio:['ignore','pipe','pipe']});
 let output=''; child.stderr.on('data',d=>output+=d.toString());
 try {
  await Promise.race([once(child.stdout,'data'),once(child,'exit').then(()=>{throw Error(output)}),new Promise((_,reject)=>setTimeout(()=>reject(Error('Démarrage impossible '+output)),10000).unref())]);
  const call=async(path:string,body?:unknown)=>{const r=await fetch(`http://127.0.0.1:${port}${path}`,body===undefined?{}:{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)});return {status:r.status,body:await r.json() as Record<string,unknown>};};
  await t.test('catalogue disponible',async()=>assert.equal((await call('/equipment')).status,200));
  await t.test('entrée mal typée',async()=>assert.equal((await call('/loans',{equipmentId:4,borrowerId:'alice'})).status,400));
  await t.test('emprunteur suspendu',async()=>assert.equal((await call('/loans',{equipmentId:'eq-1',borrowerId:'sam'})).body.error,'BORROWER_SUSPENDED'));
  await t.test('matériel inconnu',async()=>assert.equal((await call('/loans',{equipmentId:'absent',borrowerId:'alice'})).status,404));
  const first=await call('/loans',{equipmentId:'eq-1',borrowerId:'alice'});
  await t.test('création du prêt',()=>assert.equal(first.status,201));
  await t.test('contrat des listes conservé',async()=>{
   const loans=await call('/loans?borrowerId=alice');assert.ok(Array.isArray(loans.body));
   const loan=(loans.body as unknown as Array<Record<string,unknown>>)[0]!;
   assert.deepEqual(Object.keys(loan).sort(),['borrower_id','equipment_id','id','status']);assert.equal(loan.equipment_id,'eq-1');
   const catalogue=await call('/equipment');assert.ok(Array.isArray(catalogue.body));
   assert.equal(typeof (catalogue.body as unknown as Array<Record<string,unknown>>)[0]!.available,'number');
  });
  await t.test('double prêt refusé',async()=>assert.equal((await call('/loans',{equipmentId:'eq-1',borrowerId:'bob'})).body.error,'EQUIPMENT_UNAVAILABLE'));
  await call('/loans',{equipmentId:'eq-2',borrowerId:'alice'});await call('/loans',{equipmentId:'eq-3',borrowerId:'alice'});
  await t.test('quota',async()=>assert.equal((await call('/loans',{equipmentId:'eq-4',borrowerId:'alice'})).body.error,'LOAN_LIMIT'));
  await t.test('retour',async()=>assert.equal((await call(`/loans/${first.body.id}/return`,{})).status,200));
  await t.test('double retour refusé',async()=>assert.equal((await call(`/loans/${first.body.id}/return`,{})).body.error,'LOAN_ALREADY_RETURNED'));
  await t.test('quota libéré',async()=>assert.equal((await call('/loans',{equipmentId:'eq-4',borrowerId:'alice'})).status,201));
  await t.test('pas de détails SQL',async()=>{const r=await call('/loans',{equipmentId:"x' OR 1=1--",borrowerId:'bob'});assert.equal(r.status,400);assert.doesNotMatch(JSON.stringify(r.body),/SELECT|stack|sqlite/);});
 }finally{child.kill();if(child.exitCode===null)await once(child,'exit');await rm(dir,{recursive:true,force:true});}
});
