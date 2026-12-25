# Utang

**Why:** borrowed money counted as the user's own and raised the daily amount for good, and lent money could only be logged
as spending. Both made the daily amount or the Dashboard wrong.
**Approved:** in chat on 2026-12-25, including holding what is owed from the next money instead of right away.

## Approaches considered

- **Its own record, kept in the plan like goals (chosen).** Wallets and the budget read the same list of moves, so they cannot
  disagree. No database change, and older backups still load.
- Reusing bills and "Still waiting for": quicker, but lending still shows as spending and borrowing as money you got.
- Holding everything owed right away: safer, but then borrowing never gives anything to spend.

## How it works

- The Money tab has an Utang section: what you owe, what is owed to you, and each open utang. Settled ones are behind a button.
- Adding one asks for the amount, who, the wallet and the date. "Already in my wallets" is for older utang: it moves nothing now.
- Neither side is spending or money you got, so the Dashboard's totals leave it out.
- **Lending** takes the money out of the wallet and spreads the difference over all the days left. It counts again once paid back.
- **Borrowing** can be spent now. Money added later is held for the oldest utang first, up to what is owed. A payment uses the held
  money first, so paying back held money changes nothing else.
- Payments can be in parts, and each can be undone. An utang added by mistake can be deleted, which undoes its wallet changes.
- "Not coming back" turns the unpaid part into an expense on the day it was lent, so today's limit is not hit.
  "I don't have to pay it" turns the unpaid part into ordinary money. For utang that moved nothing, it is only closed.
- Yuki understands "lent Ana 200", "borrowed 500 from Ana", "Ana paid me back 200" and "how much do I owe?", in English and Tagalog.
  Utang opens a filled-in form. It is never saved from the chat alone.

## Our calls

- Only money added counts as new money: being paid back by one person is not held for another.
- "Next money" goes by when it was recorded, so writing down an old utang never lowers today's amount.
- Borrowed money can be the first money there is, just like money you got.
- An utang cannot be edited, only deleted and added again, the same as moves between wallets.

## Left out

Due dates, interest and reminders.
