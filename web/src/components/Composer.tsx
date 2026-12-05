import { ArrowUp, Square } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

interface Props {
  streaming: boolean
  disabled: boolean
  onSend: (text: string) => void
  onStop: () => void
  focusKey: string
}

export function Composer({ streaming, disabled, onSend, onStop, focusKey }: Props) {
  const [text, setText] = useState('')
  const ref = useRef<HTMLTextAreaElement>(null)

  useEffect(() => ref.current?.focus(), [focusKey])

  // Cresce com o texto até ~8 linhas.
  useEffect(() => {
    const el = ref.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.min(el.scrollHeight, 220)}px`
  }, [text])

  const canSend = text.trim().length > 0 && !streaming && !disabled
  const submit = () => {
    if (!canSend) return
    onSend(text.trim())
    setText('')
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        submit()
      }}
      className="mx-auto w-full max-w-3xl px-3 pb-3 sm:px-4 sm:pb-4"
    >
      <div className="flex items-end gap-2 rounded-3xl border bg-card p-2 pl-4 shadow-sm transition-shadow focus-within:border-ring/50 focus-within:shadow-md focus-within:ring-4 focus-within:ring-ring/10">
        <label htmlFor="composer" className="sr-only">
          Mensagem para a Gem
        </label>
        <textarea
          id="composer"
          ref={ref}
          rows={1}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault()
              submit()
            } else if (e.key === 'Escape' && streaming) onStop()
          }}
          placeholder="Pergunte sobre qualquer animal…"
          className="max-h-[220px] min-h-10 flex-1 resize-none bg-transparent py-2 text-[15px] leading-6 outline-none placeholder:text-muted-foreground"
        />
        {streaming ? (
          <button
            type="button"
            onClick={onStop}
            aria-label="Parar resposta"
            title="Parar (Esc)"
            className="grid size-10 shrink-0 place-items-center rounded-full bg-foreground text-background transition-transform hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            <Square className="size-3.5 fill-current" />
          </button>
        ) : (
          <button
            type="submit"
            disabled={!canSend}
            aria-label="Enviar mensagem"
            title="Enviar (Enter)"
            className="grid size-10 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground transition-all hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:bg-muted disabled:text-muted-foreground"
          >
            <ArrowUp className="size-5" />
          </button>
        )}
      </div>
      <p className="mt-2 text-center text-xs text-muted-foreground">
        Gemma 3 270M roda localmente e pode errar. <span className="hidden sm:inline">Shift+Enter quebra a linha.</span>
      </p>
    </form>
  )
}
