import { Dialog } from "radix-ui";
import { useEffect, useState, type ReactNode } from "react";
import type { Wallet } from "../core/types";
import { CloseIcon, InfoIcon } from "./icons";
import { PopIcon } from "./PopIcon";
import { WalletBadge } from "./wallets";

const MADE_WITH = [
  ["Figtree and Gabarito", "the letters"],
  ["Lucide", "most of the icons"],
  ["React, Radix and Tailwind CSS", "the screens"],
  ["Motion", "the movement"],
  ["Dexie", "keeping your records on this phone"],
  ["Workbox", "opening without internet"],
];

/** The company that each app's own terms name. */
const LOGOS_FROM: [Wallet, string][] = [
  ["GCash", "G-Xchange, Inc."],
  ["Maya", "Maya Philippines, Inc."],
  ["GoTyme", "GoTyme Bank Corporation"],
];

/** A button that opens who made the parts of the app, and their licenses. */
export function Credits() {
  return (
    <Dialog.Root>
      <Dialog.Trigger className="flex h-12 w-full items-center justify-center gap-2 rounded-full font-semibold text-soft">
        <PopIcon icon={InfoIcon} size={20} /> Credits
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Content
          aria-describedby={undefined}
          className="fixed inset-0 z-40 overflow-y-auto bg-page outline-none data-[state=closed]:animate-fade-out data-[state=open]:animate-fade-in"
        >
          <div className="mx-auto max-w-md space-y-4 px-4 pt-[calc(env(safe-area-inset-top)+20px)] pb-[calc(env(safe-area-inset-bottom)+24px)]">
            <div className="flex items-center justify-between">
              <Dialog.Title className="px-1 text-[28px] font-bold">
                Credits
              </Dialog.Title>
              <Dialog.Close
                aria-label="Close"
                className="grid size-11 place-items-center rounded-full bg-card shadow-soft"
              >
                <CloseIcon size={20} />
              </Dialog.Close>
            </div>
            <Card title="Made with">
              <ul className="space-y-2">
                {MADE_WITH.map(([name, use]) => (
                  <li key={name}>
                    <span className="block font-semibold">{name}</span>
                    <span className="block text-sm text-soft">For {use}</span>
                  </li>
                ))}
              </ul>
            </Card>
            <Card title="Wallet logos">
              <ul className="space-y-3">
                {LOGOS_FROM.map(([wallet, company]) => (
                  <li key={wallet} className="flex items-center gap-3">
                    <WalletBadge wallet={wallet} />
                    <span className="min-w-0">
                      <span className="block font-semibold">{wallet}</span>
                      <span className="block text-sm text-soft">
                        From {company}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-soft">
                These names and logos belong to their owners. They are here only
                to show where you keep your money. This app is not made by,
                approved by or connected to those companies.
              </p>
            </Card>
            <Card title="Licenses">
              <p className="text-soft">
                The parts above, and the smaller ones they need, are free to use
                under these licenses.
              </p>
              <Licenses />
            </Card>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-[20px] bg-card p-5 shadow-card">
      <h2 className="mb-2 text-lg font-bold">{title}</h2>
      {children}
    </section>
  );
}

type Texts = typeof import("virtual:licenses").default;

/** "@radix-ui/react-dialog" and its 50 siblings are shown as "@radix-ui". */
const families = (packages: string[]) =>
  [...new Set(packages.map((name) => name.replace(/\/.*/, "")))].join(", ");

/** The texts are long and rarely read, so they load only when this page opens. */
function Licenses() {
  const [texts, setTexts] = useState<Texts | "failed">();
  useEffect(() => {
    import("virtual:licenses").then(
      (loaded) => setTexts(loaded.default),
      () => setTexts("failed"),
    );
  }, []);
  if (texts === "failed")
    return (
      <p role="alert" className="mt-3 text-bad">
        The licenses could not be opened. Close the app, open it again and try
        once more.
      </p>
    );
  return (
    <div className="mt-2">
      {texts?.map(({ packages, text }) => (
        <details key={packages[0]} className="border-line not-first:border-t">
          <summary className="min-h-11 cursor-pointer py-2.5 font-semibold break-words">
            {families(packages)}
          </summary>
          <div className="pb-3 text-xs break-words text-soft">
            {packages.length > 1 && (
              <p className="mb-2">For {packages.join(", ")}</p>
            )}
            <p className="whitespace-pre-line">{text}</p>
          </div>
        </details>
      ))}
    </div>
  );
}
