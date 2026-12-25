# Ideas from Tarsi: due dates, wallet cards and glass

**Why:** the user likes Tarsi (tarsi.cloud) and asked to bring some of its design and features here. Most of it was already here,
so these are the parts that were missing and fit one student, offline, with money that arrives on unknown days.
**Approved:** in chat on 2026-12-26. Scenery behind Yuki was approved and built too, then removed the same day at the user's request.
The plain orange band stays.

## Goals

1. **Due dates on bills.** A bill can have a due day. Today shows a "Coming up" card with the bills that have one.
2. **Wallet cards.** On the Money tab each wallet is a card, with its balance in large text.
3. **Glass.** What floats over the page is clear and blurred. Asked for while the rest was being built.

## Approaches considered

- **Due dates: an optional field on the bills there are (chosen).** Old plans and backups still load, and the budget does not change,
  because bills are already held back in full. A separate list of payments, as in Tarsi, would mean entering a bill twice.
- **Wallet cards: only on the Money tab (chosen).** The Dashboard keeps its plain rows, because it is for reading, not managing.

## How it works

**Due dates**

- The form under "Bills to set aside" gets an optional "Due" date. "Still waiting for" does not, because that money comes on an unknown day.
- A bill's due day can be added, changed or removed later from its row, without deleting the bill.
- Bills in the Money tab say when they are due. Bills without a day look as they did.
- "Coming up" on Today lists bills with a day, earliest first: a tile with the month and day, the name, the amount, and "Due today",
  "Due tomorrow", "3 days left" or "2 days overdue". Overdue is in red, today and tomorrow in orange. The heading has the total.
- It shows at most 3. With more, a button leads to the Money tab. Tapping a bill opens the same form as Paid.
- With no dated bills there is no card.
- A due day in the past is allowed, since a bill may already be late.

**Wallet cards**

- Two across, in the wallet's color with white text, at least 4.5:1 in both themes. The rest of the app was made black, white and grey at
  the user's request, keeping orange, Yuki and the colors that say something important. Tapping one still sets what it really has. A balance below zero has a minus
  sign and says "Below zero".

**Glass** (asked for in chat while the rest was being built: "make it glassy too like in tarsi")

- The bar at the bottom, the chat button and Settings are clear, blurred glass with a bright edge, in light and dark. The plus button
  stays solid orange, because it is the main button. Cards, forms and Yuki's bubble stay solid.
- Icons stay at least 3:1 on it, even over the wallet cards.

**Today, the bar and the buttons at the top** (asked for in chat after seeing Tarsi's home screen: "i want that kind of design too,
monochrome, glass, navbar placements and size")

- The bar was measured from Tarsi's own screenshots: 56px high, 20px from the sides and the bottom, icon and small name, a soft grey
  capsule on the open tab, and the add button in its own circle beside it. It shrinks to one circle while reading down.
- The streak and Settings are glass circles that stay at the top.
- Today: date and greeting, Yuki, safe to spend, shortcuts, spending ring and money in and out, coming up, today's expenses.

## Our calls

- "Safe to spend today" stays first, where Tarsi has the balance, because it is what this app is for.

- The daily amount never changes because of a due day.

## Left out

- Phone notifications, which need a server. Due days show only in the app.
- Bills that repeat. Holding back the next one at once would cut today's amount; it needs its own design.
- Due dates on utang, and Tarsi's payday countdown.

## Checks

- Unit tests: order, total and wording of due days; validation; a backup that keeps the day, one without it, and a damaged one;
  changing and removing a day in storage.
- Browser checks: adding, changing and paying a dated bill, the card in light and dark at 320px, large and negative balances on
  the cards, text contrast on the cards, and icons on the glass. The bar's size and place, shrinking and coming back, every shortcut,
  the ring's shares, money in and out over 7 and 30 days, and nothing sticking out of its card from 320px to 412px.
