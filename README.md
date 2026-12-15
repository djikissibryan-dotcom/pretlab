# PrêtLab

Application pédagogique de prêt de matériel, écrite en TypeScript avec Node.js et SQLite. Elle sert de point de départ au TP « Architectures logicielles » : le Support du TP décrit le travail à réaliser.

Le code initial est volontairement enchevêtré, pas volontairement vulnérable. Conservez les protections d'entrée et les transactions. Application locale sans authentification : ne la publiez pas telle quelle.

## Prérequis

- **Node.js 24**, version 24.19 ou ultérieure de la branche 24 (`node --version`). Le projet utilise `node:sqlite` et l'exécution directe du TypeScript.
- **npm**, installé avec Node.js (`npm --version`).
- **Git** (`git --version`).

Aucun serveur de base de données ni framework HTTP n'est nécessaire.

## Installation

1. Extrayez l'archive : elle crée un dossier `pretlab`.
2. Ouvrez un terminal **dans ce dossier**, celui qui contient `package.json`.
3. Lancez :

```sh
npm install
npm run typecheck
npm test
```

`npm run typecheck` vérifie les types ; Node exécute le TypeScript sans les vérifier. `npm test` doit afficher `fail 0`.

## Démarrer le serveur

```sh
npm start
```

Le message `PrêtLab prêt` indique que le serveur écoute sur `http://127.0.0.1:3000`. Laissez ce terminal ouvert ; `Ctrl+C` arrête le serveur. La base est créée dans `data/prets.sqlite` avec les données initiales.

## Envoyer des requêtes

Ouvrez un **second terminal** dans le même dossier et utilisez `tools/request.ts`. L'outil affiche le statut HTTP puis la réponse JSON.

```sh
node tools/request.ts GET /equipment
node tools/request.ts GET /borrowers
node tools/request.ts GET /loans
node tools/request.ts GET /loans borrowerId=alice
node tools/request.ts POST /loans equipmentId=eq-1 borrowerId=alice
node tools/request.ts POST /loans/ID_PRET/return
```

Les données d'une requête POST, comme les filtres d'une requête GET, s'écrivent `champ=valeur`, séparées par des espaces. Cette forme fonctionne dans **tous les terminaux** : PowerShell, invite de commandes, Git Bash, bash et zsh. Une valeur qui a un type JSON est envoyée avec ce type : `equipmentId=4` envoie le nombre 4, `enabled=true` le booléen `true`. Toute autre valeur est envoyée comme texte.

Remplacez `ID_PRET` par l'identifiant réel d'un prêt, renvoyé lors de sa création.

Sous bash et zsh, vous pouvez aussi passer un objet JSON complet entre apostrophes :

```sh
node tools/request.ts POST /loans '{"equipmentId":"eq-1","borrowerId":"alice"}'
```

Sous Windows (PowerShell et invite de commandes), préférez la forme `champ=valeur` : ces terminaux altèrent les guillemets d'un JSON passé en argument.

## Données initiales

- Matériels : `eq-1` à `eq-6`.
- Emprunteurs : `alice` et `bob` (autorisés), `sam` (suspendu).

## Routes disponibles

| Méthode | Route | Rôle |
|---|---|---|
| GET | `/equipment` | Catalogue du matériel |
| GET | `/borrowers` | Liste des emprunteurs |
| GET | `/loans` | Liste des prêts, filtrable par `borrowerId` |
| POST | `/loans` | Demande de prêt (`equipmentId`, `borrowerId`) |
| POST | `/loans/ID_PRET/return` | Retour d'un prêt (aucune donnée nécessaire) |

Les réponses aux demandes refusées font partie du contrat à observer pendant le TP.

## Remettre la base à zéro

Vos essais modifient la base. Pour revenir aux données initiales : arrêtez le serveur (`Ctrl+C`), supprimez le dossier `data`, puis relancez `npm start`.

```sh
rm -rf data                      # bash, zsh, Git Bash
Remove-Item -Recurse -Force data # PowerShell
rmdir /s /q data                 # invite de commandes
```

Les tests n'utilisent jamais cette base : ils créent une base temporaire et choisissent un port libre.

## Tests

`npm test` exécute tous les fichiers `test/*.test.ts`. Ajoutez vos propres tests dans ce dossier, avec un nom se terminant par `.test.ts` : ils seront lancés automatiquement. Le test fourni, `test/http.test.ts`, démarre le serveur et vérifie le contrat HTTP et les règles de prêt de départ.

## Changer le port ou la base

Les variables d'environnement `PORT` (3000 par défaut) et `DB_PATH` (`data/prets.sqlite` par défaut) modifient la configuration. Définissez `PORT` dans les **deux** terminaux : le serveur et l'outil de requête la lisent.

```sh
PORT=3001 npm start              # bash, zsh, Git Bash
$env:PORT=3001; npm start        # PowerShell
set PORT=3001                    # invite de commandes, puis : npm start
```

## Structure du projet

| Emplacement | Contenu |
|---|---|
| `src/server.ts` | L'application complète : serveur HTTP, règles de prêt et accès SQLite |
| `test/http.test.ts` | Tests du contrat HTTP et des règles |
| `tools/request.ts` | Client HTTP pour le terminal |
| `tools/test.ts` | Lanceur des tests |
| `package.json`, `tsconfig.json` | Scripts, dépendances et options TypeScript |
| `.gitignore` | Fichiers exclus du dépôt : `node_modules`, `data`, bases SQLite |

## Git

Le Support du TP indique comment créer le dépôt et les branches de transformation. Le fichier `.gitignore` fourni exclut déjà les dépendances et les bases de travail : ne versionnez ni `node_modules`, ni `data`, ni secrets.

## Dépannage

| Symptôme | Cause et solution |
|---|---|
| `Impossible de joindre http://127.0.0.1:3000` | Le serveur n'est pas démarré, ou il utilise un autre port. Lancez `npm start` dans un autre terminal, avec le même `PORT`. |
| `EADDRINUSE` au démarrage | Le port 3000 est déjà utilisé, souvent par un serveur PrêtLab resté ouvert. Arrêtez-le, ou changez de port. |
| `npm warn EBADENGINE` | Votre Node.js est antérieur à 24.19. Installez une version récente de la branche 24. |
| `ExperimentalWarning: SQLite is an experimental feature` | Avertissement normal de Node.js ; ce n'est pas une erreur. |
| `400 {"error": "INVALID_JSON"}` sous Windows | Un JSON entre apostrophes a été altéré par le terminal. Utilisez la forme `champ=valeur`. |
| `database is locked` | Deux programmes écrivent en même temps dans la même base. Relancez l'opération. |
| `npm` ou `node` introuvable | Node.js n'est pas installé ou le terminal a été ouvert avant l'installation. Rouvrez le terminal. |
| `Could not read package.json` | Le terminal n'est pas dans le dossier `pretlab`. Placez-vous dans ce dossier. |
