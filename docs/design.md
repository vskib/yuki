# Self Daily Budget Planner: design

**Why:** know each day how much can still be spent so the money lasts until the next allowance.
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
- Changed from the original spec on request: there is no semester. Each allowance is its own budget, split
  over the days until the next one: floor((allowance - fixed costs - savings - spending in this period not
  dated today) / days left, including today).
- Every allowance starts fresh. Leftovers and overspending do not carry into the next one.
- Fixed costs and savings are taken out of every allowance.
- Weekdays are Monday to Friday; Friday's allowance covers the weekend; holidays are not skipped.
- Expenses before the first allowance are kept but not counted.
- Overspending has three cases: the plan itself, this allowance, and today.
- Semester-era plans are dropped on upgrade because their amounts meant something else. Expenses are kept.
- Backups are rebuilt field by field, so unknown fields are dropped.
- App updates ask before reloading.

## Look
Layout language inspired by tarsi.cloud: a mascot speaking from a colored band, soft cards, a floating
pill nav with a round add button, and a large amount over a keypad. The identity is our own: the
mascot, Yuki, is drawn from the owner's cat, whose orange collar is the main color and lime tag the accent.
When happy it waves a paw and holds a coin like a lucky cat, floating 12px over 6 seconds, the same
motion as Tarsi's mascot; otherwise it sits. The cat's face follows the budget: asleep before the first allowance, happy, alert when low, worried when over.
The artwork is SVG in `src/ui/catArt.ts`; `npm run icons` redraws the app icons from it.
