/* eslint-disable @typescript-eslint/no-namespace */
import dotenv from 'dotenv'
dotenv.config({ path: '.env.local' })
import express from 'express'
import cors from 'cors'
import Database from 'better-sqlite3'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { GoogleGenerativeAI } from '@google/generative-ai'
import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'

const app = express()
const port = Number(process.env.PORT || 8787)
const jwtSecret = process.env.JWT_SECRET || 'local-development-secret-change-me'
const databasePath = process.env.SQLITE_PATH || 'server/data/app.db'
mkdirSync(dirname(databasePath), { recursive: true })
const db = new Database(databasePath)
db.pragma('journal_mode = WAL')
db.exec(`CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, email TEXT NOT NULL UNIQUE, password_hash TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS messages (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL, provider TEXT NOT NULL, role TEXT NOT NULL, content TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, FOREIGN KEY(user_id) REFERENCES users(id));`)

app.use(cors({ origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173' }))
app.use(express.json({ limit: '32kb' }))

const signToken = (user: { id: number; name: string; email: string }) => jwt.sign(user, jwtSecret, { expiresIn: '7d' })
type AuthRequest = express.Request & { user?: { id: number; name: string; email: string } }
function auth(req: express.Request, res: express.Response, next: express.NextFunction) {
  const value = req.headers.authorization
  if (!value?.startsWith('Bearer ')) return res.status(401).json({ error: 'Authentication required.' })
  try { (req as AuthRequest).user = jwt.verify(value.slice(7), jwtSecret) as AuthRequest['user']; next() }
  catch { return res.status(401).json({ error: 'Session expired. Please sign in again.' }) }
}

app.post('/api/auth/register', async (req, res) => {
  const { name, email, password } = req.body as Record<string, string>
  if (!name?.trim() || !/^\S+@\S+\.\S+$/.test(email || '') || !password || password.length < 8) return res.status(400).json({ error: 'Enter a name, valid email, and password of at least 8 characters.' })
  try {
    const passwordHash = await bcrypt.hash(password, 12)
    const result = db.prepare('INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)').run(name.trim(), email.toLowerCase(), passwordHash)
    const user = { id: Number(result.lastInsertRowid), name: name.trim(), email: email.toLowerCase() }
    res.status(201).json({ user, token: signToken(user) })
  } catch { res.status(409).json({ error: 'An account with this email already exists.' }) }
})

app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body as Record<string, string>
  const row = db.prepare('SELECT id, name, email, password_hash FROM users WHERE email = ?').get(email?.toLowerCase()) as { id: number; name: string; email: string; password_hash: string } | undefined
  if (!row || !(await bcrypt.compare(password || '', row.password_hash))) return res.status(401).json({ error: 'Incorrect email or password.' })
  const user = { id: row.id, name: row.name, email: row.email }
  res.json({ user, token: signToken(user) })
})

app.get('/api/me', auth, (req, res) => res.json({ user: req.user }))
app.get('/api/messages', auth, (req, res) => res.json({ messages: db.prepare('SELECT role, content, provider, created_at as createdAt FROM messages WHERE user_id = ? ORDER BY id ASC').all(req.user!.id) }))

async function askGemini(message: string) {
  if (!process.env.GEMINI_API_KEY) throw new Error('Gemini is not configured.')
  const model = new GoogleGenerativeAI(process.env.GEMINI_API_KEY).getGenerativeModel({ model: 'gemini-2.0-flash' })
  const result = await model.generateContent(`You are Campus Copilot, a concise and encouraging placement and training assistant. Answer this student question with practical steps.\n\n${message}`)
  return result.response.text()
}
async function askGroq(message: string) {
  if (!process.env.GROQ_API_KEY) throw new Error('Groq is not configured.')
  const response = await fetch('https://api.groq.com/openai/v1/chat/completions', { method: 'POST', headers: { Authorization: `Bearer ${process.env.GROQ_API_KEY}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ model: 'llama-3.3-70b-versatile', messages: [{ role: 'system', content: 'You are Campus Copilot, a concise and encouraging placement and training assistant.' }, { role: 'user', content: message }], temperature: 0.6 }) })
  if (!response.ok) throw new Error('Groq request failed.')
  const data = await response.json() as { choices?: { message?: { content?: string } }[] }
  return data.choices?.[0]?.message?.content || 'I could not generate a response.'
}
app.post('/api/chat', auth, async (req, res) => {
  const { message, provider } = req.body as { message?: string; provider?: 'gemini' | 'groq' }
  if (!message?.trim()) return res.status(400).json({ error: 'Message cannot be empty.' })
  const selected = provider === 'gemini' ? 'gemini' : 'groq'
  try {
    const answer = selected === 'gemini' ? await askGemini(message.trim()) : await askGroq(message.trim())
    const insert = db.prepare('INSERT INTO messages (user_id, provider, role, content) VALUES (?, ?, ?, ?)')
    const save = db.transaction(() => { insert.run(req.user!.id, selected, 'user', message.trim()); insert.run(req.user!.id, selected, 'assistant', answer) })
    save()
    res.json({ answer, provider: selected })
  } catch (error) { res.status(502).json({ error: error instanceof Error ? error.message : 'AI provider unavailable.' }) }
})

app.listen(port, () => console.log(`Campus Copilot API listening on http://localhost:${port}`))

declare global { namespace Express { interface Request { user?: { id: number; name: string; email: string } } } }
