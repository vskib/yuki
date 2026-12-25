import { motion } from "motion/react";
import { useEffect, useState, type FormEvent } from "react";
import { validateNickname } from "../core/forms";
import { setNickname } from "../db";
import { CAT_NAME } from "./catArt";
import { NicknameIcon } from "./icons";
import { Mascot } from "./Mascot";
import { Section } from "./Section";
import { useOnce } from "./useOnce";

/** The nickname box's text and error, and saving it. `done` is what to say after a save, if anything. */
function useNickname(saved: string, done?: (name: string) => string) {
  const [text, setText] = useState(saved);
  const [error, setError] = useState<string>();
  const once = useOnce();
  useEffect(() => {
    setText(saved);
    setError(undefined);
  }, [saved]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const result = validateNickname(text);
    setError(result.ok ? undefined : result.errors.nickname);
    if (!result.ok) return;
    setText(result.value);
    void once(() => setNickname(result.value), done?.(result.value));
  };
  const box = {
    value: text,
    autoComplete: "nickname",
    enterKeyHint: "done" as const,
    "aria-invalid": Boolean(error),
    "aria-describedby": error ? "nickname-error" : undefined,
    onChange: (e: { target: { value: string } }) => {
      setText(e.target.value);
      setError(undefined);
    },
  };
  const problem = error && (
    <p
      id="nickname-error"
      role="alert"
      className="mt-1 text-sm font-semibold text-bad"
    >
      {error}
    </p>
  );
  return { submit, box, problem };
}

/** Shown before anything else until there is a nickname. */
export function NicknameScreen() {
  const { submit, box, problem } = useNickname("");
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col pt-[calc(env(safe-area-inset-top)+24px)] pb-[calc(env(safe-area-inset-bottom)+16px)]">
      <div className="relative flex h-44 shrink-0 items-end justify-center">
        <div className="absolute inset-x-0 bottom-0 h-28 bg-collar" />
        <motion.div
          initial={{ y: 160 }}
          animate={{ y: [160, -18, 0] }}
          transition={{ duration: 0.7, ease: "easeOut" }}
          className="relative"
        >
          <Mascot
            mood="wave"
            className="mb-1 w-40 [&_svg]:block [&_svg]:overflow-visible"
          />
        </motion.div>
      </div>
      <form onSubmit={submit} noValidate className="flex flex-1 flex-col px-4">
        <div className="relative mt-5 rounded-[26px] bg-card px-5 py-4 text-center shadow-soft">
          <span
            aria-hidden
            className="absolute -top-1.5 left-1/2 size-4 -translate-x-1/2 rotate-45 rounded-[3px] bg-card"
          />
          <h1 className="text-2xl leading-tight font-bold">
            Hi, I'm {CAT_NAME}!
          </h1>
          <label
            htmlFor="nickname"
            className="mt-1.5 block leading-snug text-soft"
          >
            What should I call you?
          </label>
        </div>
        <div className="mt-4 mb-6">
          <input
            id="nickname"
            placeholder="Your nickname"
            className="field w-full !bg-card shadow-soft"
            {...box}
          />
          {problem}
          <p className="mt-2 px-1 text-sm text-soft">
            It stays on this phone and in your backups. You can change it in
            Settings.
          </p>
        </div>
        <motion.button
          type="submit"
          whileTap={{ scale: 0.96 }}
          className="mt-auto h-14 w-full shrink-0 rounded-full bg-collar font-display text-lg font-bold text-collar-ink"
        >
          That's me
        </motion.button>
      </form>
    </main>
  );
}

export function NicknameSection({ nickname }: { nickname: string }) {
  const { submit, box, problem } = useNickname(
    nickname,
    (name) => `${CAT_NAME} will call you ${name}`,
  );
  return (
    <Section icon={NicknameIcon} title="Your nickname">
      <form
        onSubmit={submit}
        noValidate
        className="grid grid-cols-[1fr_auto] gap-2"
      >
        <input aria-label="Your nickname" className="field min-w-0" {...box} />
        <button
          type="submit"
          className="h-12 rounded-2xl bg-collar px-6 font-bold text-collar-ink"
        >
          Change
        </button>
      </form>
      {problem}
    </Section>
  );
}
