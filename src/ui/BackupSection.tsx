import { DatabaseBackup, Download, Share2, ShieldAlert, ShieldCheck, Upload } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { MAX_BACKUP_BYTES, createBackup, parseBackup } from '../core/backup'
import { toLocalDate } from '../core/dates'
import type { AppData } from '../core/types'
import { getSnapshot, replaceAll } from '../db'
import { Confirm } from './Confirm'
import { Section } from './Section'
import { useSave, useToast } from './Toast'

const count = ({ expenses, incomes }: AppData) =>
  `${expenses.length} expense${expenses.length === 1 ? '' : 's'} and ${incomes.length} money ${incomes.length === 1 ? 'entry' : 'entries'}`

async function backupFile(): Promise<File> {
  const now = new Date()
  return new File([createBackup(await getSnapshot(), now)], `budget-backup-${toLocalDate(now)}.json`, { type: 'application/json' })
}

function download(file: File) {
  const url = URL.createObjectURL(file)
  const link = Object.assign(document.createElement('a'), { href: url, download: file.name })
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
}

const canShareFiles = () => {
  try {
    return navigator.canShare?.({ files: [new File(['{}'], 'backup.json', { type: 'application/json' })] }) ?? false
  } catch {
    return false
  }
}

export function BackupSection({ data }: { data: AppData }) {
  const [errors, setErrors] = useState<string[]>([])
  const [pending, setPending] = useState<AppData | null>(null)
  const [isProtected, setProtected] = useState<boolean | null>(null)
  const [shareable] = useState(canShareFiles)
  const picker = useRef<HTMLInputElement>(null)
  const toast = useToast()
  const save = useSave()

  useEffect(() => {
    void navigator.storage?.persisted?.().then(setProtected)
  }, [data])

  const choose = async (file: File | undefined) => {
    if (picker.current) picker.current.value = '' // lets the same file be chosen again
    if (!file) return
    setErrors([])
    if (file.size > MAX_BACKUP_BYTES) return setErrors(['This file is too large to be a backup from this app.'])
    try {
      const result = parseBackup(await file.text())
      if (result.ok) setPending(result.data)
      else setErrors(result.errors)
    } catch {
      setErrors(['This file could not be opened.'])
    }
  }

  const exportFile = async (send: (file: File) => void | Promise<void>) => {
    try {
      await send(await backupFile())
    } catch (error) {
      if ((error as Error).name !== 'AbortError') toast('The backup could not be created. Try again.', 'bad')
    }
  }

  const button = 'flex h-12 items-center justify-center gap-2 rounded-2xl bg-tint font-bold text-accent'
  return (
    <Section icon={DatabaseBackup} title="Backup">
      <p className="flex gap-2 text-sm text-soft">
        {isProtected ? <ShieldCheck size={20} className="shrink-0 text-good" /> : <ShieldAlert size={20} className="shrink-0 text-accent" />}
        <span>
          Your records exist only on this phone. Clearing browser data or removing the app erases them, so export a backup often.
          {isProtected === false && ' Your browser may also clear them if the phone runs low on space.'}
        </span>
      </p>
      {isProtected === false && navigator.storage?.persist && (
        <button
          type="button"
          className={`${button} mt-3 w-full`}
          onClick={async () => {
            const granted = await navigator.storage.persist()
            setProtected(granted)
            toast(granted ? 'Your records are protected from automatic clean-up' : 'Your browser said no for now. Installing the app usually helps.', granted ? 'good' : 'bad')
          }}
        >
          <ShieldCheck size={20} /> Ask the browser to keep my data
        </button>
      )}
      <div className="mt-3 grid grid-cols-2 gap-2">
        <button type="button" className={button} onClick={() => exportFile((file) => { download(file); toast('Backup exported') })}>
          <Download size={20} /> Export
        </button>
        <button type="button" className={button} onClick={() => picker.current?.click()}>
          <Upload size={20} /> Import
        </button>
        {shareable && (
          <button type="button" className={`${button} col-span-2`} onClick={() => exportFile((file) => navigator.share({ files: [file] }))}>
            <Share2 size={20} /> Share a backup
          </button>
        )}
      </div>
      <p className="mt-2 text-sm text-soft">A backup file is not encrypted. Anyone who has it can read your expenses.</p>
      <input ref={picker} type="file" accept=".json,application/json" aria-label="Backup file" className="hidden" onChange={(e) => void choose(e.target.files?.[0])} />
      {errors.length > 0 && (
        <div role="alert" className="mt-3 rounded-2xl bg-bad-tint p-4 text-bad">
          <p className="font-bold">Nothing was imported. Your records are unchanged.</p>
          <ul className="mt-1 list-disc pl-5 text-sm">
            {errors.slice(0, 5).map((e) => <li key={e}>{e}</li>)}
            {errors.length > 5 && <li>And {errors.length - 5} more problems.</li>}
          </ul>
        </div>
      )}
      <Confirm
        open={pending !== null}
        title="Replace all your records?"
        action="Replace"
        onCancel={() => setPending(null)}
        onConfirm={() => {
          if (pending) void save(() => replaceAll(pending), 'Backup imported')
          setPending(null)
        }}
      >
        <p>The backup has {pending && count(pending)}.</p>
        <p className="mt-2">It will replace the {count(data)} on this phone, along with your bills and savings. You can't undo this.</p>
      </Confirm>
    </Section>
  )
}
