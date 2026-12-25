import { motion } from "motion/react";
import { useState, type FormEvent } from "react";
import { computeBudget } from "../core/budget";
import {
  MAX_GOALS,
  MAX_NAME,
  validateReserve,
  type Errors,
} from "../core/forms";
import { formatMoney, parseMoney } from "../core/money";
import type { AppData, Goal, Reserve } from "../core/types";
import { addGoal, changeGoal, removeGoal } from "../db";
import { AmountInput, Keypad } from "./AmountPad";
import { Confirm } from "./Confirm";
import { AddIcon, CheckIcon, GoalIcon } from "./icons";
import { PopIcon } from "./PopIcon";
import { Section } from "./Section";
import { SheetHeader } from "./Sheet";
import { useOnce } from "./useOnce";

const mainButton =
  "h-14 w-full rounded-full bg-collar font-display text-lg font-bold text-collar-ink";

function Progress({ goal }: { goal: Goal }) {
  return (
    <div className="h-2.5 overflow-hidden rounded-full bg-well" aria-hidden>
      <motion.div
        className="h-full rounded-full bg-collar"
        initial={{ width: 0 }}
        animate={{
          width: `${Math.min(100, (goal.saved * 100) / goal.target)}%`,
        }}
        transition={{ type: "spring", stiffness: 120, damping: 20 }}
      />
    </div>
  );
}

export function Goals({
  goals,
  onOpen,
  onBuy,
}: {
  goals: Goal[];
  onOpen: (goal?: Goal) => void;
  onBuy: (item: Reserve) => void;
}) {
  return (
    <Section id="goals" icon={GoalIcon} title="Saving for">
      <p className="text-sm text-soft">
        Money you put in a goal is kept out of your daily amount.
      </p>
      <ul className="mt-1">
        {goals.map((goal) => {
          const reached = goal.saved >= goal.target;
          return (
            <li key={goal.id} className="border-line py-2 not-first:border-t">
              <button
                type="button"
                onClick={() => onOpen(goal)}
                className="block min-h-14 w-full py-1 text-left"
              >
                <span className="mb-1.5 flex items-baseline justify-between gap-3">
                  <span className="min-w-0 truncate font-semibold">
                    {goal.name}
                  </span>
                  <span className="shrink-0 text-sm text-soft">
                    <b className="font-display text-base text-ink">
                      {formatMoney(goal.saved)}
                    </b>{" "}
                    of {formatMoney(goal.target)}
                  </span>
                </span>
                <Progress goal={goal} />
                <span className="sr-only">Add or take back money</span>
              </button>
              {reached && (
                <button
                  type="button"
                  aria-label={`Bought it: ${goal.name}`}
                  onClick={() =>
                    onBuy({ id: goal.id, name: goal.name, amount: goal.saved })
                  }
                  className="mt-1 flex h-11 w-full items-center justify-center gap-1.5 rounded-full bg-tint font-bold text-accent"
                >
                  <PopIcon icon={CheckIcon} size={18} /> You reached it. Bought
                  it?
                </button>
              )}
            </li>
          );
        })}
      </ul>
      {goals.length < MAX_GOALS && (
        <button
          type="button"
          onClick={() => onOpen()}
          className="mt-3 flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-tint font-bold text-accent"
        >
          <PopIcon icon={AddIcon} size={20} pop={goals.length} /> New goal
        </button>
      )}
    </Section>
  );
}

export function NewGoalForm({ onClose }: { onClose: () => void }) {
  const [name, setName] = useState("");
  const [amount, setAmount] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const once = useOnce();
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const result = validateReserve({ name, amount });
    if (!result.ok) return setErrors(result.errors);
    void once(
      () => addGoal(result.value.name, result.value.amount),
      "Goal added",
      onClose,
    );
  };
  const edit = (value: string) => {
    setAmount(value);
    setErrors({});
  };
  return (
    <form onSubmit={submit} noValidate>
      <SheetHeader title="New goal" />
      <AmountInput value={amount} onChange={edit} error={errors.amount} />
      <p className="text-center text-sm text-soft">How much it costs</p>
      <input
        aria-label="What are you saving for?"
        placeholder="What are you saving for?"
        maxLength={MAX_NAME}
        value={name}
        aria-invalid={Boolean(errors.name)}
        onChange={(e) => {
          setName(e.target.value);
          setErrors({});
        }}
        className="field mt-3"
      />
      {errors.name && (
        <p className="mt-1 text-sm font-semibold text-bad">{errors.name}</p>
      )}
      <Keypad value={amount} onChange={edit} />
      <button type="submit" className={`${mainButton} mt-3`}>
        Add goal
      </button>
    </form>
  );
}

/** Moves money into a goal or back to the daily budget. */
export function GoalForm({
  goal,
  data,
  today,
  onClose,
}: {
  goal: Goal;
  data: AppData;
  today: string;
  onClose: () => void;
}) {
  const [amount, setAmount] = useState("");
  const [error, setError] = useState<string>();
  const [confirming, setConfirming] = useState(false);
  const once = useOnce();
  const budget = computeBudget(data, today);
  const free = budget.status === "no-money" ? 0 : Math.max(0, budget.moneyLeft);

  const move = (direction: 1 | -1) => {
    const typed = parseMoney(amount);
    if (!typed.ok) return setError(typed.error);
    if (typed.value === 0) return setError("Enter an amount above zero.");
    if (direction === 1 && typed.value > free)
      return setError(`You have ${formatMoney(free)} left to put in.`);
    if (direction === -1 && typed.value > goal.saved)
      return setError(`This goal only has ${formatMoney(goal.saved)}.`);
    void once(
      () => changeGoal(goal.id, direction * typed.value),
      direction === 1 ? `Saved for ${goal.name}` : "Back in your budget",
      onClose,
    );
  };
  const edit = (value: string) => {
    setAmount(value);
    setError(undefined);
  };
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        move(1);
      }}
      noValidate
    >
      <SheetHeader
        title={goal.name}
        onDelete={() => setConfirming(true)}
        deleteLabel="Delete goal"
      />
      <div className="mt-3">
        <Progress goal={goal} />
        <p className="mt-1.5 flex justify-between text-sm text-soft">
          <span>{formatMoney(goal.saved)} saved</span>
          <span>
            {goal.saved >= goal.target
              ? "Goal reached"
              : `${formatMoney(goal.target - goal.saved)} to go`}
          </span>
        </p>
      </div>
      <AmountInput value={amount} onChange={edit} error={error} />
      <p className="text-center text-sm text-soft">
        You have {formatMoney(free)} you can put in.
      </p>
      <Keypad value={amount} onChange={edit} />
      <div className="mt-3 grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => move(-1)}
          className="h-14 rounded-full bg-tint font-display text-lg font-bold text-accent"
        >
          Take back
        </button>
        <button type="submit" className={mainButton}>
          Put in
        </button>
      </div>
      <Confirm
        open={confirming}
        title="Delete this goal?"
        action="Delete"
        onCancel={() => setConfirming(false)}
        onConfirm={() =>
          void once(() => removeGoal(goal.id), "Goal deleted", onClose)
        }
      >
        {goal.saved > 0
          ? `The ${formatMoney(goal.saved)} you saved goes back to your daily budget.`
          : "Nothing has been saved in it yet."}
      </Confirm>
    </form>
  );
}
