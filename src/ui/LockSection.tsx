import { Dialog } from "radix-ui";
import { useEffect, useState } from "react";
import { CloseIcon, KeyIcon, LockIcon, ScanIcon } from "./icons";
import {
  addBiometrics,
  biometricsAreOn,
  biometricsArePossible,
  biometricsName,
  checkPin,
  lockIsOn,
  lockIsPossible,
  removeBiometrics,
  setPin,
  turnOffLock,
  waitSeconds,
} from "./lock";
import { PinPad } from "./PinPad";
import { PopIcon } from "./PopIcon";
import { Section } from "./Section";
import { useToast } from "./Toast";

type Stage = "current" | "new" | "repeat" | "biometrics" | "off";

const TITLES: Record<Stage, string> = {
  current: "Enter your current PIN",
  new: "Choose a 6-digit PIN",
  repeat: "Enter it again",
  biometrics: "Unlock faster?",
  off: "Enter your PIN to turn off the lock",
};

export function LockSection() {
  const [on, setOn] = useState(lockIsOn);
  const [scan, setScan] = useState(biometricsAreOn);
  const [canScan, setCanScan] = useState(false);
  const [stage, setStage] = useState<Stage | null>(null);
  const [first, setFirst] = useState("");
  const [message, setMessage] = useState("");
  const toast = useToast();

  useEffect(() => {
    void biometricsArePossible().then(setCanScan);
  }, []);

  const show = (next: Stage | null, text = "") => {
    setStage(next);
    setMessage(text);
  };

  const enter = async (pin: string) => {
    if (stage === "new") {
      setFirst(pin);
      return show("repeat");
    }
    if (stage === "repeat") {
      if (pin !== first) return show("new", "Those didn't match. Start again.");
      try {
        await setPin(pin);
      } catch {
        toast(
          on
            ? "The new PIN could not be saved. Your old one still works."
            : "The lock could not be saved on this phone.",
          "bad",
        );
        return show(null);
      }
      setFirst("");
      if (on) {
        toast("PIN changed");
        return show(null);
      }
      setOn(true);
      setScan(false);
      toast("App lock is on");
      return show(canScan ? "biometrics" : null);
    }
    if (!(await checkPin(pin))) {
      const wait = waitSeconds();
      return setMessage(
        wait > 0
          ? `Too many wrong tries. Wait ${wait} seconds.`
          : "Wrong PIN. Try again.",
      );
    }
    if (stage === "current") return show("new");
    turnOffLock();
    setOn(false);
    setScan(false);
    toast("App lock is off");
    show(null);
  };

  const allowScan = async () => {
    try {
      await addBiometrics();
      setScan(true);
      toast("Done. You can unlock without the PIN");
    } catch {
      toast("That wasn't set up. Your PIN still works.", "bad");
    }
    show(null);
  };

  const button =
    "mt-3 flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-tint px-4 py-2 leading-tight font-bold text-accent";
  return (
    <Section icon={LockIcon} title="App lock">
      {!lockIsPossible() ? (
        <p className="text-sm text-soft">
          This browser can't lock the app here. Open it from its secure (https)
          address.
        </p>
      ) : on ? (
        <>
          <p className="text-sm text-soft">
            On. The app locks when you open it and after 2 minutes away.
          </p>
          {canScan && !scan && (
            <button
              type="button"
              onClick={() => void allowScan()}
              className={button}
            >
              <PopIcon icon={ScanIcon} size={20} /> Use {biometricsName}
            </button>
          )}
          {scan && (
            <button
              type="button"
              onClick={() => {
                removeBiometrics();
                setScan(false);
                toast("Only your PIN unlocks the app now");
              }}
              className={button}
            >
              Stop using {biometricsName}
            </button>
          )}
          <button
            type="button"
            onClick={() => show("current")}
            className={button}
          >
            <PopIcon icon={KeyIcon} size={20} /> Change PIN
          </button>
          <button
            type="button"
            onClick={() => show("off")}
            className="mt-2 h-11 w-full font-bold text-bad"
          >
            Turn off
          </button>
        </>
      ) : (
        <>
          <p className="text-sm text-soft">
            Ask for a PIN{canScan && `, ${biometricsName}`} before showing your
            money. A forgotten PIN can't be reset, so make a backup first.
          </p>
          <button type="button" onClick={() => show("new")} className={button}>
            <PopIcon icon={LockIcon} size={20} /> Turn on
          </button>
        </>
      )}

      <Dialog.Root
        open={stage !== null}
        onOpenChange={(open) => !open && show(null)}
      >
        <Dialog.Portal>
          <Dialog.Content
            aria-describedby={undefined}
            className="fixed inset-0 z-50 overflow-y-auto bg-page outline-none data-[state=closed]:animate-fade-out data-[state=open]:animate-fade-in"
          >
            <div className="mx-auto flex min-h-dvh max-w-md flex-col px-5 pt-[calc(env(safe-area-inset-top)+16px)] pb-[calc(env(safe-area-inset-bottom)+16px)]">
              <Dialog.Close
                aria-label="Close"
                className="grid size-11 place-items-center rounded-full bg-card"
              >
                <CloseIcon size={20} />
              </Dialog.Close>
              <div className="flex flex-1 flex-col items-center justify-center text-center">
                <Dialog.Title className="text-2xl font-bold">
                  {on && stage === "new"
                    ? "Choose a new 6-digit PIN"
                    : TITLES[stage ?? "new"]}
                </Dialog.Title>
                {stage === "biometrics" ? (
                  <>
                    <span className="mt-6 grid size-28 place-items-center rounded-[32px] bg-tint text-accent">
                      <PopIcon icon={ScanIcon} size={60} />
                    </span>
                    <p className="mt-6 max-w-72 text-soft">
                      Use {biometricsName} to open the app. Your PIN stays as a
                      backup. Your phone will ask to save a passkey named "Yuki
                      app lock".
                    </p>
                    <button
                      type="button"
                      onClick={() => void allowScan()}
                      className="mt-6 h-14 w-full rounded-full bg-collar font-display text-lg font-bold text-collar-ink"
                    >
                      Set it up
                    </button>
                    <button
                      type="button"
                      onClick={() => show(null)}
                      className="mt-1 h-11 w-full font-bold text-accent"
                    >
                      Just use my PIN
                    </button>
                  </>
                ) : (
                  <>
                    <p
                      role="status"
                      className="mt-1 mb-5 min-h-6 font-semibold text-bad"
                    >
                      {message}
                    </p>
                    <PinPad key={stage} onPin={enter} />
                  </>
                )}
              </div>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </Section>
  );
}
