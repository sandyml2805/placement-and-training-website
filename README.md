# Campus Copilot

Campus Copilot is a placement and training workspace for students. It provides account access, a private SQLite-backed practice history, and a chatbot that can answer preparation questions through either Gemini or Groq.

## What the project includes

- Responsive login and registration page.
- Secure password hashing with `bcryptjs`.
- JWT-based authentication with seven-day tokens.
- SQLite persistence for users and chat messages.
- Provider selector for Gemini and Groq.
- Campus Copilot assistant focused on placement and training.
- Saved user and assistant messages.
- Quick prompts for a 30-day preparation plan and mock interviews.
- Responsive workspace layout with mobile navigation.
- Vite development proxy for `/api` requests.
- Existing SQL/question-data assets retained for future training features.

## Technology stack

### Frontend

- React 18
- TypeScript
- Vite 5
- Lucide React icons
- Responsive CSS in `src/styles.css`

### Backend

- Node.js 18+
- Express 5
- `better-sqlite3`
- `bcryptjs`
- `jsonwebtoken`
- `dotenv`
- Google Generative AI SDK for Gemini
- Groq OpenAI-compatible HTTP API

## Repository structure

```text
.
├── src/
│   ├── App.tsx             # Login, registration, workspace, and chat UI
│   ├── main.tsx            # React/Vite entry point
│   ├── styles.css          # Application styling and responsive layout
│   └── vite-env.d.ts       # Vite client type declarations
├── server/
│   ├── index.ts            # Express API, authentication, SQLite, and AI routes
│   └── data/               # Generated SQLite files; ignored by Git
├── .env.local              # Local secrets; ignored by Git
├── index.html              # Vite HTML entry point
├── package.json            # Scripts and dependencies
├── package-lock.json       # Locked npm dependency versions
├── vite.config.ts          # Vite configuration and API proxy
├── tsconfig*.json          # TypeScript configuration
├── eslint.config.js        # ESLint configuration
├── tailwind.config.js      # Tailwind configuration retained from the starter
├── migration.sql           # Existing training/question SQL asset
├── combined_migration.sql  # Combined SQL data asset
├── chunks.json             # Existing question/content data
└── gen_questions.py        # Existing question generation utility
```

## Requirements

- Node.js 18 or newer.
- npm.
- A Gemini API key, a Groq API key, or both.
- A server environment that supports SQLite persistence.

## Environment configuration

Create `.env.local` in the project root:

```env
PORT=8787
CLIENT_ORIGIN=http://localhost:5173
JWT_SECRET=replace-with-a-long-random-secret
SQLITE_PATH=server/data/app.db
GROQ_API_KEY=your-groq-api-key
GEMINI_API_KEY=your-gemini-api-key
```

### Environment variables

| Variable | Required | Description |
| --- | --- | --- |
| `PORT` | No | API port. Defaults to `8787`. |
| `CLIENT_ORIGIN` | No | Allowed browser origin. Defaults to `http://localhost:5173`. |
| `JWT_SECRET` | Recommended | Secret used to sign authentication tokens. |
| `SQLITE_PATH` | No | SQLite file location. Defaults to `server/data/app.db`. |
| `GROQ_API_KEY` | For Groq | Server-only Groq credential. |
| `GEMINI_API_KEY` | For Gemini | Server-only Gemini credential. |
| `VITE_API_URL` | No | Optional separate API base URL. |

Never commit `.env.local`, API keys, JWT secrets, or database files. If an API key has been pasted into a public repository or chat, revoke it and generate a replacement.

## Installation

```bash
npm install
```

## Run the application

Start the frontend and backend together:

```bash
npm run dev
```

Open:

- Frontend: <http://localhost:5173>
- API: <http://localhost:8787>

Run services independently when needed:

```bash
npm run dev:client
npm run dev:server
```

For a production frontend preview:

```bash
npm run build
npm run preview
```

Start only the backend with:

```bash
npm run start:server
```

## Available npm scripts

| Script | Purpose |
| --- | --- |
| `npm run dev` | Starts Vite and Express together using `concurrently`. |
| `npm run dev:client` | Starts the Vite frontend. |
| `npm run dev:server` | Starts the backend through `tsx`. |
| `npm run build` | Creates the production frontend bundle. |
| `npm run preview` | Serves the production frontend bundle locally. |
| `npm run start:server` | Starts the backend server. |
| `npm run typecheck` | Runs the frontend TypeScript check. |
| `npm run lint` | Runs ESLint across the project. |

