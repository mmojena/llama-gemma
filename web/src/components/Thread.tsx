import { AlertCircle, Check, Copy } from 'lucide-react'
import { useState } from 'react'
import type { ComponentProps } from 'react'
import Markdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import type { ChatMessage } from '../api'
import { Logo } from './Logo'

function CopyButton({ text, label = 'Copiar' }: { text: string; label?: string }) {
  const [done, setDone] = useState(false)
  return (
    <button
      type="button"
      onClick={async () => {
        await navigator.clipboard.writeText(text)
        setDone(true)
        setTimeout(() => setDone(false), 1500)
      }}
      className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-2"
      aria-label={done ? 'Copiado' : label}
    >
      {done ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
      {done ? 'Copiado' : label}
    </button>
  )
}

function CodeBlock(props: ComponentProps<'pre'>) {
  const code = (props.children as { props?: { children?: unknown } })?.props?.children
  return (
    <div className="overflow-hidden rounded-xl border bg-muted/60">
      <div className="flex justify-end border-b px-1.5 py-1">
        <CopyButton text={String(code ?? '').replace(/\n$/, '')} label="Copiar código" />
      </div>
      <pre className="overflow-x-auto p-4 font-mono text-[13px] leading-relaxed">{props.children}</pre>
    </div>
  )
}

const mdComponents = {
  pre: CodeBlock,
  a: (props: ComponentProps<'a'>) => <a {...props} target="_blank" rel="noopener noreferrer" />,
}

function Dots() {
  return (
    <span className="inline-flex gap-1 py-2" aria-label="Gem está escrevendo">
      {[0, 150, 300].map((d) => (
        <span
          key={d}
          className="size-1.5 animate-bounce rounded-full bg-muted-foreground/60"
          style={{ animationDelay: `${d}ms` }}
        />
      ))}
    </span>
  )
}

export function Message({ msg, streaming }: { msg: ChatMessage; streaming: boolean }) {
  if (msg.role === 'user') {
    return (
      <div className="flex justify-end">
        <div className="max-w-[85%] rounded-3xl rounded-br-lg bg-secondary px-4 py-2.5 whitespace-pre-wrap text-secondary-foreground">
          {msg.text}
        </div>
      </div>
    )
  }
  return (
    <div className="group flex gap-3 sm:gap-4">
      <div className="pt-0.5">
        <Logo />
      </div>
      <div className="min-w-0 flex-1">
        {msg.text ? (
          <div className="markdown">
            <Markdown remarkPlugins={[remarkGfm]} components={mdComponents}>
              {msg.text}
            </Markdown>
          </div>
        ) : (
          !msg.error && <Dots />
        )}
        {msg.error && (
          <p className="mt-2 flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
            <AlertCircle className="mt-0.5 size-4 shrink-0" />
            {msg.error}
          </p>
        )}
        {msg.text && !streaming && (
          <div className="mt-1.5 -ml-2 opacity-100 transition-opacity md:opacity-0 md:group-focus-within:opacity-100 md:group-hover:opacity-100">
            <CopyButton text={msg.text} />
          </div>
        )}
      </div>
    </div>
  )
}

const suggestions = [
  { title: 'Pandas-vermelhos', text: 'What do red pandas typically eat in the wild?' },
  { title: 'Leopardo-das-neves', text: 'Can you tell me an interesting fact about snow leopards?' },
  { title: 'Sapos venenosos', text: 'Why are poison dart frogs so brightly colored?' },
  { title: 'Pinguins', text: 'How do penguins stay warm in Antarctica?' },
]

export function EmptyState({ onPick }: { onPick: (text: string) => void }) {
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col items-center justify-center px-4 py-10 text-center">
      <Logo size="lg" />
      <h1 className="mt-5 text-2xl font-semibold tracking-tight sm:text-3xl">Olá! Eu sou a Gem.</h1>
      <p className="mt-2 max-w-md text-balance text-muted-foreground">
        Sua guia de zoológico movida a Gemma 3, rodando 100% no seu Mac. Pergunte sobre qualquer animal.
      </p>
      <div className="mt-8 grid w-full gap-2.5 sm:grid-cols-2">
        {suggestions.map((s) => (
          <button
            key={s.title}
            type="button"
            onClick={() => onPick(s.text)}
            className="rounded-xl border bg-card px-4 py-3 text-left shadow-xs transition-all hover:-translate-y-px hover:border-primary/40 hover:shadow-md focus-visible:outline-2"
          >
            <span className="block text-sm font-medium">{s.title}</span>
            <span className="mt-0.5 block truncate text-sm text-muted-foreground">{s.text}</span>
          </button>
        ))}
      </div>
    </div>
  )
}
