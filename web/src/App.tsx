import { ArrowDown, PanelLeftOpen, Menu, SquarePen } from 'lucide-react'
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import {
  createSession,
  deleteSession,
  getMessages,
  health,
  listSessions,
  streamReply,
  type ChatMessage,
  type SessionSummary,
} from './api'
import { Composer } from './components/Composer'
import { Sidebar } from './components/Sidebar'
import { EmptyState, Message } from './components/Thread'
import { useTheme } from './theme'

const hashId = () => location.hash.match(/^#\/c\/([\w-]+)/)?.[1] ?? null
const setHash = (id: string | null) => history.replaceState(null, '', id ? `#/c/${id}` : location.pathname)
const titleFrom = (text: string) => {
  const line = text.replace(/\s+/g, ' ').trim()
  return line.length > 60 ? `${line.slice(0, 57)}…` : line
}

export default function App() {
  const [theme, setTheme] = useTheme()
  const [sessions, setSessions] = useState<SessionSummary[]>([])
  const [activeId, setActiveId] = useState<string | null>(null)
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [loading, setLoading] = useState(false)
  const [streaming, setStreaming] = useState(false)
  const [online, setOnline] = useState<boolean | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [collapsed, setCollapsed] = useState(false)
  const [atBottom, setAtBottom] = useState(true)

  const abortRef = useRef<AbortController | null>(null)
  const activeRef = useRef<string | null>(null)
  const scroller = useRef<HTMLDivElement>(null)
  activeRef.current = activeId

  const refreshSessions = useCallback(() => listSessions().then(setSessions), [])

  const stop = useCallback(() => abortRef.current?.abort(), [])

  const newChat = useCallback(() => {
    stop()
    setActiveId(null)
    setMessages([])
    setNotice(null)
    setHash(null)
    setMobileOpen(false)
  }, [stop])

  const select = useCallback(
    async (id: string) => {
      stop()
      setActiveId(id)
      setHash(id)
      setMobileOpen(false)
      setNotice(null)
      setMessages([])
      setLoading(true)
      try {
        const msgs = await getMessages(id)
        if (activeRef.current === id) setMessages(msgs)
      } catch (e) {
        if (activeRef.current === id) setNotice(e instanceof Error ? e.message : 'Não foi possível abrir a conversa.')
      } finally {
        if (activeRef.current === id) setLoading(false)
      }
    },
    [stop],
  )

  // Carga inicial + verificação periódica do agente.
  useEffect(() => {
    let alive = true
    const check = async () => {
      const ok = await health()
      if (!alive) return
      setOnline(ok)
      if (ok) refreshSessions().catch(() => {})
    }
    check()
    // Abre a conversa do link (#/c/<id>), também ao voltar/avançar no navegador.
    const openFromHash = () => {
      const id = hashId()
      if (id && id !== activeRef.current) select(id)
      else if (!id && activeRef.current) newChat()
    }
    openFromHash()
    addEventListener('hashchange', openFromHash)
    const timer = setInterval(check, 15_000)
    return () => {
      alive = false
      clearInterval(timer)
      removeEventListener('hashchange', openFromHash)
    }
  }, [refreshSessions, select, newChat])

  // ⇧⌘O / Ctrl+Shift+O: nova conversa (mesmo atalho do ChatGPT).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key.toLowerCase() === 'o') {
        e.preventDefault()
        newChat()
      } else if (e.key === 'Escape') setMobileOpen(false)
    }
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  }, [newChat])

  // Acompanha o fim da conversa enquanto o usuário estiver lá embaixo.
  useLayoutEffect(() => {
    const el = scroller.current
    if (el && atBottom) el.scrollTop = el.scrollHeight
  }, [messages, atBottom])

  const send = async (text: string) => {
    setNotice(null)
    const ctrl = new AbortController()
    abortRef.current = ctrl
    const botId = crypto.randomUUID()
    const patch = (fn: (m: ChatMessage) => ChatMessage) =>
      setMessages((list) => list.map((m) => (m.id === botId ? fn(m) : m)))

    setAtBottom(true)
    setMessages((list) => [
      ...list,
      { id: crypto.randomUUID(), role: 'user', text },
      { id: botId, role: 'model', text: '' },
    ])
    setStreaming(true)
    try {
      let id = activeId
      if (!id) {
        const s = await createSession(titleFrom(text))
        id = s.id
        setActiveId(id)
        setHash(id)
        setSessions((list) => [s, ...list])
      }
      await streamReply(id, text, (full) => patch((m) => ({ ...m, text: full })), ctrl.signal)
    } catch (e) {
      if (ctrl.signal.aborted) patch((m) => (m.text ? m : { ...m, error: 'Resposta interrompida.' }))
      else patch((m) => ({ ...m, error: e instanceof Error ? e.message : 'Algo deu errado.' }))
    } finally {
      if (abortRef.current === ctrl) {
        abortRef.current = null
        setStreaming(false)
      }
      refreshSessions().catch(() => {})
    }
  }

  const remove = async (id: string) => {
    const s = sessions.find((x) => x.id === id)
    if (!confirm(`Apagar a conversa "${s?.title ?? ''}"? Não dá para desfazer.`)) return
    try {
      await deleteSession(id)
      setSessions((list) => list.filter((x) => x.id !== id))
      if (id === activeId) newChat()
    } catch (e) {
      setNotice(e instanceof Error ? e.message : 'Não foi possível apagar.')
    }
  }

  const title = sessions.find((s) => s.id === activeId)?.title ?? 'Nova conversa'
  const empty = !activeId && messages.length === 0

  return (
    <div className="flex h-dvh overflow-hidden">
      {mobileOpen && (
        <div className="fixed inset-0 z-30 bg-black/40 backdrop-blur-[1px] md:hidden" onClick={() => setMobileOpen(false)} />
      )}
      <div className={collapsed ? 'md:hidden' : 'md:flex'}>
        <Sidebar
          sessions={sessions}
          activeId={activeId}
          online={online}
          theme={theme}
          mobileOpen={mobileOpen}
          onSelect={select}
          onNew={newChat}
          onDelete={remove}
          onTheme={setTheme}
          onCloseMobile={() => setMobileOpen(false)}
          onCollapse={() => setCollapsed(true)}
        />
      </div>

      <main className="relative flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 shrink-0 items-center gap-1 border-b bg-background/80 px-2 backdrop-blur sm:px-3">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="rounded-md p-2 text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-2 md:hidden"
            aria-label="Abrir conversas"
          >
            <Menu className="size-5" />
          </button>
          {collapsed && (
            <button
              type="button"
              onClick={() => setCollapsed(false)}
              className="hidden rounded-md p-2 text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-2 md:block"
              aria-label="Mostrar barra lateral"
              title="Mostrar barra lateral"
            >
              <PanelLeftOpen className="size-[18px]" />
            </button>
          )}
          <h1 className="min-w-0 flex-1 truncate px-1 text-sm font-medium">{title}</h1>
          <span className="hidden items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-xs text-muted-foreground sm:inline-flex">
            <span className="size-1.5 rounded-full bg-primary" aria-hidden />
            gemma3:270m
          </span>
          <button
            type="button"
            onClick={newChat}
            className={`rounded-md p-2 text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-2 ${collapsed ? '' : 'md:hidden'}`}
            aria-label="Nova conversa"
            title="Nova conversa"
          >
            <SquarePen className="size-[18px]" />
          </button>
        </header>

        <div
          ref={scroller}
          onScroll={(e) => {
            const el = e.currentTarget
            setAtBottom(el.scrollHeight - el.scrollTop - el.clientHeight < 80)
          }}
          className="flex flex-1 flex-col overflow-y-auto"
        >
          {notice && (
            <p role="alert" className="mx-auto mt-4 w-full max-w-3xl px-4">
              <span className="block rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                {notice}
              </span>
            </p>
          )}
          {empty ? (
            <EmptyState onPick={send} />
          ) : loading ? (
            <div className="mx-auto w-full max-w-3xl space-y-4 px-4 py-8" aria-label="Carregando conversa">
              {[60, 85, 40].map((w) => (
                <div key={w} className="h-4 animate-pulse rounded bg-muted" style={{ width: `${w}%` }} />
              ))}
            </div>
          ) : (
            <div
              role="log"
              aria-busy={streaming}
              aria-label="Mensagens"
              className="mx-auto w-full max-w-3xl space-y-7 px-4 py-6 sm:py-8"
            >
              {messages.map((m, i) => (
                <Message key={m.id} msg={m} streaming={streaming && i === messages.length - 1} />
              ))}
            </div>
          )}
        </div>

        {!atBottom && !empty && (
          <button
            type="button"
            onClick={() => setAtBottom(true)}
            className="absolute bottom-32 left-1/2 grid size-9 -translate-x-1/2 place-items-center rounded-full border bg-card text-muted-foreground shadow-md hover:text-foreground focus-visible:outline-2"
            aria-label="Ir para o fim da conversa"
          >
            <ArrowDown className="size-4" />
          </button>
        )}

        <Composer
          streaming={streaming}
          disabled={online === false}
          onSend={send}
          onStop={stop}
          focusKey={activeId ?? 'new'}
        />
      </main>
    </div>
  )
}