## Authentication flow

1. A user submits the login or registration form.
2. The frontend sends credentials to the Express API.
3. Registration validates the name, email, and minimum eight-character password.
4. Passwords are hashed before they are stored.
5. The API returns a JWT and a public user object.
6. The frontend stores the session token and user profile in browser storage for the active browser session.
7. Protected requests send `Authorization: Bearer <token>`.
8. Signing out removes the browser session data.

For production, replace browser-local token storage with an HttpOnly secure cookie session if the deployment threat model requires it.

## Chatbot flow

1. The signed-in user selects `Gemini` or `Groq`.
2. The frontend sends the prompt and provider to `POST /api/chat`.
3. The backend validates the JWT and prompt.
4. The backend calls the selected provider using a server-only API key.
5. The user prompt and assistant response are saved to SQLite.
6. The response is returned to the workspace.

The provider is selected per request. If the selected provider is not configured or unavailable, the API returns an error without exposing credentials.

## API reference

### Health

```http
GET /api/health
```

Returns a basic API status response.

### Register

```http
POST /api/auth/register
Content-Type: application/json
```

```json
{
  "name": "Aarav Mehta",
  "email": "aarav@example.com",
  "password": "at-least-8-characters"
}
```

### Login

```http
POST /api/auth/login
Content-Type: application/json
```

```json
{
  "email": "aarav@example.com",
  "password": "at-least-8-characters"
}
```

### Current user

```http
GET /api/me
Authorization: Bearer <jwt-token>
```

### Saved messages

```http
GET /api/messages
Authorization: Bearer <jwt-token>
```

### Chat

```http
POST /api/chat
Authorization: Bearer <jwt-token>
Content-Type: application/json
```

```json
{
  "message": "Create a 30-day placement preparation plan",
  "provider": "groq"
}
```

Valid providers are `groq` and `gemini`.

## SQLite database

The backend creates the database directory and tables automatically at startup.

### `users`

- `id` — integer primary key.
- `name` — display name.
- `email` — unique normalized email address.
- `password_hash` — bcrypt password hash.
- `created_at` — creation timestamp.

### `messages`

- `id` — integer primary key.
- `user_id` — owner of the message.
- `provider` — selected AI provider.
- `role` — `user` or `assistant`.
- `content` — message text.
- `created_at` — creation timestamp.

The default database file is `server/data/app.db`. The `server/data/` directory is ignored by Git.

## Troubleshooting

### Login says “Failed to fetch”

- Start both services with `npm run dev`.
- Confirm the API is available at <http://localhost:8787/api/health>.
- Confirm the browser is using <http://localhost:5173>.
- If using a separate backend, set `VITE_API_URL` to the backend URL and set `CLIENT_ORIGIN` to the frontend URL.
- Check that `server/data/` can be created by the running process.

### Gemini or Groq is unavailable

- Confirm the matching server environment variable exists.
- Restart the backend after changing `.env.local`.
- Never put provider keys in `VITE_*` variables or frontend source files.
- Check the provider account, quota, model availability, and network access.

### Existing account cannot be registered again

Emails are normalized to lowercase and must be unique. Use login for an existing account or remove the local SQLite file only during local development when you intentionally want a fresh database.

## Production checklist

1. Set a long, random `JWT_SECRET`.
2. Configure `CLIENT_ORIGIN` to the exact deployed frontend origin.
3. Store provider keys only in server environment variables.
4. Use HTTPS.
5. Use persistent disk for SQLite or migrate to a managed database.
6. Add rate limiting and request logging.
7. Prefer secure HttpOnly cookies for production authentication.
8. Configure backups for the database.
9. Revoke any credential that was previously exposed.
10. Run all validation commands before deployment.

## Validation

```bash
npm run typecheck
npm run lint
npm run build
```

## License

This project is private and currently does not define a separate open-source license.

## Project status

The core login, registration, SQLite persistence, provider selection, and chatbot workspace are implemented. The training-library and progress navigation items are currently visual navigation placeholders for future modules, while the existing SQL and question-generation assets are available for later integration.
