// Client HTTP de PrêtLab pour le terminal.
//   node tools/request.ts GET /equipment
//   node tools/request.ts GET /loans borrowerId=alice          (filtre ajouté à l'URL)
//   node tools/request.ts POST /loans equipmentId=eq-1 borrowerId=alice
//   node tools/request.ts POST /loans '{"equipmentId":"eq-1","borrowerId":"alice"}'   (bash, zsh)
// Une valeur champ=valeur est envoyée avec son type JSON si elle en a un (4, true, null),
// sinon comme texte. Le port suit la variable PORT (3000 par défaut).
import { spawnSync } from 'node:child_process';

const [method = 'GET', rawPath = '/equipment', ...data] = process.argv.slice(2);
const port = (process.env.PORT ?? '3000').trim();

// Git Bash convertit « /loans » en « C:/Program Files/Git/loans » : on retrouve le chemin d'origine.
function gitBashRoots(): string[] {
  if (!process.env.MSYSTEM) return [];
  const roots: string[] = [];
  const cygpath = spawnSync('cygpath', ['-m', '/'], { encoding: 'utf8' });
  if (cygpath.status === 0 && cygpath.stdout.trim()) roots.push(cygpath.stdout.trim());
  if (process.env.EXEPATH) roots.push(process.env.EXEPATH.replace(/\\/g, '/').replace(/\/bin\/?$/, '/'));
  return roots.map(r => (r.endsWith('/') ? r : r + '/').toLowerCase());
}
function routePath(value: string): string {
  const normalized = value.replace(/\\/g, '/');
  if (/^[A-Za-z]:\//.test(normalized)) {
    const root = gitBashRoots().find(r => normalized.toLowerCase().startsWith(r));
    if (root) return '/' + normalized.slice(root.length);
    fail(`Chemin « ${value} » converti par le terminal. Écrivez la route sans barre initiale (equipment au lieu de /equipment).`);
  }
  return normalized.startsWith('/') ? normalized : '/' + normalized;
}
function fieldValue(text: string): unknown {
  try { return JSON.parse(text); } catch { return text; }
}
function fields(args: string[]): Array<[string, string]> {
  return args.map(arg => {
    const at = arg.indexOf('=');
    if (at <= 0) fail(`Argument « ${arg} » invalide : utilisez champ=valeur, par exemple equipmentId=eq-1.`);
    return [arg.slice(0, at), arg.slice(at + 1)];
  });
}
const isGet = method.toUpperCase() === 'GET';
function payload(args: string[]): string | undefined {
  if (isGet) return undefined;
  if (args.length === 0) return '{}';
  if (args.length === 1 && /^\s*[{[]/.test(args[0]!)) return args[0];
  return JSON.stringify(Object.fromEntries(fields(args).map(([k, v]) => [k, fieldValue(v)])));
}
function withQuery(path: string, args: string[]): string {
  if (!isGet || args.length === 0) return path;
  const url = new URL(path, 'http://localhost');
  for (const [k, v] of fields(args)) url.searchParams.append(k, v);
  return url.pathname + url.search;
}
function fail(message: string): never {
  console.error(message);
  process.exit(1);
}

const path = withQuery(routePath(rawPath), data);
const body = payload(data);
let response: Response;
try {
  response = await fetch(`http://127.0.0.1:${port}${path}`, {
    method: method.toUpperCase(),
    ...(body === undefined ? {} : { headers: { 'content-type': 'application/json' }, body }),
  });
} catch {
  fail(`Impossible de joindre http://127.0.0.1:${port}. Démarrez le serveur avec « npm start » dans un autre terminal, dans le dossier du projet.`);
}
const text = await response.text();
let shown = text;
try { shown = JSON.stringify(JSON.parse(text), null, 2); } catch { /* réponse non JSON : affichée telle quelle */ }
console.log(response.status, shown);
