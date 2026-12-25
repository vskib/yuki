# Choosing the last day apart from adding money: design

**Status:** approved.

**Why:** money comes in small, uneven amounts, so asking how long it should last every time it is added repeats a
question whose answer has not changed.

## Approaches considered

- **Take the question out of Add money (chosen).** The Money tab already has a "Make it last until" card, and Today already
  shows one when there is no day to use.
- Hide the picker behind a button in the form: still puts the question in the form.
- Give each amount its own last day: a different and bigger change, and not what was asked for.

## What the user sees

- **Add money** has the amount, wallet, note and date. This includes money that was being waited for and has arrived.
- While a day is set, the form still shows what the new money does: "About ₱200.00 a day until Jan 14, 2026".
- **Today** shows the picker when there is money but no day to use: after the first money, or once the day has passed.
- **The chat** then asks for the day too, with a "Choose the day" button that goes to the picker on Today.
- **The tour** mentions the day where it explains the math, not where it explains adding money.

## Rules

- Adding money never sets or changes the last day. New money is spread over the days left until it.
- The day is changed only by the user, on the Money tab, or on Today when there is none to use.

## Checks

- Unit tests: adding money keeps the day already chosen, and sets none when there is none; a backup with money but no plan
  can be restored.
- Browser checks: no picker in Add money or Arrived, the picker on Today after the first money, the daily amount shown in
  the form, and the chat button leading to the picker.
