# Macro Tracker

A phone-friendly web app for logging meals and tracking calories, protein, carbs and fat against daily targets.

- Search foods from [Open Food Facts](https://world.openfoodfacts.org), a free open food database
- Scan barcodes with the phone camera (or type the number)
- Add your own foods, star favorites, and reuse recent foods
- Log by meal (breakfast, lunch, dinner, snack) with gram or serving amounts
- 14-day history

Built with TypeScript, React and Vite. All data is stored on the device in IndexedDB; there is no server or account.

## Run locally

```sh
npm install
npm run dev
```

## Deploy

Pushing to `main` builds the app and publishes it to GitHub Pages (Settings → Pages → Source: GitHub Actions). The camera needs https, which GitHub Pages provides. On your phone, open the Pages link and choose "Add to Home Screen".
