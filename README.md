<p>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/trackwire/.github/master/profile/assets/images/logo/dark/logo.svg">
    <img alt="Trackwire" src="https://raw.githubusercontent.com/trackwire/.github/master/profile/assets/images/logo/light/logo.svg" width="214" height="60">
  </picture>
</p>

# @trackwire/capacitor

[![CI](https://github.com/trackwire/capacitor/actions/workflows/ci.yml/badge.svg)](https://github.com/trackwire/capacitor/actions/workflows/ci.yml)
[![npm](https://img.shields.io/npm/v/@trackwire/capacitor?color=0d9488)](https://www.npmjs.com/package/@trackwire/capacitor)
[![Bundle size](https://img.shields.io/bundlejs/size/@trackwire/capacitor?color=0d9488)](https://bundlejs.com/?q=@trackwire/capacitor)
[![Dependencies](https://img.shields.io/badge/dependencies-0-0d9488)](https://www.npmjs.com/package/@trackwire/capacitor?activeTab=dependencies)
[![TypeScript](https://img.shields.io/badge/types-included-0d9488?logo=typescript&logoColor=white)](https://www.npmjs.com/package/@trackwire/capacitor)
[![License](https://img.shields.io/badge/license-MIT-0d9488)](https://github.com/trackwire/capacitor/blob/master/LICENSE)

[Capacitor](https://capacitorjs.com) integration for [Trackwire](https://github.com/trackwire/core):

- **App Tracking Transparency.** On iOS, the `marketing` consent category stays off until the user also allows tracking in Apple's App Tracking Transparency dialog.
- **Platform parameter.** Every event carries the platform it was sent from: `ios`, `android` or `web`.

```bash
npm install @trackwire/core @trackwire/capacitor @capgo/capacitor-app-tracking-transparency
npx cap sync
```

Apple requires a reason for the tracking dialog. Add it to `ios/App/App/Info.plist`:

```xml
<key>NSUserTrackingUsageDescription</key>
<string>Your data is used to show you relevant ads.</string>
```

## Nuxt

```ts
export default defineNuxtConfig({
  modules: ['@trackwire/capacitor/nuxt'],
});
```

| Option | Default | Description |
|---|---|---|
| `tracking.capacitor.category` | `'marketing'` | Consent category that needs App Tracking Transparency on iOS |
| `tracking.capacitor.platformParam` | `'app_platform'` | Name of the platform parameter, or `false` to leave it out |

The module needs `@trackwire/nuxt` 0.2.1 or later.

## Without a framework

```ts
import { setupCapacitor } from '@trackwire/capacitor';

setupCapacitor(tracker, { category: 'marketing', platformParam: 'app_platform' });
tracker.boot();
```

`setupCapacitor` adds an `AppTrackingTransparencyGate` and the `platformParams()` resolver. Both can also be added on their own:

```ts
import { AppTrackingTransparencyGate, platformParams } from '@trackwire/capacitor';

tracker.consent.addGate(new AppTrackingTransparencyGate());
tracker.shareParams(platformParams('app_platform'));
```

Add them before `tracker.boot()`.

## App Tracking Transparency

- **Web and Android:** The gate never holds a category back.
- **iOS:** When the category is accepted, the gate asks for permission. iOS shows its dialog only the first time and returns the stored answer afterwards, so the gate also asks on every launch when the category was accepted before. The category opens when the answer is `authorized`. It stays off when the answer is `denied` or `restricted`, or when the plugin is not installed.

The gate reaches the native plugin by its name, `AppTrackingTransparency`, so the app does not need to import the plugin's JavaScript. If it does, Capacitor logs that the plugin is already registered.

To use another App Tracking Transparency plugin, pass a function that asks for permission and resolves to whether tracking is allowed:

```ts
new AppTrackingTransparencyGate({
  request: async () => (await OtherPlugin.requestAuthorization()).status === 'authorized',
});
```

## Development

```bash
npm install
npm run build
npm test
npm run lint
npm run typecheck
```

Releases are managed with [Changesets](https://github.com/changesets/changesets): add a changeset with `npm run changeset`, and the release workflow publishes merged versions to npm.

## License

[MIT](https://github.com/trackwire/capacitor/blob/master/LICENSE)
