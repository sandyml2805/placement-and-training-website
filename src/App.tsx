import { FormEvent, useEffect, useState } from 'react'
import { ArrowUpRight, BookOpen, Bot, CheckCircle2, GraduationCap, LogOut, Menu, MessageCircle, ShieldCheck, Sparkles, UserRound, X } from 'lucide-react'

const API = import.meta.env.VITE_API_URL || 'http://localhost:8787'
type User = { id: number; name: string; email: string }
type Message = { role: 'user' | 'assistant'; content: string; provider?: string }

async function request(path: string, options: RequestInit = {}) {
  const token = localStorage.getItem('campus_token')
  const response = await fetch(`${API}${path}`, { ...options, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(options.headers || {}) } })
  const data = await response.json()
  if (!response.ok) throw new Error(data.error || 'Something went wrong.')
  return data
}

export default function App() {
  const [user, setUser] = useState<User | null>(null)
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [provider, setProvider] = useState<'gemini' | 'groq'>('groq')
  const [messages, setMessages] = useState<Message[]>([])
  const [prompt, setPrompt] = useState('')
  const [mobileNav, setMobileNav] = useState(false)

  useEffect(() => { const saved = localStorage.getItem('campus_user'); if (saved) setUser(JSON.parse(saved)) }, [])
  useEffect(() => { if (user) request('/api/messages').then(data => setMessages(data.messages)).catch(() => undefined) }, [user])

  async function submitAuth(event: FormEvent) {
    event.preventDefault(); setError(''); setLoading(true)
    try { const data = await request(`/api/auth/${mode}`, { method: 'POST', body: JSON.stringify({ name, email, password }) }); localStorage.setItem('campus_token', data.token); localStorage.setItem('campus_user', JSON.stringify(data.user)); setUser(data.user) }
    catch (e) { setError(e instanceof Error ? e.message : 'Unable to continue.') } finally { setLoading(false) }
  }
  function logout() { localStorage.removeItem('campus_token'); localStorage.removeItem('campus_user'); setUser(null); setMessages([]) }
  async function sendMessage(event: FormEvent) {
    event.preventDefault(); if (!prompt.trim()) return
    const question = prompt.trim(); setPrompt(''); setMessages(current => [...current, { role: 'user', content: question }])
    try { const data = await request('/api/chat', { method: 'POST', body: JSON.stringify({ message: question, provider }) }); setMessages(current => [...current, { role: 'assistant', content: data.answer, provider: data.provider }]) }
    catch (e) { setMessages(current => [...current, { role: 'assistant', content: e instanceof Error ? e.message : 'The assistant is unavailable right now.' }]) }
  }

  if (!user) return <main className="auth-shell"><div className="auth-orbit orbit-one" /><div className="auth-orbit orbit-two" /><section className="auth-copy"><div className="brand-mark"><GraduationCap /></div><p className="eyebrow">PLACEMENT / TRAINING OS</p><h1>Build the career<br /><span>you mean to have.</span></h1><p className="lead">One focused workspace for sharper preparation, better practice, and the next opportunity.</p><div className="proof"><ShieldCheck /><div><strong>Private by design</strong><span>Your account and practice history stay yours.</span></div></div></section><section className="auth-card"><div className="auth-card-head"><p className="eyebrow">WELCOME BACK</p><h2>{mode === 'login' ? 'Pick up where you left off.' : 'Start your focused prep.'}</h2><p>Sign in to access Campus Copilot and your training history.</p></div><form onSubmit={submitAuth} className="auth-form">{mode === 'register' && <label>Full name<input value={name} onChange={e => setName(e.target.value)} placeholder="Aarav Mehta" required /></label>}<label>Email address<input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@university.edu" required /></label><label>Password<input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="At least 8 characters" minLength={8} required /></label>{error && <p className="form-error">{error}</p>}<button className="primary-button" disabled={loading}>{loading ? 'Opening workspace…' : mode === 'login' ? 'Enter workspace' : 'Create account'}<ArrowUpRight /></button></form><button className="switch-button" onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError('') }}>{mode === 'login' ? 'New here? Create an account' : 'Already have an account? Sign in'}</button></section></main>

  return <main className="app-shell"><aside className={mobileNav ? 'sidebar open' : 'sidebar'}><div className="sidebar-top"><div className="brand-mark small"><GraduationCap /></div><span>Campus<br /><b>Copilot</b></span><button className="icon-button close-nav" onClick={() => setMobileNav(false)}><X /></button></div><nav><p className="nav-label">YOUR SPACE</p><a className="active"><MessageCircle /> Copilot <span className="nav-dot" /></a><a><BookOpen /> Training library</a><a><CheckCircle2 /> Progress</a><p className="nav-label">QUICK START</p><button className="prompt-link" onClick={() => setPrompt('Help me create a 30-day placement preparation plan')}><Sparkles /> 30-day prep plan</button><button className="prompt-link" onClick={() => setPrompt('Give me five behavioral interview questions')}><UserRound /> Mock interview</button></nav><div className="sidebar-bottom"><div className="user-chip"><div className="avatar">{user.name[0]}</div><div><strong>{user.name}</strong><span>{user.email}</span></div></div><button className="logout" onClick={logout}><LogOut /> Sign out</button></div></aside><section className="workspace"><header className="topbar"><button className="icon-button menu-button" onClick={() => setMobileNav(true)}><Menu /></button><div><p className="eyebrow">AI TRAINING DESK</p><h2>Good to see you, {user.name.split(' ')[0]}.</h2></div><div className="status-pill"><span /> Workspace ready</div></header><div className="chat-layout"><div className="chat-panel"><div className="chat-intro"><div className="bot-avatar"><Bot /></div><div><p className="eyebrow">CAMPUS COPILOT</p><h1>Your next move, made clearer.</h1><p>Ask about interview practice, resumes, study plans, or placement strategy. I’ll help you turn uncertainty into a concrete next step.</p></div></div><div className="messages">{messages.length === 0 && <div className="empty-chat"><Sparkles /><p>Start with a question or choose a prompt below.</p></div>}{messages.map((message, index) => <div className={`message ${message.role}`} key={`${message.content}-${index}`}><div className="message-label">{message.role === 'assistant' ? 'COPILOT' : 'YOU'}{message.provider && <span>{message.provider}</span>}</div><p>{message.content}</p></div>)}</div><form className="composer" onSubmit={sendMessage}><textarea value={prompt} onChange={e => setPrompt(e.target.value)} placeholder="Ask Campus Copilot anything…" rows={2} /><div className="composer-foot"><span>Press enter to send</span><button className="send-button" aria-label="Send message"><ArrowUpRight /></button></div></form></div><aside className="insight-panel"><div className="provider-card"><div className="card-heading"><div><p className="eyebrow">MODEL ROUTE</p><h3>Choose your copilot</h3></div><Bot /></div><p className="muted">Switch providers based on the kind of answer you want.</p><div className="provider-options"><button className={provider === 'groq' ? 'provider selected' : 'provider'} onClick={() => setProvider('groq')}><span className="provider-icon">G</span><span><strong>Groq</strong><small>Fast practice loops</small></span><span className="radio" /></button><button className={provider === 'gemini' ? 'provider selected' : 'provider'} onClick={() => setProvider('gemini')}><span className="provider-icon gemini"><Sparkles /></span><span><strong>Gemini</strong><small>Deep reasoning mode</small></span><span className="radio" /></button></div></div><div className="tip-card"><p className="eyebrow">TODAY&apos;S SIGNAL</p><h3>Small sessions compound.</h3><p>Keep a 20-minute practice streak. Consistency is a stronger advantage than cramming.</p><div className="streak"><span>04</span><div><strong>days in a row</strong><small>+12% from last week</small></div></div></div></aside></div></section></main>
}
