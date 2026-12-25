import { AlertDialog } from "radix-ui";
import { useEffect, useRef, useState } from "react";
import { useRegisterSW } from "virtual:pwa-register/react";
import logo from "../../scripts/logo.svg?raw";
import { opened } from "./opening";
import { openingArt } from "./openingArt";
import { useToast } from "./Toast";

const HOUR_MS = 3_600_000;
/** If the new version has not taken over by then, reloading offers it again. */
const STUCK_MS = 10_000;

/** Yuki and the paws from the logo. The message itself is the wallet. */
const PEEK = {
  __html: openingArt(logo, { id: "peek", edge: 331, view: "62 20 410 340" }),
};

/** Finds new versions and offers them on top of whatever is open, the lock screen included. It looks like the logo: Yuki peeks over a
 *  wallet, and its strap is the button (see .update-wallet in index.css). */
export function UpdatePopup() {
  const toast = useToast();
  const registration = useRef<ServiceWorkerRegistration>(undefined);
  const [later, setLater] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [appShows, setAppShows] = useState(false);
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

  useEffect(() => {
    void opened.then(() => setAppShows(true));
  }, []);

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
    if (updating) return;
    setUpdating(true);
    setTimeout(() => location.reload(), STUCK_MS);
    const waiting = registration.current?.waiting;
    if (!waiting) return location.reload(); // already switched on from another tab
    // On the first visit the page is not yet controlled, so nothing else would reload it.
    waiting.addEventListener("statechange", () => {
      if (waiting.state === "activated") location.reload();
    });
    void updateServiceWorker();
  };

  return (
    <AlertDialog.Root
      open={ready && !later && appShows}
      onOpenChange={(open) => {
        if (!open && !updating) setLater(true);
      }}
    >
      <AlertDialog.Portal>
        <AlertDialog.Overlay className="fixed inset-0 z-[70] bg-black/55 data-[state=closed]:animate-fade-out data-[state=open]:animate-fade-in" />
        <AlertDialog.Content
          // Focus goes to the message, not to a button, so nothing looks chosen already.
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            (event.currentTarget as HTMLElement).focus();
          }}
          className="update-wallet fixed inset-x-3.5 bottom-[calc(env(safe-area-inset-bottom)+22px)] z-[70] mx-auto max-w-[420px] outline-none"
        >
          <div className="update-wallet-body">
            <AlertDialog.Title className="pr-5 text-[22px] leading-tight font-bold">
              A new version is ready
            </AlertDialog.Title>
            <AlertDialog.Description className="mt-1 pr-5 leading-snug font-semibold text-balance">
              It takes a few seconds. Your records stay as they are.
            </AlertDialog.Description>
            <div className="mt-4.5 flex items-center justify-between">
              <AlertDialog.Cancel
                className={`-ml-4.5 h-13 px-4.5 text-[17px] font-bold ${updating ? "invisible" : ""}`}
              >
                Later
              </AlertDialog.Cancel>
              <button
                type="button"
                aria-disabled={updating}
                onClick={update}
                className="update-strap"
              >
                <span aria-hidden />
                {updating ? "Updating…" : "Update"}
              </button>
            </div>
          </div>
          <div
            aria-hidden
            className="update-peek"
            dangerouslySetInnerHTML={PEEK}
          />
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
