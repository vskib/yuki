# Self Daily Budget Planner: design

**Why:** know each day how much can still be spent so the allowance lasts the semester.
**For:** one student, on one phone. No backend, login, sync or analytics.

## Approaches considered
- **Pure core + Dexie + three tabbed screens (chosen).** The money rules are testable without a UI.
- Math inside components: less code, but hard to test.
- Router and state library: unnecessary for three tabs, and path routes break on a relative base.

## Structure
- `src/core`: money, dates, budget, expense, plan, backup. No React, no database.
- `src/db.ts`: Dexie. `expenses` table plus one plan record. Import replaces both in one transaction.
- `src/ui`: screens, using Radix (dialogs), Motion (icon pops) and Lucide (icons).

## Decisions beyond the spec
- Fixed costs and the savings goal are whole-semester totals.
- Weekdays are Monday to Friday; holidays are not excluded.
- Money left = spendable - all in-semester expenses, including today's and future-dated ones.
- After the end date a final result is shown, with no daily limit.
- Overspending has three cases: the plan itself, the semester, and today.
- Backups are rebuilt field by field, so unknown fields are dropped.
- App updates ask before reloading.

## Look
Philippine banknotes. The main card takes the color of the largest bill that fits in what is
safe to spend today (1000 blue, 500 yellow, 200 green, 100 violet, 50 red, 20 orange, coins grey),
over fine engraved line work. Everything around it stays quiet.
