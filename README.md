# Liga Endesa Manager

This project is now structured as an Expo mobile app for iOS and Android.

## Source of truth

- `liga_endesa_manager.html` is the gameplay/UI source of truth.
- `npm run sync:html` converts that file into `src/ligaEndesaHtml.js` for the native app shell.

## Run locally

```bash
npm install
npm run start
npm run ios
npm run android
```

## Build validation

```bash
npx expo export --platform ios --platform android
```

## Important follow-up

- Update `ios.bundleIdentifier` and `android.package` in `app.json` to your final store-safe identifiers before release.
- Add production app icons and splash assets when branding is finalized.
