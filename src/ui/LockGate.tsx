import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { ScanIcon } from "./icons";
import {
  AWAY_MS,
  biometricsAreOn,
  biometricsName,
  checkBiometrics,
  checkPin,
  lockIsOn,
  waitSeconds,
} from "./lock";
import { Mascot } from "./Mascot";
import { appReady, opened } from "./opening";
import { lastWorn, OutfitContext } from "./outfit";
import { PinPad } from "./PinPad";
import { PopIcon } from "./PopIcon";

/** Shows the app only when it is unlocked. Nothing behind the lock is rendered. */
export function LockGate({ children }: { children: ReactNode }) {
  const [locked, setLocked] = useState(lockIsOn);
  const unlock = useCallback(() => setLocked(false), []);

  useEffect(() => {
    let leftAt: number | null = null;
    const change = () => {
      if (document.visibilityState === "hidden") leftAt = Date.now();
      else {
        if (leftAt !== null && Date.now() - leftAt >= AWAY_MS && lockIsOn())
          setLocked(true);
        leftAt = null;
      }
    };
    document.addEventListener("visibilitychange", change);
    return () => document.removeEventListener("visibilitychange", change);
  }, []);

  return locked ? <LockScreen onUnlock={unlock} /> : children;
}

function LockScreen({ onUnlock }: { onUnlock: () => void }) {
  const [message, setMessage] = useState("");
  const [wait, setWait] = useState(waitSeconds);
  const [help, setHelp] = useState(false);
  const [biometrics] = useState(biometricsAreOn);
  const [outfit] = useState(lastWorn);
  const asking = useRef(false);

  const scan = useCallback(
    async (quiet: boolean) => {
      if (asking.current) return;
      asking.current = true;
      const passed = await checkBiometrics();
      asking.current = false;
      if (passed) onUnlock();
      else if (!quiet)
        setMessage("That didn't work. Try again or use your PIN.");
    },
    [onUnlock],
  );

  useEffect(appReady, []);

  // Some phones only allow this after a tap. If so, the button is still there.
  useEffect(() => {
    if (!biometrics) return;
    let gone = false;
    void opened.then(() => {
      if (!gone) void scan(true);
    });
    return () => {
      gone = true;
    };
  }, [biometrics, scan]);

  useEffect(() => {
    if (wait === 0) return;
    const timer = setInterval(() => setWait(waitSeconds()), 500);
    return () => clearInterval(timer);
  }, [wait]);

  const tryPin = async (pin: string) => {
    if (await checkPin(pin)) return onUnlock();
    setWait(waitSeconds());
    setMessage("Wrong PIN. Try again.");
  };

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center px-5 pt-[calc(env(safe-area-inset-top)+16px)] pb-[calc(env(safe-area-inset-bottom)+16px)] text-center">
      <OutfitContext value={outfit}>
        <Mascot
          mood="alert"
          className="w-28 [&_svg]:block [&_svg]:overflow-visible"
        />
      </OutfitContext>
      <h1 className="mt-4 text-2xl font-bold">Yuki is keeping this locked</h1>
      <p
        role="status"
        className={`mt-1 mb-5 min-h-6 ${message || wait ? "font-semibold text-bad" : "text-soft"}`}
      >
        {wait > 0
          ? `Too many wrong tries. Wait ${wait} second${wait === 1 ? "" : "s"}.`
          : message || "Enter your PIN"}
      </p>
      <PinPad onPin={tryPin} disabled={wait > 0} />
      {biometrics && (
        <button
          type="button"
          onClick={() => void scan(false)}
          className="mt-5 flex h-13 w-full max-w-72 items-center justify-center gap-2 rounded-full bg-collar px-4 font-bold text-collar-ink"
        >
          <PopIcon icon={ScanIcon} size={22} /> Use {biometricsName}
        </button>
      )}
      <button
        type="button"
        aria-expanded={help}
        onClick={() => setHelp(!help)}
        className="mt-2 h-11 px-4 font-bold text-accent"
      >
        Forgot your PIN?
      </button>
      {help && (
        <p className="max-w-80 text-sm text-soft">
          The PIN can't be reset.
          {biometrics && ` You can still get in with ${biometricsName}.`}{" "}
          Otherwise, clear this app's data in your phone or browser settings,
          then import your last backup. Records that aren't in a backup will be
          lost.
        </p>
      )}
    </main>
  );
}
