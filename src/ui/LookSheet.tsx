import { Check } from 'lucide-react'
import { RadioGroup } from 'radix-ui'
import type { ReactNode } from 'react'
import { HOODIES, MODES, PATTERNS, THEMES } from './look'
import { Mascot } from './Mascot'
import { PopIcon } from './PopIcon'
import { SheetHeader } from './Sheet'
import { setLook, useLook } from './useLook'

export function LookPicker() {
  const look = useLook()
  return (
    <div>
      <SheetHeader title="Design" />
      <div className={`mt-3 flex justify-center rounded-[26px] bg-collar pt-3 pattern-${look.pattern}`}>
        <Mascot mood="happy" className="w-32 [&_svg]:block [&_svg]:overflow-visible" />
      </div>

      <Choices title="Color" value={look.theme} onChange={(theme) => setLook({ theme })} columns="grid-cols-3">
        {Object.entries(THEMES).map(([id, t]) => <Swatch key={id} value={id} label={t.label} color={t.main} ink={t.ink} on={look.theme === id} />)}
      </Choices>
      <Choices title="Yuki's hoodie" value={look.hoodie} onChange={(hoodie) => setLook({ hoodie })} columns="grid-cols-3">
        {Object.entries(HOODIES).map(([id, h]) => (
          <Swatch key={id} value={id} label={h.label} color={h.bottom} ink={id === 'black' ? '#ffffff' : '#1d1b26'} on={look.hoodie === id} />
        ))}
      </Choices>
      <Choices title="Pattern behind Yuki" value={look.pattern} onChange={(pattern) => setLook({ pattern })} columns="grid-cols-4">
        {Object.entries(PATTERNS).map(([id, label]) => <TextChoice key={id} value={id} label={label} />)}
      </Choices>
      <Choices title="Light or dark" value={look.mode} onChange={(mode) => setLook({ mode })} columns="grid-cols-3">
        {Object.entries(MODES).map(([id, label]) => <TextChoice key={id} value={id} label={label} />)}
      </Choices>
      <p className="mt-4 text-center text-sm text-soft">Changes are saved as you tap.</p>
    </div>
  )
}

interface ChoicesProps<T extends string> {
  title: string
  value: T
  onChange: (value: T) => void
  columns: string
  children: ReactNode
}

function Choices<T extends string>({ title, value, onChange, columns, children }: ChoicesProps<T>) {
  return (
    <section className="mt-5">
      <h3 className="mb-2 font-bold">{title}</h3>
      <RadioGroup.Root value={value} onValueChange={(next) => onChange(next as T)} aria-label={title} className={`grid gap-2 ${columns}`}>
        {children}
      </RadioGroup.Root>
    </section>
  )
}

function Swatch({ value, label, color, ink, on }: { value: string; label: string; color: string; ink: string; on: boolean }) {
  return (
    <RadioGroup.Item value={value} className="flex h-12 items-center gap-2 rounded-2xl border-2 border-transparent bg-well px-2 text-sm font-semibold data-[state=checked]:border-accent">
      <span className="grid size-8 shrink-0 place-items-center rounded-full" style={{ background: color, color: ink }}>
        {on && <PopIcon icon={Check} size={18} strokeWidth={3} />}
      </span>
      {label}
    </RadioGroup.Item>
  )
}

function TextChoice({ value, label }: { value: string; label: string }) {
  return (
    <RadioGroup.Item value={value} className="h-12 rounded-2xl bg-well px-1 text-sm font-semibold data-[state=checked]:bg-collar data-[state=checked]:text-collar-ink">
      {label}
    </RadioGroup.Item>
  )
}
