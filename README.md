# Campus Copilot

A placement and training workspace with secure account access, SQLite persistence, and a provider-selectable AI chatbot powered by Gemini or Groq.

## Features

- Login and account registration
- Password hashing with `bcryptjs`
- JWT-based authentication
- SQLite database for users and chat history
- Campus Copilot chatbot for placement and training questions
- Gemini and Groq provider selection
- Responsive desktop and mobile interface
- Quick prompts for preparation plans and mock interviews

## Technology

### Frontend

- React 18
- TypeScript
- Vite
- Lucide React
- CSS with responsive layouts

### Backend

- Node.js
- Express
- SQLite through `better-sqlite3`
- JWT sessions
- Gemini through `@google/generative-ai`
- Groq through its OpenAI-compatible HTTP API

## Project structure

```text
.
├── src/
│   ├── App.tsx        # Login, registration, and chatbot interface
│   ├── main.tsx       # Frontend entry point
│   └── styles.css     # Application styles
├── server/
│   ├── index.ts       # Express API, auth, SQLite, and AI routes
│   └── data/          # Local SQLite database files, ignored by Git
├── .env.local         # Local secrets and server configuration, ignored by Git
├── package.json
└── vite.config.ts
```

## Requirements

- Node.js 18 or newer
- npm
- A Groq API key, Gemini API key, or both

## Environment variables

Create a `.env.local` file in the project root:

```env
PORT=8787
CLIENT_ORIGIN=http://localhost:5173
JWT_SECRET=replace-with-a-long-random-secret
SQLITE_PATH=server/data/app.db
GROQ_API_KEY=your-groq-api-key
GEMINI_API_KEY=your-gemini-api-key
```

Never commit `.env.local`, API keys, JWT secrets, or other credentials to GitHub. If a key has been exposed, revoke it and create a replacement.

## Install

```bash
npm install
```

## Run locally

Start the frontend and backend together:

```bash
npm run dev
```

The application runs at:

- Frontend: <http://localhost:5173>
- API: <http://localhost:8787>

You can also run each service separately:

```bash
npm run dev:client
npm run dev:server
```

## Available scripts

| Script | Purpose |
| --- | --- |
| `npm run dev` | Starts Vite and the Express API together |
| `npm run dev:client` | Starts the Vite frontend |
| `npm run dev:server` | Starts the API with `tsx` |
| `npm run build` | Creates a production frontend build |
| `npm run preview` | Previews the production frontend build |
| `npm run typecheck` | Runs TypeScript checks for the frontend |
| `npm run lint` | Runs ESLint |
| `npm run start:server` | Starts the backend server |

## API routes

### Authentication

- `POST /api/auth/register` — create an account
- `POST /api/auth/login` — sign in
- `GET /api/me` — return the current authenticated user

### Chat

- `GET /api/messages` — return the signed-in user’s saved messages
- `POST /api/chat` — send a prompt using `gemini` or `groq`

Example request:

```json
{
  "message": "Create a 30-day placement preparation plan",
  "provider": "groq"
}
```

Every protected route expects:

```text
Authorization: Bearer <jwt-token>
```

## Database

The backend creates these tables automatically on startup:

- `users` — account information and password hashes
- `messages` — user and assistant chat messages, provider, and timestamps

The default database path is `server/data/app.db`. This directory is ignored by Git so local user data is not committed.

## Production notes

Before deployment:

1. Set a strong `JWT_SECRET`.
2. Configure `CLIENT_ORIGIN` for the deployed frontend URL.
3. Store `GROQ_API_KEY` and `GEMINI_API_KEY` in the server environment only.
4. Run the SQLite database on persistent server storage or replace it with a managed database.
5. Add HTTPS and a production CORS policy.
6. Rotate any API key that was previously pasted into chat, source files, or public repositories.

## Validation

Run the project checks before opening a pull request:

```bash
npm run typecheck
npm run lint
npm run build
```

## License

This project is currently private and does not define a separate open-source license.
