import { Dialog } from "radix-ui";
import type { ReactNode } from "react";
import { CloseIcon, DeleteIcon } from "./icons";
import { useKeyboard } from "./useKeyboard";

interface SheetProps {
  open: boolean;
  onClose: () => void;
  /** Fills exactly the part of the screen above the keyboard while one is open. The content must fit itself to that. */
  aboveKeyboard?: boolean;
  children: ReactNode;
}

export function Sheet({
  open,
  onClose,
  aboveKeyboard = false,
  children,
}: SheetProps) {
  const area = useKeyboard(open && aboveKeyboard);
  return (
    <Dialog.Root open={open} onOpenChange={(next) => !next && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-black/55 data-[state=closed]:animate-fade-out data-[state=open]:animate-fade-in" />
        <Dialog.Content
          aria-describedby={undefined}
          onInteractOutside={(e) => e.preventDefault()}
          onOpenAutoFocus={(e) => {
            e.preventDefault();
            document
              .querySelector<HTMLElement>("#amount, #tell-yuki")
              ?.focus({ preventScroll: true });
          }}
          style={
            area
              ? {
                  top: area.top,
                  bottom: "auto",
                  height: area.height,
                  maxHeight: "none",
                  paddingTop: 8,
                  paddingBottom: 8,
                }
              : undefined
          }
          className="fixed inset-x-0 bottom-0 z-40 mx-auto max-h-[96dvh] max-w-md overflow-y-auto rounded-t-[32px] bg-card px-5 pt-4 pb-[calc(env(safe-area-inset-bottom)+16px)] outline-none data-[state=closed]:animate-sheet-out data-[state=open]:animate-sheet-in"
        >
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export function SheetHeader({
  title,
  onDelete,
  deleteLabel,
}: {
  title: string;
  onDelete?: () => void;
  deleteLabel?: string;
}) {
  return (
    <div className="flex items-center justify-between">
      <Dialog.Close
        aria-label="Close"
        className="grid size-11 place-items-center rounded-full bg-well"
      >
        <CloseIcon size={20} />
      </Dialog.Close>
      <Dialog.Title className="text-lg font-bold">{title}</Dialog.Title>
      {onDelete ? (
        <button
          type="button"
          aria-label={deleteLabel}
          onClick={onDelete}
          className="grid size-11 place-items-center rounded-full bg-bad-tint text-bad"
        >
          <DeleteIcon size={20} />
        </button>
      ) : (
        <span className="size-11" />
      )}
    </div>
  );
}
