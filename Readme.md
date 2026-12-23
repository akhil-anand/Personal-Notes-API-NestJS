# Personal Notes API

A NestJS 11 API for private notes. Each account has its own notes. A client can supply a title and content, but only the server can assign ownership. See [the request flow](BACKEND_FLOW.md).

## Start locally

Use Node.js 24 and npm from this directory. The lockfile includes all dependencies. Installation in a Git checkout also sets up Husky.

```bash
npm ci
npm run dev
```

Open [Swagger UI](http://127.0.0.1:3000/docs) or [OpenAPI JSON](http://127.0.0.1:3000/openapi.json). For a single run, use `npm start`. To format structured logs in development, use `npm run dev | npx pino-pretty`.

No environment file is required. Copy `.env.example` to `.env` to override HOST (127.0.0.1), PORT (3000), DB_PATH (notes.sqlite), LOG_LEVEL (info) or CORS_ORIGIN (one exact browser origin, disabled by default). Keep the database, its backups and environment files private.

## Try the API

Use these Bash commands with the server running. Enter a disposable test password of 12–128 characters. Use a different email on subsequent registrations.

```bash
base=http://127.0.0.1:3000
read -rs -p 'Test password: ' password
credentials=$(printf '%s' "$password" | node -e 'console.log(JSON.stringify({email:"demo@example.com",password:require("fs").readFileSync(0,"utf8")}))')
unset password
curl -fsS --json "$credentials" "$base/auth/register"
token=$(curl -fsS --json "$credentials" "$base/auth/login" | node -p 'JSON.parse(require("fs").readFileSync(0,"utf8")).accessToken')
unset credentials
curl -fsS -H "Authorization: Bearer $token" --json '{"title":"Books","content":"Read chapter 2"}' "$base/notes"
curl -fsS -H "Authorization: Bearer $token" "$base/notes"
curl -fsS -X POST -H "Authorization: Bearer $token" "$base/auth/logout"
unset token
```

In Swagger UI, register, log in and paste the raw `accessToken` into **Authorize**. Sessions expire after one hour. Logout revokes the current token.

| Method and path     | Behavior                                                                                   |
| ------------------- | ------------------------------------------------------------------------------------------ |
| POST /auth/register | Create an account. Duplicate emails return 409.                                            |
| POST /auth/login    | Return accessToken and expiresAt.                                                          |
| POST /auth/logout   | Revoke the bearer token and return 204.                                                    |
| GET /notes          | List your newest notes first. limit defaults to 20 (maximum 100), offset to 0.             |
| POST /notes         | Create a note with title (1–150 trimmed characters) and content (up to 10,000 characters). |
| GET /notes/:id      | Read one note by UUID.                                                                     |
| PATCH /notes/:id    | Change title, content or both.                                                             |
| DELETE /notes/:id   | Delete one note and return 204.                                                            |
| GET /health         | Check that SQLite can query the notes table.                                               |

Invalid fields return 400. Missing or invalid authentication returns 401. Missing and other users' notes both return 404. Login and registration share 10 attempts per IP per minute. Auth and notes routes share a 120 request limit per IP per minute. Exceeding a limit returns 429.

## Backend flow

Edit the diagrams in [BACKEND_FLOW.md](BACKEND_FLOW.md) and run `npm run docs:generate` to refresh this section.

<!-- BACKEND_FLOW:START -->

### Authentication and note access

```mermaid
flowchart TD
  A[HTTP request] --> B[Headers, logging, CORS and rate limits]
  B --> C{Route}
  C -->|Register| D[Validate email and password]
  D --> E[Save normalized email, random salt and scrypt hash]
  C -->|Login| F[Verify password with scrypt]
  F -->|Invalid| G[401 Unauthorized]
  F -->|Valid| H[Store token digest, account ID and expiry]
  H --> I[Return random bearer token to client]
  C -->|Notes or logout| J[AuthGuard checks token digest and expiry]
  J -->|Invalid| G
  J -->|Logout| K[Delete this session]
  J -->|Notes| L[Inject owner ID from session]
  L --> M[Validate UUID, query or body as applicable]
  M --> N[NotesService calls owner-scoped repository]
  N --> O[(SQLite)]
  O --> P[Return result or 404]
```

### Database relationships

```mermaid
erDiagram
  USERS ||--o{ SESSIONS : authenticates
  USERS ||--o{ NOTES : owns
  USERS {
    int id PK
    text email UK
    text password
  }
  SESSIONS {
    text digest PK
    int owner FK
    int expires
  }
  NOTES {
    text id PK
    int owner FK
    text title
    text content
  }
```

<!-- BACKEND_FLOW:END -->

## Checks and delivery

```bash
npm run lint
npm run format:check
npm test
npm run coverage
npm run audit:deps
```

Use `npm run lint:fix` and `npm run format` for automatic fixes, or `npm run test:watch` during development. The pre-commit hook runs lint-staged. Pre-push runs tests with 90% minimum line, function and branch coverage on loaded application JavaScript under dist. The LCOV file is coverage.info. The server entry point runs separately from the test app.

[CI](.github/workflows/ci.yml) runs on every push and on pull requests targeting main. It checks lint, formatting, coverage, high or critical npm advisories and Docker health. On successful pushes to main, the [Docker workflow](.github/workflows/docker-publish.yml) publishes the tested image to GHCR with SHA and latest tags. Package write permission is required.

## Docker

Stop any local server using port 3000 first, or set NOTES_PORT to another host port.

```bash
docker compose up --build --wait
curl -fsS http://127.0.0.1:3000/health
docker compose down
```

Compose stores SQLite in a named volume and binds the port to loopback. Use one instance with persistent storage. Notes are stored as plaintext in SQLite. Before exposing the service, configure TLS, disk protection, backups and proxy-aware IP handling. Rate limits live in process memory. Multiple replicas would require shared storage and shared rate limiting.

## Dependencies

The following Bash commands reproduce the dependency choices in a new project. Use npm ci for this checkout.

```bash
npm install @nestjs/common@11 @nestjs/core@11 @nestjs/platform-express@11 @nestjs/swagger@11 reflect-metadata rxjs express@5 helmet express-rate-limit zod pino pino-http tslib
npm install -D typescript@5 @types/node@24 @types/express @types/supertest typescript-eslint eslint@10 @eslint/js@10 globals prettier eslint-config-prettier husky@9 lint-staged supertest pino-pretty tsc-watch
```

- @nestjs/common supplies decorators and HTTP exceptions. @nestjs/core creates the app and injects providers. @nestjs/platform-express connects Nest to Express. express supplies HTTP primitives and CORS runs through Nest.
- @nestjs/swagger builds interactive API docs and OpenAPI from controllers. Zod validates configuration and requests and supplies body schemas.
- reflect-metadata enables dependency metadata, rxjs supplies Nest's observable runtime, and tslib supplies shared TypeScript helpers.
- helmet sets response headers. express-rate-limit limits repeated requests. pino and pino-http handle structured HTTP logging. pino-pretty renders logs locally.
- typescript compiles decorators to ES modules. tsc-watch restarts commands after compilation. @types/node, @types/express and @types/supertest provide type declarations.
- eslint checks code with @eslint/js rules, typescript-eslint support and globals for Node. prettier formats files and eslint-config-prettier disables conflicting rules.
- husky manages Git hooks and lint-staged selects changed files. supertest exercises the API over HTTP. Node supplies the test runner, assertions, coverage, crypto and SQLite.
