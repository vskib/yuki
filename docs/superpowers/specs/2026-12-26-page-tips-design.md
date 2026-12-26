# Yuki's tip on a page: design

**Status:** approved, from a working preview. Changed the same day: Yuki on every page all the time was too much, and tips with nothing
to say teach people to skip the ones that matter. Now Yuki comes only when needed.

**Why:** outside Today, Yuki only appeared on empty pages. With records in the app, there was nobody to say what matters on a page.

## Approaches considered

- **Yuki sitting on the first card, with a speech bubble (chosen):** part of the page, and it scrolls away with it.
- The colored band from Today on every page: heavy, and it makes the pages look alike.
- Yuki floating in a corner: always there, but it covers amounts and buttons.

## What the user sees

The first of these that applies, or no Yuki at all:

- **Dashboard:** short of money; spending too fast, with the daily amount that still reaches the day; money but no expense yet.
- **History:** a search that found nothing.
- **Money:** a wallet below zero; a bill due by tomorrow or overdue; no money yet; short of money; no day chosen; money being
  waited for.

## Rules

- The words for Dashboard and Money are chosen in `src/core/guide.ts`, from the records only.
- The daily amount is the one Today shows, unless today is already over its limit. Then it starts tomorrow.
- Only one Yuki on a page. The sleeping one stays where there is nothing to show.
- On History the tip is below the filters, so the search box does not move while typing.
- A search result is announced once to screen readers, by the line that already did.
