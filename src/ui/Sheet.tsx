import { Trash2, X } from 'lucide-react'
import { Dialog } from 'radix-ui'
import type { ReactNode } from 'react'

export function Sheet({ open, onClose, children }: { open: boolean; onClose: () => void; children: ReactNode }) {
  return (
    <Dialog.Root open={open} onOpenChange={(next) => !next && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-black/55 data-[state=closed]:animate-fade-out data-[state=open]:animate-fade-in" />
        <Dialog.Content
          aria-describedby={undefined}
          onInteractOutside={(e) => e.preventDefault()}
          onOpenAutoFocus={(e) => {
            const amount = document.getElementById('amount')
            if (!amount) return
            e.preventDefault()
            amount.focus()
          }}
          className="fixed inset-x-0 bottom-0 z-40 mx-auto max-h-[96dvh] max-w-md overflow-y-auto rounded-t-[32px] bg-card px-5 pt-4 pb-[calc(env(safe-area-inset-bottom)+16px)] outline-none data-[state=closed]:animate-sheet-out data-[state=open]:animate-sheet-in"
        >
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

export function SheetHeader({ title, onDelete, deleteLabel }: { title: string; onDelete?: () => void; deleteLabel?: string }) {
  return (
    <div className="flex items-center justify-between">
      <Dialog.Close aria-label="Close" className="grid size-11 place-items-center rounded-full bg-well">
        <X size={20} />
      </Dialog.Close>
      <Dialog.Title className="text-lg font-bold">{title}</Dialog.Title>
      {onDelete ? (
        <button type="button" aria-label={deleteLabel} onClick={onDelete} className="grid size-11 place-items-center rounded-full bg-bad-tint text-bad">
          <Trash2 size={20} />
        </button>
      ) : (
        <span className="size-11" />
      )}
    </div>
  )
}
