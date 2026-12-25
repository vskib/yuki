# Streak badges and outfits: design

**Status:** approved and built. The badges first went on the Dashboard, and were then moved to Settings at the user's request.

**Why:** make logging every day feel rewarding, and leave something to show for it after a streak breaks.
Today only the current run is shown, so one missed day erases it.

## Goals

- Six badges, for 3, 7, 14, 30, 60 and 100 days in a row. Each unlocks an outfit for Yuki.
- A badge stays earned after the streak breaks.

| Days | Outfit    | What Yuki wears                            |
| ---- | --------- | ------------------------------------------ |
| 3    | Cozy      | Pom-pom beanie, striped scarf, mint shoes  |
| 7    | Street    | Lime bucket hat, purple hoodie             |
| 14   | DJ        | Headphones, red sweater, jeans, peso chain |
| 30   | Graduate  | Cap with tassel, toga, gold stole          |
| 60   | Astronaut | Glass helmet, space suit                   |
| 100  | Royal     | Gold crown, red cape, peso medal           |

## Not included

Notifications, sharing, badges for anything but the streak, and changing the app icon, which keeps the orange cap.

## Approaches considered

- **Badge look: Yuki stickers (chosen by the user)** or flames with a number. Flames are simpler and easier to read when
  small, but do not show the outfit.
- **Work badges out from the logged expenses (chosen)** or store each one when earned. Working them out needs no new
  records, counts past streaks at once and survives a backup and restore. The cost: deleting a day's only expense can take
  a badge away, and filling in a missed day can earn one, as the streak already works.
- **Outfits as swappable parts of the one drawing (chosen)** or a separate picture for each. Parts keep every mood, its
  motion and the eyes that follow a finger; pictures would need one for each of 7 looks in 8 moods.

## What the user sees

- **Settings:** a "Streak badges" card with all six, how many are earned, the best streak, and the days left to the next
  badge counted from the current streak. Tapping the streak count on Today opens Settings at this card.
- **Badges:** Yuki's face in the outfit, a different frame for each, and a ribbon with the days, larger than in the mockup so
  it reads on a phone. Locked ones are a grey shadow with a lock.
- **Choosing:** tapping an earned badge puts its outfit on, and the worn one is outlined. An "Orange cap" button under the
  badges goes back to the usual look. Tapping a locked badge does nothing.
- **Today:** on the day a badge is first earned, a card with the badge says so, with a button to the badges. It is gone the
  next day, like the Sunday recap. A badge dated to an earlier day gets no card: one finished by logging yesterday's expense
  today, or already earned when this update arrives. It still shows in Settings and Yuki still wears it.
- **Yuki:** wears the outfit everywhere in the app.

## Rules

- Only days up to today count. A later second run to the same length does not earn the badge again.
- Earning a badge puts its outfit on, even if another was chosen before. After that, a choice stays until the next badge.
  The phone keeps the chosen outfit with the highest badge earned at that moment, and ignores the choice once a higher one exists.
- If a worn outfit's badge is lost through an edit, Yuki wears the newest one still earned, or the orange cap.
- The choice is kept on the phone, not in backups, like light or dark. On a new phone Yuki wears the newest one earned.
- The outfit being worn is also noted on the phone for the lock screen, which shows Yuki before any records are read.

## Checks

- Unit tests: no expenses, a gap between runs, several expenses in a day, a future date, a badge kept after a break, a second
  run, a month boundary, and which outfit is worn after earning, choosing and losing one.
- Browser checks: the card at 320px in light and dark, choosing an outfit and keeping it after reopening, the Today card on the
  day and gone the next, and every outfit in every mood.
