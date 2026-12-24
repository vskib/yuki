# Self Daily Budget Planner

Shows how much you can still spend each day so your money lasts until your next allowance.
Works offline. Your records stay on your phone.

## Run it
```
npm install
npm run dev            # development
npm test               # money, dates, budget, import and storage tests, in two timezones
npm run build          # type check and production build
npm run check:browser  # after a build: phone-size checks in Microsoft Edge
npm run icons          # redraw the app icons from src/ui/catArt.ts
```

## Publish on GitHub Pages
1. Create an empty repository on GitHub. On the free plan it must be public. The code is then public; your expenses never are.
2. In this folder:
   ```
   git remote add origin https://github.com/YOUR-USERNAME/YOUR-REPO.git
   git push -u origin main
   ```
3. On GitHub, open Settings, then Pages, and set Source to "GitHub Actions".
4. Open the Actions tab and re-run "Test and publish" if the first run failed before step 3.
5. The app is at `https://YOUR-USERNAME.github.io/YOUR-REPO/`.

## Install on your phone
- **Android (Chrome):** open the link, tap the menu, then "Add to Home screen" and "Install".
- **iPhone (Safari):** open the link, tap Share, then "Add to Home Screen".

Open the installed app once while online, wait for "Ready to use offline", and enter your plan there.
On iPhone the installed app and Safari keep separate records, so install first.

## Look after your records
Clearing browser data or removing the app erases everything. Export a backup from the Plan tab often
and keep the file somewhere other than the phone. Backup files are not encrypted.
