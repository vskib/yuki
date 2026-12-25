# Self Daily Budget Planner

Shows how much you can still spend each day so your money lasts, even when it arrives in uneven amounts on unknown days.
Works offline. Your records stay on your phone.

## Run it
```
npm install
npm run dev            # development
npm test               # money, dates, budget, import and storage tests, in two timezones
npm run build          # type check and production build
npm run check:browser  # after a build: phone-size checks in Microsoft Edge
npm run icons          # redraw the app icons (drawn in scripts/make-icons.mjs)
```

## Publish on GitHub Pages
Every push to `main` runs the tests and the browser checks, then publishes the app at https://vskib.github.io/yuki/.
If anything fails, the published app stays as it was. When it is a browser check, the run's page has the screenshots.
This needs one setting, once: Settings, then Pages, then set Source to "GitHub Actions".
If a run failed before that was set, re-run it from the Actions tab.

## Install on your phone
- **Android (Chrome):** open the link, tap the menu, then "Add to Home screen" and "Install".
- **iPhone (Safari):** open the link, tap Share, then "Add to Home Screen".

Open the installed app once while online, wait for "Ready to use offline", and add your money there.
On iPhone the installed app and Safari keep separate records, so install first.

## Look after your records
Clearing browser data or removing the app erases everything. Export a backup from the Money tab often
and keep the file somewhere other than the phone. Backup files are not encrypted.
