# Self Daily Budget Planner: design

**Why:** know each day how much can still be spent so the money lasts.
**For:** one student, on one phone. No backend, login, sync or analytics.

## Approaches considered

- **Pure core + Dexie + tabbed screens (chosen).** The money rules are testable without a UI.
- Math inside components: less code, but hard to test.
- Router and state library: unnecessary for a few tabs, and path routes break on a relative base.

## Structure

- `src/core`: money, dates, budget, insights, forms, backup. No React, no database.
- `src/db.ts`: Dexie. `expenses` and `incomes` tables plus one plan record. Import replaces all of them in one transaction.
- `src/ui`: screens, using Radix (dialogs), Motion (icon pops) and Lucide (icons, named in `src/ui/icons.tsx`).

## Decisions beyond the spec

- Changed from the original spec on request: no semester and no fixed allowance, because money arrives in
  uneven gives on unknown days. Money is logged when it arrives and spread until a day the user picks:
  floor((received - bills set aside - savings - spending not dated today) / days left, including today).
- Leftovers and overspending carry over when more money arrives.
- Money still being waited for is shown but never counted.
- Paying a bill logs the expense and removes the bill in one transaction, so it cannot be counted twice.
- A bill can have a due day, kept with the bill. It never changes the daily amount, because the whole bill is already held back. Today lists
  the bills that have one under "Coming up", before today's expenses: the three earliest, with late ones in red. Tapping one pays it. The app
  cannot send notifications without a server, so due days show only while it is open.
- Adding money never asks for or changes the last day, because money comes often and the answer rarely changes. The day is chosen in
  the Money tab. Today asks for it only when there is money but no day to use: after the first money, or once the day has passed.
- Expenses from before the first money are kept but not counted.
- Overspending has three cases: more than was received, into bills and savings, and today.
- Insights compare with the earlier stretch only when all of it was tracked.
- Version 2 plans and backups keep their bills and savings; the old schedule is dropped.
- Backups are rebuilt field by field, so unknown fields are dropped.
- App updates ask before reloading. The app looks for one each time it is returned to, and every hour while open, because one on the
  home screen is rarely started again. The message sits on top of everything, the lock screen included. "Later" puts it away until the next day, and an orange button beside
  Settings brings it back on any tab.
  It looks like the logo: Yuki peeks over the wallet, and the wallet's strap is the Update button, which says "Updating…" until the app reloads.
  It waits for the opening animation.
- Money sits in wallets (Cash, GCash, Maya, GoTyme). Moving it never changes the budget; a move's fee is
  logged as an expense and is removed if the move is undone.
- On the Money tab each wallet is a card with its logo, name and balance, white in light and black in dark. The Dashboard keeps plain
  rows, because it is for reading.
- Settings ends with Credits: what the app is made with, whose the GCash, Maya and GoTyme logos are, that it has no connection to those companies, and the license text of
  every package inside it. `scripts/licenses.ts` collects the texts while building, and the build stops if one is missing.
- Money put in a savings goal is held back like bills. Buying the goal logs the expense and removes the
  goal in one transaction. Deleting it returns the money.
- Utang, borrowed or lent, is neither spending nor money you got. It lives in the plan, and `src/core/utang.ts` turns it into
  dated moves that the wallets and the budget both read. Borrowed money can be spent now and is held from the next money added,
  oldest utang first. Settled ones are kept, because their moves still make up what the wallets hold.
- Money that is not coming back becomes an expense on the day it was lent, so it never counts against today.
- Asking Yuki "can I buy…" only calculates. It saves nothing unless the user then says they bought it. This replaced a
  separate "Can I afford this?" button.
- "Tell Yuki" logs and answers from typed text ("jeep 26, lunch 65 gcash", "can I buy shoes 450?"). The rules are plain
  code in `src/core/chat.ts`, with no AI or network. Anything uncertain is asked about, never saved: two prices in one
  expense, money coming in, moves between wallets, utang, and bills or goals already set aside. The conversation is not stored.
  `src/core/phrases.ts` first turns number words, spoken wallet names and dates (English and Tagalog) into plain text.
- Voice typing uses the phone's own speech service, which may send audio to Apple or Google; the app itself never
  does. The words wait in the box to be checked before sending. Where the service is missing or blocked, as it can be in
  installed iPhone apps, Yuki points to the keyboard's microphone instead.
- On Sundays, Today shows a recap of Monday to Sunday: the total, the biggest category, and the change from last week when
  all of that week was tracked. It uses the same rules as the Dashboard, stores nothing, and is gone on Monday.
- While a phone's keyboard is open, the chat fills exactly the part of the screen above it, following the view if the
  browser slides it, and shrinks the summary to one line. Sending keeps the keyboard open.
- The bar at the bottom has the size and place of Tarsi's: 56px high, 20px from the sides and the bottom, with a small name under each
  icon. The orange add button is a circle of its own beside it. A round chat button floats above that on every tab once money has been
  added. Reading down a page shrinks the bar to one round button, so more of the page shows. Scrolling up a little, or tapping it, brings
  the tabs back.
