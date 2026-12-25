import { AnimatePresence, motion } from "motion/react";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { AlertIcon, DoneIcon } from "./icons";
import { PopIcon } from "./PopIcon";

type Tone = "good" | "bad";
type Show = (text: string, tone?: Tone) => void;
const ToastContext = createContext<Show>(() => {});

export const useToast = () => useContext(ToastContext);

/** Runs a save, says `done` if given, and says so plainly if the phone refuses it. Resolves true when it worked. */
export function useSave() {
  const toast = useToast();
  return useCallback(
    async (work: () => Promise<unknown>, done?: string) => {
      try {
        await work();
        if (done) toast(done);
        return true;
      } catch (error) {
        console.error(error);
        toast(
          "That was not saved. Your phone may be out of storage. Try again.",
          "bad",
        );
        return false;
      }
    },
    [toast],
  );
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<{
    id: number;
    text: string;
    tone: Tone;
  } | null>(null);
  const show = useCallback<Show>(
    (text, tone = "good") => setToast({ id: Date.now(), text, tone }),
    [],
  );

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(
      () => setToast(null),
      toast.tone === "bad" ? 6000 : 2600,
    );
    return () => clearTimeout(timer);
  }, [toast]);

  return (
    <ToastContext value={show}>
      {children}
      <div
        role="status"
        className="pointer-events-none fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+210px)] z-[60] flex justify-center px-4"
      >
        <AnimatePresence>
          {toast && (
            <motion.div
              key={toast.id}
              initial={{ y: 30, opacity: 0, scale: 0.9 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={{ y: 20, opacity: 0, transition: { duration: 0.15 } }}
              transition={{ type: "spring", stiffness: 480, damping: 26 }}
              className="absolute flex max-w-[calc(100%-2rem)] items-center gap-2.5 rounded-2xl bg-ink px-4 py-3 font-semibold text-page shadow-soft"
            >
              <PopIcon
                icon={toast.tone === "good" ? DoneIcon : AlertIcon}
                delay={0.12}
                size={20}
              />
              {toast.text}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </ToastContext>
  );
}
