import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { useRegisterSW } from "virtual:pwa-register/react";
import { NewIcon } from "./icons";
import { opened } from "./opening";
import { PopIcon } from "./PopIcon";
import { useToast } from "./Toast";

const HOUR_MS = 3_600_000;

/** Finds new versions and offers them on top of whatever is open, the lock screen included. */
export function UpdatePopup() {
  const toast = useToast();
  const registration = useRef<ServiceWorkerRegistration>(undefined);
  const [later, setLater] = useState(false);
  const {
    needRefresh: [ready, setReady],
    updateServiceWorker,
  } = useRegisterSW({
    // It shows only briefly, so not while the opening animation covers it.
    onOfflineReady: () => void opened.then(() => toast("Ready to use offline")),
    onRegisteredSW: (_, found) => {
      registration.current = found;
    },
  });

  // Browsers only look when an app starts, but one on the home screen stays open in the background for days.
  useEffect(() => {
    const look = () => {
      if (document.visibilityState === "hidden") return;
      setLater(false);
      if (registration.current?.waiting) setReady(true);
      registration.current?.update().catch(() => {}); // offline, so the next look will do
    };
    const timer = setInterval(look, HOUR_MS);
    document.addEventListener("visibilitychange", look);
    window.addEventListener("pageshow", look);
    window.addEventListener("online", look);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", look);
      window.removeEventListener("pageshow", look);
      window.removeEventListener("online", look);
    };
  }, [setReady]);

  const update = () => {
    const waiting = registration.current?.waiting;
    if (!waiting) return location.reload(); // already switched on from another tab
    // On the first visit the page is not yet controlled, so nothing else would reload it.
    waiting.addEventListener("statechange", () => {
      if (waiting.state === "activated") location.reload();
    });
    void updateServiceWorker();
  };

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 top-[calc(env(safe-area-inset-top)+12px)] z-[70] flex justify-center px-4"
    >
      <AnimatePresence>
        {ready && !later && (
          <motion.div
            initial={{ y: -80, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -80, opacity: 0, transition: { duration: 0.15 } }}
            transition={{ type: "spring", stiffness: 420, damping: 28 }}
            // An open form or Settings would take a tap here as one outside it, and close.
            onPointerDown={(event) => event.stopPropagation()}
            className="pointer-events-auto w-full max-w-md rounded-[26px] border border-line bg-card p-4 shadow-soft"
          >
            <div className="flex items-center gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-tint text-accent">
                <PopIcon icon={NewIcon} size={20} delay={0.1} />
              </span>
              <div className="min-w-0">
                <p className="font-bold">A new version is ready</p>
                <p className="text-sm text-soft">
                  Your records stay as they are.
                </p>
              </div>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setLater(true)}
                className="h-12 rounded-full bg-well font-bold"
              >
                Later
              </button>
              <button
                type="button"
                onClick={update}
                className="h-12 rounded-full bg-collar font-bold text-collar-ink"
              >
                Update
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
