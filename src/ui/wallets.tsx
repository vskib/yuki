import { RadioGroup } from "radix-ui";
import gcash from "../assets/wallets/gcash.png";
import gotyme from "../assets/wallets/gotyme.png";
import maya from "../assets/wallets/maya.png";
import { WALLETS, type Wallet } from "../core/types";
import { CashIcon } from "./icons";
import { PopIcon } from "./PopIcon";

/** The apps' own store icons, bundled so they show offline. */
const LOGOS: Partial<Record<Wallet, string>> = {
  GCash: gcash,
  Maya: maya,
  GoTyme: gotyme,
};

/** Close to each wallet's own color, but dark enough for white text. The same in light and dark. */
export const WALLET_COLOR: Record<Wallet, string> = {
  Cash: "#8a5a08",
  GCash: "#0b5cd5",
  Maya: "#0b6b45",
  GoTyme: "#0b5f70",
};

export function WalletBadge({
  wallet,
  small,
}: {
  wallet: Wallet;
  small?: boolean;
}) {
  const shape = small ? "size-6 rounded-[7px]" : "size-10 rounded-xl";
  const logo = LOGOS[wallet];
  if (logo)
    return (
      <img src={logo} alt="" className={`shrink-0 object-cover ${shape}`} />
    );
  return (
    <span
      aria-hidden
      data-color
      style={{ background: WALLET_COLOR.Cash }}
      className={`grid shrink-0 place-items-center text-white ${shape}`}
    >
      <PopIcon icon={CashIcon} size={small ? 15 : 22} />
    </span>
  );
}

export function WalletPicker({
  value,
  onChange,
  label,
}: {
  value: Wallet;
  onChange: (wallet: Wallet) => void;
  label: string;
}) {
  return (
    <RadioGroup.Root
      value={value}
      onValueChange={(next) => onChange(next as Wallet)}
      aria-label={label}
      className="grid grid-cols-4 gap-1.5"
    >
      {WALLETS.map((wallet) => (
        <RadioGroup.Item
          key={wallet}
          value={wallet}
          className="flex h-11 items-center justify-center gap-1 rounded-2xl border-2 border-transparent bg-well text-xs font-semibold data-[state=checked]:border-accent data-[state=checked]:bg-tint"
        >
          <WalletBadge wallet={wallet} small />
          {wallet}
        </RadioGroup.Item>
      ))}
    </RadioGroup.Root>
  );
}
