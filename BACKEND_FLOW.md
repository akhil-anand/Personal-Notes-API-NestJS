# Personal Notes request flow

At startup, src/main.ts validates the environment. src/app.ts connects SQLite, registers controllers and providers, and mounts middleware and Swagger. Nest closes the database on shutdown.

## Authentication and note access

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

## Why one account cannot edit another account's note

For a PATCH request, the guard obtains the account ID from the session. The controller accepts a UUID and the service validates only title and content. The repository updates a row only when both ID and owner match. A failed match returns the same 404 as an unknown UUID.

## Database relationships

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

The password column contains the salt and derived hash. The database holds only the SHA-256 digest of each bearer token. Expired sessions are rejected immediately and cleaned up on subsequent logins.
