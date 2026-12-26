# Yuki's tip on every page: design

**Status:** approved, from a working preview.

**Why:** outside Today, Yuki only appeared on empty pages. With records in the app, there was nobody to say what matters on a page.

## Approaches considered

- **Yuki sitting on the first card, with a speech bubble (chosen):** part of the page, and it scrolls away with it.
- The colored band from Today on every page: heavy, and it makes the pages look alike.
- Yuki floating in a corner: always there, but it covers amounts and buttons.

## What the user sees

One tip for each page, the first that applies:

- **Dashboard:** short of money; spending too fast, with the daily amount that still reaches the day; nothing spent; less than
  before; the biggest category.
- **History:** a search that found nothing or something; nothing logged today; the biggest expense in 7 days.
- **Money:** a wallet below zero; a bill due by tomorrow or overdue; no money yet; short of money; no day chosen; money being
  waited for; a goal; all in order.

## Rules

- The words are chosen in `src/core/guide.ts`, from the records only.
- The daily amount is the one Today shows, unless today is already over its limit. Then it starts tomorrow.
- Only one Yuki on a page. The sleeping one stays on Dashboard and History while there are no records.
- The tip makes room on History while the keyboard leaves little of the page.
- A search result is announced once to screen readers, by the line that already did.
