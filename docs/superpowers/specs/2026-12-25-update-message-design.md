# Update message: design

**Status:** approved, from a working preview of three designs.

**Why:** the old card dropped from the top. It covered the close button of forms, cut off Yuki on the lock screen, and showed nothing after a
tap on Update.

## Approaches considered

- **A wallet (chosen):** the message is the logo's wallet. Yuki peeks over it, and its strap is the Update button.
- A plain card with Yuki peeking over it: fits the app's other cards, but says less about whose app this is.
- A slim bar at the top: covers the least, but is the easiest to ignore.

## What the user sees

- The wallet slides up from the bottom, two paws grab it and Yuki pops up. The rest of the screen dims.
- Update says "Updating…" until the app reloads, and the opening animation follows. Later puts it away until the next day.
- While an update waits, an orange button beside Settings brings the message back, on every tab.

## Rules

- It appears on top of everything, the lock screen included, but never during the opening animation.
- Later leaves an open form as it was. A tap beside the wallet does nothing.
- If the new version has not taken over after ten seconds, the app reloads, which offers it again.
- It looks the same in light and dark, like the logo. With reduced motion it does not move.

## Checks

- Browser checks: Later lasts for the day and the button brings the message back, covering nothing on a small phone;
  it covers an open form and leaves it alone, fits a small phone, takes the keyboard's focus, shows while locked, says
  "Updating…", and never shows behind the opening animation.
