# Change Tray

An offline Japanese dark-leather cash tray for market stalls, pop-ups, and school fairs. Enter the total amount, tap the proportional bills and coins received, and glance straight at the tray to see the exact change to hand back — with zero mental math, custom currencies, and closing denomination reconciliation.

- **Live site**: https://peterkuo.github.io/change-tray/
- **Public directory**: https://peterkuo.github.io/webApps/
- **Status**: `v002 · Beta`

## Features

- **Dark-leather visual change tray**: High-contrast proportional bills and coins fan out inside a recessed tray so you grab the right change at a glance.
- **TWD preset & multi-currency support**: Defaults to Taiwan Dollar (`1000 / 500 / 100 / 50 / 10 / 5 / 1`), with built-in presets for `JPY`, `USD`, `EUR`, `HKD`, plus a custom currency editor (symbol, 0 or 2 decimals, custom banknotes and coins).
- **Integer minor-unit math**: Zero floating-point rounding drift across decimal currencies.
- **Out-of-stock denomination fallback**: Toggle off any bill or coin (including a quick **Avoid 500-bill change** toggle for TWD) and the tray immediately recalculates alternative change — warning clearly if exact change cannot be formed.
- **Round-change tip**: Optional subtle hint when asking for a small extra amount lets you return a single clean bill or coin.
- **Sales log & closing count reconciliation**: Track completed sales, set opening float per denomination, view live inflow/outflow/expected counts, enter actual counted cash to check variance, and copy a plain-text closing report.
- **Keyboard & thumb-first ergonomics**: Tap the built-in keypad or type `0–9`, `Backspace`, `C`/`Delete`, `Enter` to complete a sale, `Ctrl+Z`/`⌘Z`/`Z` to undo, `?` for Help, and `Ctrl+S`/`⌘S` to download the offline HTML.
- **18 languages & offline-first**: Automatic browser primary-language detection with English fallback, complete RTL Arabic support, zero external CDN dependencies, and standalone `offline.html`.

## Privacy & page views

All sales records, opening float counts, actual counts, disabled denominations, and custom currency settings are stored strictly in `localStorage` on your device. Nothing is uploaded.

On the official site, [GoatCounter](https://www.goatcounter.com/help/privacy) counts online page visits under the fixed path `/change-tray/` with a fixed title and random cache buster. URL parameters, fragments, user input, and sales data are never sent. Local previews, offline launches, and downloaded HTML files skip counting.

## Updates and offline use

Browser tabs check for a new release each time you open or reload the page. An installed app keeps a separate copy — use **? → Check for updates and install** inside the installed app to upgrade it. Both modes can run offline from their last complete copy.

With the page focused, press `Ctrl+S` / `⌘S` or choose **? → Download offline HTML** to save a fixed standalone file (`offline.html`) that never updates itself even when online.

- **iPhone / iPad**: Open in Safari → Share → Add to Home Screen → Add.
- **Android**: Open in Chrome → ⋮ menu → Install or Add to Home screen.

## Version history

Open **?** and expand **Version history** while online to open or download older published builds in isolated tabs.

## Development

Use Node.js 22.15+ or 24+ and Git. Run from the project root:

```sh
node tools/icons.mjs
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```

Before releasing, fill all 18 localized names in `tools/directory-names.json`, verify with `node --test tools/verify.mjs`, and publish cleanly on `main` via `node tools/publish.mjs` (or `../webapp-kit/tools/publish-app.mjs change-tray --publish --queue`).

## Author and license

I write under the pen name TaiOne, which sounds like Taiwan. If these little tools make your day a bit easier, I hope they’ll bring Taiwan a little closer to your heart.

[MIT License](LICENSE) · [Handoff](docs/HANDOFF.md)
