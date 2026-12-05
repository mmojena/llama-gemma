import { parseSse } from './sse'

// Cliente da API do ADK (repassada pelo proxy do Vite em /api).
const BASE = '/api'
const APP = 'production_agent'
const USER = 'local'
const SESSIONS = `${BASE}/apps/${APP}/users/${USER}/sessions`

export type Role = 'user' | 'model'
export interface ChatMessage {
  id: string
  role: Role
  text: string
  error?: string
}
export interface SessionSummary {
  id: string
  title: string
  updatedAt: number
}

interface AdkEvent {
  id: string
  author: string
  partial?: boolean
  content?: { parts?: { text?: string }[] }
  errorMessage?: string
  error?: string
}
interface AdkSession {
  id: string
  state?: { title?: string }
  events?: AdkEvent[]
  lastUpdateTime: number
}

async function ok(res: Response): Promise<Response> {
  if (!res.ok) throw new Error(`O agente respondeu ${res.status}. Ele está rodando?`)
  return res
}

const textOf = (e: AdkEvent) => (e.content?.parts ?? []).map((p) => p.text ?? '').join('')
const toSummary = (s: AdkSession): SessionSummary => ({
  id: s.id,
  title: s.state?.title || 'Nova conversa',
  updatedAt: s.lastUpdateTime * 1000,
})

export async function health(): Promise<boolean> {
  try {
    return (await fetch(`${BASE}/health`)).ok
  } catch {
    return false
  }
}

export async function listSessions(): Promise<SessionSummary[]> {
  const list: AdkSession[] = await (await ok(await fetch(SESSIONS))).json()
  return list.map(toSummary).sort((a, b) => b.updatedAt - a.updatedAt)
}

export async function getMessages(id: string): Promise<ChatMessage[]> {
  const s: AdkSession = await (await ok(await fetch(`${SESSIONS}/${id}`))).json()
  return (s.events ?? [])
    .filter((e) => !e.partial && textOf(e))
    .map((e) => ({ id: e.id, role: e.author === 'user' ? 'user' : 'model', text: textOf(e) }))
}

export async function createSession(title: string): Promise<SessionSummary> {
  const res = await fetch(SESSIONS, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ state: { title } }),
  })
  return toSummary(await (await ok(res)).json())
}

export async function deleteSession(id: string): Promise<void> {
  await ok(await fetch(`${SESSIONS}/${id}`, { method: 'DELETE' }))
}

/** Envia a mensagem e chama onText com o texto acumulado a cada pedaço que chega. */
export async function streamReply(
  sessionId: string,
  text: string,
  onText: (full: string) => void,
  signal: AbortSignal,
): Promise<void> {
  const res = await ok(
    await fetch(`${BASE}/run_sse`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        app_name: APP,
        user_id: USER,
        session_id: sessionId,
        streaming: true,
        new_message: { role: 'user', parts: [{ text }] },
      }),
      signal,
    }),
  )
  if (!res.body) throw new Error('Resposta sem corpo.')

  const reader = res.body.pipeThrough(new TextDecoderStream()).getReader()
  let buffer = ''
  let acc = ''
  for (;;) {
    const { value, done } = await reader.read()
    if (done) break
    const parsed = parseSse(buffer + value)
    buffer = parsed.rest
    for (const raw of parsed.data) {
      const ev = JSON.parse(raw) as AdkEvent
      if (ev.errorMessage || ev.error) throw new Error(ev.errorMessage || ev.error)
      const chunk = textOf(ev)
      if (ev.author === 'user' || !chunk) continue
      // Pedaços parciais somam; o evento final traz o texto completo.
      acc = ev.partial ? acc + chunk : chunk
      onText(acc)
    }
  }
}
