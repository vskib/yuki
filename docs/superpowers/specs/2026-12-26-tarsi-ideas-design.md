# Ideas from Tarsi: due dates, wallet cards and scenery

**Why:** the user likes Tarsi (tarsi.cloud) and asked to bring some of its design and features here. Most of it was already here,
so these are the parts that were missing and fit one student, offline, with money that arrives on unknown days.
**Approved:** in chat on 2026-12-26.

## Goals

1. **Due dates on bills.** A bill can have a due day. Today shows a "Coming up" card with the bills that have one.
2. **Wallet cards.** On the Money tab each wallet is a card in its own color, with its balance in large text.
3. **Scenery behind Yuki.** The band on Today is a drawn scene that changes with the time of day.

## Approaches considered

- **Due dates: an optional field on the bills there are (chosen).** Old plans and backups still load, and the budget does not change,
  because bills are already held back in full. A separate list of payments, as in Tarsi, would mean entering a bill twice.
- **Scenery: drawn in code as SVG (chosen).** It is small, sharp, works offline and can follow the time and the theme. Pictures, as
  in Tarsi, would add files to download and one more for each theme.
- **Wallet cards: only on the Money tab (chosen).** The Dashboard keeps its plain rows, because it is for reading, not managing.

## How it works

**Due dates**

- The form under "Bills to set aside" gets an optional "Due" date. "Still waiting for" does not, because that money comes on an unknown day.
- A bill's due day can be added, changed or removed later from its row, without deleting the bill.
- Bills in the Money tab say when they are due. Bills without a day look as they did.
- "Coming up" on Today lists bills with a day, earliest first: a tile with the month and day, the name, the amount, and "Due today",
  "Due tomorrow", "3 days left" or "2 days overdue". Overdue is in red. The heading has the total.
- It shows at most 3. With more, a button leads to the Money tab. Tapping a bill opens the same form as Paid.
- With no dated bills there is no card.
- A due day in the past is allowed, since a bill may already be late.

**Wallet cards**

- Two across, in the wallet's color: brown for Cash, blue for GCash, dark green for Maya, dark teal for GoTyme. White text, at least
  4.5:1 in both themes. Tapping one still sets what it really has. A balance below zero has a minus sign and says "Below zero".

**Scenery**

- Morning, day, sunset and night. Hills, a sun or moon and clouds, in our own style. Nothing is copied from Tarsi.
- Day keeps orange as its main color, so the app still looks like itself.
- When Yuki is worried, the band is plain red as before.
- It is decoration: hidden from screen readers, and it does not move.

**Glass** (asked for in chat while the rest was being built: "make it glassy too like in tarsi")

- The bar at the bottom, the chat button and Settings are clear, blurred glass with a bright edge, in light and dark. The plus button
  stays solid orange, because it is the main button. Cards, forms and Yuki's bubble stay solid.
- Icons stay at least 3:1 on it, even over the wallet cards.

## Our calls

- Morning is 5 to 9, day 9 to 16, sunset 16 to 19, and night the rest.
- The daily amount never changes because of a due day.

## Left out

- Phone notifications, which need a server. Due days show only in the app.
- Bills that repeat. Holding back the next one at once would cut today's amount; it needs its own design.
- Due dates on utang, Tarsi's shortcut buttons and home charts, and its payday countdown.

## Checks

- Unit tests: order, total and wording of due days; validation; a backup that keeps the day, one without it, and a damaged one;
  changing and removing a day in storage; the times of day.
- Browser checks: adding, changing and paying a dated bill, the card in light and dark at 320px, large and negative balances on
  the cards, text contrast on the cards, and each scene.
