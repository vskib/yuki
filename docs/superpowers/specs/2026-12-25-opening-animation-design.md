# Opening animation: design

**Status:** approved, from a working preview.

**Why:** the app should open with something that matches its logo.

## Approaches considered

- **Put the animation in the page itself (chosen).** It shows from the first moment, even while the app's code is loading.
- Draw it with React: it could only start once the app had loaded, when there is nothing left to wait for.
- Play a video or GIF: bigger, blurry on some screens, and a second copy of the logo to keep up to date.

## What the user sees

- On the logo's dark background, the wallet drops in, two paws grab its edge and Yuki pops up, twitches both ears and blinks. It
  ends as the logo, then fades into the app.
- It takes about 2.9 seconds; the first version took 1.4 and felt rushed. The app itself opens much faster, so most of that is added waiting; a tap skips it.
- If the app needs longer, Yuki blinks and looks around until it is ready.

## Rules

- It plays when the app is opened afresh or reloaded, not on returning to it.
- It leaves for whichever screen comes first: the app, the nickname, the lock or an error message.
- With the app lock, Face ID, Touch ID or fingerprint is asked for after it.
- A tap on it never reaches the app underneath.
- With reduced motion, the still logo shows for half a second.
- It is made from `scripts/logo.svg`. If the logo changes in a way it cannot animate, the build stops and says so.

## Checks

- Unit tests: the shapes are exactly the logo's, every moving part is there, and a changed logo is reported.
- Browser checks: it is seen to the end, waits for a slow start, is skipped by a tap that does not reach the tour, holds back the
  phone's prompt, stays still with reduced motion, and never hides the error message.
