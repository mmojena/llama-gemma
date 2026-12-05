import { Monitor, Moon, PanelLeftClose, SquarePen, Sun, Trash2, X } from 'lucide-react'
import type { SessionSummary } from '../api'
import type { Theme } from '../theme'
import { Logo } from './Logo'

interface Props {
  sessions: SessionSummary[]
  activeId: string | null
  online: boolean | null
  theme: Theme
  mobileOpen: boolean
  onSelect: (id: string) => void
  onNew: () => void
  onDelete: (id: string) => void
  onTheme: (t: Theme) => void
  onCloseMobile: () => void
  onCollapse: () => void
}

const DAY = 86_400_000

function group(sessions: SessionSummary[]) {
  const today = new Date().setHours(0, 0, 0, 0)
  const buckets: [string, SessionSummary[]][] = [
    ['Hoje', []],
    ['Ontem', []],
    ['Últimos 7 dias', []],
    ['Mais antigas', []],
  ]
  for (const s of sessions) {
    const i = s.updatedAt >= today ? 0 : s.updatedAt >= today - DAY ? 1 : s.updatedAt >= today - 7 * DAY ? 2 : 3
    buckets[i][1].push(s)
  }
  return buckets.filter(([, items]) => items.length)
}

const themes: { value: Theme; label: string; Icon: typeof Sun }[] = [
  { value: 'light', label: 'Claro', Icon: Sun },
  { value: 'dark', label: 'Escuro', Icon: Moon },
  { value: 'system', label: 'Sistema', Icon: Monitor },
]

export function Sidebar(p: Props) {
  return (
    <aside
      aria-label="Conversas"
      className={`fixed inset-y-0 left-0 z-40 flex w-[280px] flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground transition-transform duration-200 md:static md:translate-x-0 ${
        p.mobileOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full'
      }`}
    >
      <div className="flex items-center gap-2.5 px-4 pt-4 pb-3">
        <Logo />
        <div className="min-w-0 flex-1 leading-tight">
          <p className="font-semibold tracking-tight">Gem</p>
          <p className="truncate text-xs text-muted-foreground">Gemma 3 · rodando no seu Mac</p>
        </div>
        <button
          type="button"
          onClick={p.onCloseMobile}
          className="rounded-md p-1.5 text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:outline-2 md:hidden"
          aria-label="Fechar menu"
        >
          <X className="size-5" />
        </button>
        <button
          type="button"
          onClick={p.onCollapse}
          className="hidden rounded-md p-1.5 text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:outline-2 md:block"
          aria-label="Recolher barra lateral"
          title="Recolher barra lateral"
        >
          <PanelLeftClose className="size-[18px]" />
        </button>
      </div>

      <div className="px-3">
        <button
          type="button"
          onClick={p.onNew}
          className="flex w-full items-center gap-2 rounded-lg border border-sidebar-border bg-card px-3 py-2 text-sm font-medium shadow-xs transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:outline-2"
        >
          <SquarePen className="size-4" />
          Nova conversa
          <kbd className="ml-auto hidden font-mono text-[11px] text-muted-foreground sm:inline">⇧⌘O</kbd>
        </button>
      </div>

      <nav className="mt-3 flex-1 overflow-y-auto px-3 pb-3">
        {p.sessions.length === 0 ? (
          <p className="px-2 py-6 text-center text-sm text-muted-foreground">Suas conversas aparecem aqui.</p>
        ) : (
          group(p.sessions).map(([label, items]) => (
            <section key={label} className="mb-3">
              <h2 className="px-2 pt-2 pb-1 text-xs font-medium text-muted-foreground">{label}</h2>
              <ul className="space-y-0.5">
                {items.map((s) => {
                  const active = s.id === p.activeId
                  return (
                    <li key={s.id} className="group relative">
                      <button
                        type="button"
                        onClick={() => p.onSelect(s.id)}
                        aria-current={active ? 'page' : undefined}
                        className={`w-full truncate rounded-lg py-2 pr-9 pl-2.5 text-left text-sm transition-colors focus-visible:outline-2 ${
                          active
                            ? 'bg-sidebar-accent font-medium text-sidebar-accent-foreground'
                            : 'hover:bg-sidebar-accent/60'
                        }`}
                      >
                        {s.title}
                      </button>
                      <button
                        type="button"
                        onClick={() => p.onDelete(s.id)}
                        aria-label={`Apagar conversa "${s.title}"`}
                        title="Apagar conversa"
                        className="absolute top-1/2 right-1 -translate-y-1/2 rounded-md p-1.5 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 hover:text-destructive focus-visible:opacity-100 focus-visible:outline-2 max-md:opacity-100"
                      >
                        <Trash2 className="size-4" />
                      </button>
                    </li>
                  )
                })}
              </ul>
            </section>
          ))
        )}
      </nav>

      <div className="space-y-3 border-t border-sidebar-border px-3 py-3">
        <div role="radiogroup" aria-label="Tema" className="grid grid-cols-3 gap-1 rounded-lg bg-muted p-1">
          {themes.map(({ value, label, Icon }) => (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={p.theme === value}
              onClick={() => p.onTheme(value)}
              className={`flex items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-medium transition-colors focus-visible:outline-2 ${
                p.theme === value ? 'bg-card text-foreground shadow-xs' : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <Icon className="size-3.5" />
              {label}
            </button>
          ))}
        </div>
        <p className="flex items-center gap-2 px-1 text-xs text-muted-foreground" role="status">
          <span
            className={`size-2 rounded-full ${
              p.online === null ? 'bg-muted-foreground/40' : p.online ? 'bg-success' : 'bg-destructive'
            }`}
            aria-hidden
          />
          {p.online === null ? 'Verificando agente…' : p.online ? 'Agente online · localhost:8080' : 'Agente offline — rode ./start.sh'}
        </p>
      </div>
    </aside>
  )
}