- Settings stays at the top while the page scrolls, and so does the streak on Today. The page fades out behind them.
  The bar, the chat button and the buttons at the top are clear glass, as in Tarsi: the page shows through, blurred, with light along the edge. Cards,
  forms and Yuki's bubble stay solid, because they are for reading. Glass turns solid where a phone cannot blur or asks for less
  transparency. In the bar it is a layer of its own, because glass inside glass cannot see the page.
  One highlight glides between the tabs, with a CSS transition so it stays smooth while the next tab renders.
  Only the open tab's icon is orange. Its name is not, because small orange words are too hard to read on glass.
  The icons change color at once, without fading.
  The new page makes a short slide the same way, without fading.
- Today says each number once: what is safe to spend, how much of today's limit is used, and what is left until the last day. Yuki only
  names an amount when something is wrong. What is safe to spend stays first. Under it are shortcuts (add money, move money, bills, utang,
  goals), a ring of where the money went beside what came in and out over the same 7 or 30 days, then "Coming up" and today's expenses.
  Before any money is added there is only a large Add money button in place of the shortcuts and the two cards.
- The app lock needs a PIN; Face ID, Touch ID or fingerprint is an optional extra through a local passkey. It is
  checked on the phone with no server. It hides the screens but does not encrypt the records or backups.
- Settings opens from a button at the top of every tab. It holds the nickname, light or dark, streak badges, app lock, backup and tour, so the Money tab
  is only about money. Changing the PIN asks for the current one and keeps Face ID, Touch ID or fingerprint set up.
- The app is light, dark or, unless chosen otherwise, whatever the phone uses. The choice is kept in localStorage because it
  belongs to the phone. A tiny script, `public/theme.js`, sets it before the first paint so opening never flashes.
- Streaks of 3, 7, 14, 30, 60 and 100 days each earn a badge and an outfit for Yuki, kept after the streak breaks. They are worked
  out from the expenses in `src/core/badges.ts`, so nothing extra is stored or backed up; editing the past can earn or remove one.
  They are in Settings, which Today's streak count opens at the badges, so the Dashboard is only about money.
  A new badge puts its outfit on; tapping an earned badge changes it, and that choice is kept in localStorage.
- Yuki asks for a nickname before anything else until there is one, so people who used the app before are asked once too.
  It comes before the tour because the tour can be skipped. It is only a name to be greeted by: no login, and nothing leaves
  the phone. It is stored apart from the plan, is part of backups, and is kept when an imported backup has none.
- Today opens with the date in small letters and a greeting by nickname and time of day. Yuki's bubble has only the budget message.
- The date and the greeting get smaller when they are a little too wide for one line (`src/ui/FitText.tsx`). They wrap only when they
  would become too small to read.
- The manifest's `theme_color` is the light page color, because Android also paints the bar with its own buttons in it. It is one
  fixed color, so it cannot follow the dark theme.
- A six-step tour led by Yuki opens on its own only when there are no records and it has not been seen.
  It can be replayed from Settings.
- A backup reminder shows on Today when there are new records and the last backup is a week old. The
  backup date is kept in localStorage because it belongs to the phone, not the records.

## Look

Layout language inspired by tarsi.cloud: a mascot speaking from a colored band, flat cards, a round
add button, and a large amount over a keypad. The identity is our own: the
mascot, Yuki, is a cool light grey cat with sleepy blue eyes, an orange cap and big sneakers, drawn with
bold black lines.
The app is black, white and grey, in light and dark, with orange as its main color. Other colors are only for what matters: each wallet's
logo, green for money coming in, blue, green and purple for the bills, savings and utang in all your money, and red for warnings, being
overspent, overdue bills and deleting. A bill due today or tomorrow is orange. Categories are grey and told apart by icon and name, except
in the ring on Today, where each has a color because the parts touch. Each color and the next in the app's order were checked for color
blindness. Others touch when a category is missing, so there is a gap between parts, the three biggest have an icon and a share, and
the Dashboard has them all by name. The page is almost white, so cards have a hairline and a faint shadow. Yuki,
the outfits and the badges keep their colors.
Yuki has nine moods and always lounges the same way; the face, the front arm, the props and the motion change.
Today uses happy (flips a peso), alert (startles and looks around) and worried (an empty wallet with a moth).
Empty screens use asleep. On Dashboard, History and Money, Yuki appears with a tip only when there is something to say (`core/guide.ts`). The tour also uses wave, love, think and cool.
In the chat, Yuki listens (`listen`), reads along while typing, talks when a reply arrives and reacts to what was said (`useReaction.ts`).
Open eyes follow a finger, and a tap is a pet.
The parts are drawn as separate groups in `catArt.ts` and animated in `index.css`.
The artwork is SVG in `src/ui/catArt.ts`, the clothes in `outfits.ts` and the badges in `badgeArt.ts`. An outfit works in every mood.
The logo is Yuki peeking over an orange wallet, on near-black. It is drawn in `scripts/logo.svg`, and `npm run icons` redraws every app icon.
While the app opens, that same logo comes to life: the wallet lands, two paws grab it and Yuki pops up. It takes about 2.9 seconds, plays only when
the app is opened afresh, and a tap skips it. It is part of the page, so it shows before the app's code has loaded, and Yuki idles until there is a
screen to show. The phone's Face ID or fingerprint prompt waits for it, and reduced motion gets the still logo.
