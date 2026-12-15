// Lance tous les fichiers test/*.test.ts avec le lanceur de tests de Node.
// Ajoutez vos propres fichiers *.test.ts dans le dossier test : ils seront exécutés automatiquement.
import { spawnSync } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { join } from 'node:path';

const files = readdirSync('test').filter(name => name.endsWith('.test.ts')).sort().map(name => join('test', name));
const result = spawnSync(process.execPath, ['--test', ...files], { stdio: 'inherit' });
process.exit(result.status ?? 1);
