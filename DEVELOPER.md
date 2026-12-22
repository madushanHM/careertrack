# Architecture and interview guide

```mermaid
flowchart LR
    UI[React + TypeScript] -->|Email and password| Auth[Supabase Auth]
    Auth -->|Session| UI
    UI -->|Bearer token and JSON| API[Express + Zod]
    API -->|Verify token| Auth
    API -->|Caller JWT| Rest[Supabase Data API]
    Rest -->|Row policies| DB[(PostgreSQL applications)]
    DB -->|Transactional trigger| History[(Activity)]
    API -. Local demo only .-> Local[(SQLite)]
```

Vite bundles the browser code. Express serves dist and the REST API on one origin. Root in main.tsx loads public configuration and handles session changes. Workspace reads the two collections, derives metrics and calendar entries, and refreshes after writes. The shared editor and drag handler use the same save function. The accent is the --mint variable in style.css.

## REST contract

All routes below use /api as their prefix. Send JSON for writes. Authenticated requests require an Authorization header with Bearer followed by a space and the Supabase access token. Sign up, sign in with password and sign out via the Supabase JavaScript auth client. Tokens are refreshed by the SDK.

| Method | Route | Success |
|---|---|---|
| GET | /config | 200 with public url and key, or demo flag |
| GET | /applications | 200 array of owned jobs |
| POST | /applications | 201 saved job |
| PUT | /applications/{uuid} | 200 full replacement with same ID |
| DELETE | /applications/{uuid} | 204 empty |
| GET | /activity | 200 array with id, message and created |

Example POST or PUT body, with all keys required

```json
{
  "company": "Example Studio",
  "title": "Product Intern",
  "stage": "Interview",
  "salary": "$30/hour",
  "location": "Remote",
  "url": "https://example.org/jobs/1",
  "notes": "Prepare design exercise",
  "interview": "2027-06-12T14:00:00.000Z",
  "deadline": null
}
```

Company and title must be nonblank and fit 100 and 150 characters. Salary, location, URL and notes accept empty strings with limits of 80, 150, 2000 and 5000 characters. URLs require HTTP or HTTPS. Interview uses UTC ISO time, deadline uses YYYY-MM-DD, and either accepts null. The six stages are Saved, Applied, Interview, Offer, Accepted and Rejected. Server fields include id, created and updated. Hosted results also include owner. Omit these fields from writes.

Errors use HTTP status and plain text. Expect 400 for malformed input, 401 for invalid sessions, 404 for missing or inaccessible rows, 413 for bodies over 64 KiB, 429 for throttled demo auth and 500 for unexpected database failures.

Demo-only POST routes /auth/register and /auth/login accept email and password (10–128 characters) and return token and email. POST /auth/guest returns a synthetic session. POST /auth/logout invalidates the bearer token. Demo sessions expire in 24 hours. Demo credentials use a unique salt and scrypt.

## Explain a stage change

1. A card drop supplies a job UUID. React looks it up in state and sends the editable fields with the new stage. The same action works by opening the card and choosing a stage.
2. Express verifies the token with Supabase Auth. A request-scoped client forwards that token to PostgREST. The browser cannot assign an owner through the API. PostgreSQL grants also restrict columns if a caller uses the Data API directly.
3. PostgreSQL uses auth.uid() for ownership. An update to another user's row matches nothing. A trigger writes history inside the statement, so a failed update cannot leave an event. Its definer privileges allow the insert while ordinary authenticated users only have read access to their history. The function uses a fixed search path.
4. The client reloads jobs and history after success. A manual reload picks up changes from other devices. Concurrent edits are last-write-wins. An updated timestamp precondition would be a useful improvement for multi-device editing.

## Design tradeoffs

- Dashboard badges count current stages. Weekly additions count records created in the last seven days that are currently in each stage. Lines show cumulative creation counts at two-day intervals over 30 days. They do not reconstruct past transitions.
- Calendar interviews represent instants and display in the viewer's time zone. A deadline stays on the same calendar day everywhere. Each job has one of each. A separate events table would support multiple rounds.
- The server fetches hosted results in 500-row pages ordered by UUID. Search, sorting and filtering run locally. CSV exports all owned records, quotes fields and neutralizes common spreadsheet formula prefixes. For large histories, move filtering, aggregation and pagination to indexed database queries.
- The tests use SQLite for HTTP behavior and embedded PostgreSQL for the actual migration. They simulate auth.uid(). Live Supabase email, token refresh, PostgREST permissions and cloud deployment still need integration checks with a real project.

## Public portfolio demo

The /?demo=1 URL mounts Workspace directly without mounting Root, initializing Supabase or loading the authenticated session. The browser and local SQLite demo share the synthetic generator in sample.js. Public demo reads and edits use React state, including activity history. Resetting or refreshing recreates the sample data. Exiting returns to the regular application without signing out an existing account. Production API permissions stay unchanged. The browser test checks for unexpected API or Supabase calls.
