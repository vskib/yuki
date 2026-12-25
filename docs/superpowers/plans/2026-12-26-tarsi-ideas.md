# Ideas from Tarsi Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Due dates on bills with a "Coming up" card on Today, colored wallet cards on the Money tab, and scenery behind Yuki.

**Architecture:** A bill gets an optional `due` day inside the plan record, so there is no database change and the budget is untouched. The rules for due days are plain functions in `src/core/due.ts`. The scene is flat SVG chosen from the clock.

**Tech Stack:** React 19, Dexie, Tailwind 4, Motion, Vitest, Playwright with Edge.

**Spec:** `docs/superpowers/specs/2026-12-26-tarsi-ideas-design.md`

## Global Constraints

- `src/core` has no React and no database. Amounts are integer centavos; days are `YYYY-MM-DD`.
- Old plans and backups without `due` must load. The backup version stays 4.
- The daily amount never changes because of a due day.
- Works at 320px without scrolling sideways, in light and dark. Text on cards is at least 4.5:1.
- Nothing is copied from Tarsi. Nothing is pushed.
- Run Vitest from `C:\`, with a capital C.

## Review Focus

- A bill already late when added: accepted, and shown as overdue (Task 1).
- Saving the due sheet with an empty date: asks for a valid date, never stores `""`. Removing has its own button (Tasks 1 and 2).
- A backup with a damaged due day: refused; a `due` on money being waited for: dropped (Task 1).
- Midnight passing while the app is open: "Due tomorrow" becomes "Due today" (Task 2).
- A very large or negative balance on a wallet card at 320px: stays inside its card (Task 3).

---

### Task 1: Due days in the rules, backup and storage

**Files:** Create `src/core/due.ts`, `src/core/due.test.ts`. Modify `src/core/{types,forms,backup}.ts`, `src/db.ts` and their tests.

**Interfaces, produced:**

- `ReserveFields.due?: string`
- `validateReserve(draft: { name: string; amount: string; due?: string })`: a blank `due` leaves the key out; a bad one sets `errors.due`
- `setBillDue(id: string, due: string | null): Promise<void>`: null removes the key; throws when the bill is gone
- `comingUp(bills: readonly Reserve[]): { bills: DatedBill[]; total: number }` with `type DatedBill = Reserve & { due: string }`, earliest first, ties in the order added
- `dueSays(due: string, today: string): { text: string; late: boolean }`

- [ ] Write failing tests: `dueSays` gives "Due today", "Due tomorrow", "2 days left", "1 day overdue", "2 days overdue", also across a month end; `comingUp` sorts, totals and skips undated bills; `validateReserve` with a good, blank, past and impossible date; a backup round trip with `due`, a refused `"2026-02-30"`, and `due` dropped from `waiting`; `setBillDue` sets, changes, removes and rejects a missing bill; `computeBudget` gives the same result with and without `due`.
- [ ] Run them and see them fail.
- [ ] Implement.
- [ ] Run both timezone projects and the type check. Expected: all pass.
- [ ] Commit.

### Task 2: Due days on the Money tab and Today

**Files:** Create `src/ui/ComingUp.tsx` (the card and its date tile), `src/ui/DueSheet.tsx`. Modify `src/ui/MoneyScreen.tsx`, `src/ui/Today.tsx`, `src/App.tsx`, `src/ui/Section.tsx` (optional `id`), `scripts/browser-check.mjs`.

**Interfaces:**

- Consumes everything from Task 1.
- `ComingUp({ bills: Reserve[]; today: string; onPay: (bill: Reserve) => void; onAll: () => void })`, null without dated bills
- `DueForm({ bill: Reserve; onClose: () => void })`, in the shared sheet, opened by `{ kind: "due"; id: string }`

- [ ] Add a browser scenario `due`: add a bill due in 3 days and one a day late; Today lists the late one first with the total; the daily amount is the same before and after setting a day; change a day; remove a day; past midnight the wording moves on; with 4 dated bills only 3 show and "See all 4 bills" opens the Money tab at the bills; pay from Today and it leaves the card; nothing scrolls sideways at 320px in light and dark.
- [ ] Build the UI. The card sits after "Today's expenses", because today's numbers come first.
- [ ] Build, then run `due gives layout utang`. Expected: all ok.
- [ ] Commit.

### Task 3: Wallet cards

**Files:** Modify `src/ui/wallets.tsx` (`WALLET_COLOR: Record<Wallet, string>`), `src/ui/MoneyScreen.tsx`, `src/ui/FitText.tsx` (`as` also takes `"span"`), `scripts/browser-check.mjs`.

- [ ] Add a browser scenario `walletCards`: white on each card is at least 4.5:1; at 320px a balance of ₱9,999,999.99 and a negative one stay inside their cards; a negative one says "Below zero"; tapping a card opens "How much is in GCash?".
- [ ] Implement. Colors: Cash `#8a5a08`, GCash `#0b5cd5`, Maya `#0b6b45`, GoTyme `#0b5f70`.
- [ ] Build, then run `walletCards gives layout`. Expected: all ok.
- [ ] Commit.

### Task 4: Scenery behind Yuki

**Removed after it was built, at the user's request.**

**Files:** Create `src/ui/scene.ts`, `src/ui/scene.test.ts`, `src/ui/Scenery.tsx`. Modify `src/ui/Today.tsx`, `src/ui/useToday.ts` (`useClock<T extends string>`), `scripts/browser-check.mjs`, `docs/design.md`.

**Interfaces, produced:** `type Scene = "morning" | "day" | "sunset" | "night"`, `sceneAt(now: Date): Scene`, `Scenery({ scene: Scene; className?: string })`

- [ ] Write failing tests for `sceneAt` at 4:59, 5:00, 8:59, 9:00, 15:59, 16:00, 18:59, 19:00 and 0:00.
- [ ] Implement. The scene fills the whole section so its sky shows above the bubble. When worried, the plain red band is used instead.
- [ ] Add a browser scenario `scenery`: each time of day shows its scene (`data-scene`), it changes while the app stays open, and overspending shows the red band and no scene. Look at each picture in light and dark.
- [ ] Update `docs/design.md`.
- [ ] Run everything: both timezones, type check, build, all browser scenarios. Expected: all pass.
- [ ] Commit.
