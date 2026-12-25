import { motion } from "motion/react";
import { useState, type FormEvent } from "react";
import type { Errors } from "../core/forms";
import { centavosToInput, formatMoney, parseMoney } from "../core/money";
import type { AppData, Wallet } from "../core/types";
import {
  validateTransfer,
  walletBalances,
  walletCorrection,
} from "../core/wallets";
import { addTransfer, correctWallet } from "../db";
import { AmountInput, Keypad } from "./AmountPad";
import { SheetHeader } from "./Sheet";
import { useOnce } from "./useOnce";
import { WalletPicker } from "./wallets";

interface Props {
  data: AppData;
  today: string;
  onClose: () => void;
}

const submitButton =
  "mt-3 h-14 w-full rounded-full bg-collar font-display text-lg font-bold text-collar-ink";

/** Tells the app what a wallet really holds. The difference becomes money or spending. */
export function BalanceForm({
  wallet,
  data,
  today,
  onClose,
}: Props & { wallet: Wallet }) {
  const current = walletBalances(data, today)[wallet];
  const [amount, setAmount] = useState(
    current > 0 ? centavosToInput(current) : "",
  );
  const [error, setError] = useState<string>();
  const once = useOnce();
  const typed = parseMoney(amount);
  const change = typed.ok
    ? walletCorrection(data, wallet, typed.value, today)
    : 0;

  const edit = (value: string) => {
    setAmount(value);
    setError(undefined);
  };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!typed.ok) return setError(typed.error);
    if (change === 0) return onClose();
    void once(
      () => correctWallet(wallet, typed.value, today),
      `${wallet} updated`,
      onClose,
    );
  };
  return (
    <form onSubmit={submit} noValidate>
      <SheetHeader title={`How much is in ${wallet}?`} />
      <AmountInput value={amount} onChange={edit} error={error} />
      <p
        className="mt-2 min-h-12 text-center text-sm text-soft"
        aria-live="polite"
      >
        {change > 0 &&
          `Adds ${formatMoney(change)} to the money you can budget.`}
        {change < 0 && `Logs ${formatMoney(-change)} as spending under Other.`}
        {typed.ok && change === 0 && "This matches what Yuki already has."}
      </p>
      <Keypad value={amount} onChange={edit} />
      <motion.button
        whileTap={{ scale: 0.97 }}
        type="submit"
        className={submitButton}
      >
        Update balance
      </motion.button>
    </form>
  );
}

export function TransferForm({ data, today, onClose }: Props) {
  const balances = walletBalances(data, today);
  const [amount, setAmount] = useState("");
  const [fee, setFee] = useState("");
  const [from, setFrom] = useState<Wallet>("GCash");
  const [to, setTo] = useState<Wallet>("Cash");
  const [errors, setErrors] = useState<Errors>({});
  const once = useOnce();

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const result = validateTransfer({ amount, from, to, fee }, balances);
    if (!result.ok) return setErrors(result.errors);
    const { fee: charged, ...move } = result.value;
    void once(
      () => addTransfer({ ...move, date: today }, charged),
      `Moved to ${to}`,
      onClose,
    );
  };
  const edit = (value: string) => {
    setAmount(value);
    setErrors({});
  };
  return (
    <form onSubmit={submit} noValidate>
      <SheetHeader title="Move money" />
      <AmountInput value={amount} onChange={edit} error={errors.amount} />
      <h3 className="mt-2 mb-1.5 flex justify-between font-bold">
        From{" "}
        <span className="font-sans text-sm font-medium text-soft">
          {formatMoney(balances[from])} available
        </span>
      </h3>
      <WalletPicker
        label="From"
        value={from}
        onChange={(wallet) => {
          setFrom(wallet);
          setErrors({});
        }}
      />
      <h3 className="mt-3 mb-1.5 font-bold">To</h3>
      <WalletPicker
        label="To"
        value={to}
        onChange={(wallet) => {
          setTo(wallet);
          setErrors({});
        }}
      />
      {errors.wallet && (
        <p className="mt-1.5 text-sm font-semibold text-bad">{errors.wallet}</p>
      )}
      <label className="mt-3 flex items-center justify-between gap-3 font-bold">
        Fee, if any
        <input
          placeholder="₱0"
          inputMode="decimal"
          autoComplete="off"
          maxLength={16}
          value={fee}
          aria-invalid={Boolean(errors.fee)}
          onChange={(e) => {
            setFee(e.target.value);
            setErrors({});
          }}
          className="field !w-28"
        />
      </label>
      {errors.fee && (
        <p className="mt-1 text-sm font-semibold text-bad">{errors.fee}</p>
      )}
      <p className="mt-2 text-sm text-soft">
        Moving money doesn't change your budget. The fee is taken from {from}{" "}
        and logged as spending.
      </p>
      <Keypad value={amount} onChange={edit} />
      <motion.button
        whileTap={{ scale: 0.97 }}
        type="submit"
        className={submitButton}
      >
        Move money
      </motion.button>
    </form>
  );
}
