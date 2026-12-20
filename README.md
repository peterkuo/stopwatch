# webStopwatch

**[Open webStopwatch](https://peterkuo.github.io/webStopwatch/)** · [Standalone HTML](https://peterkuo.github.io/webStopwatch/offline.html) · [Local preview](http://127.0.0.1:4173/) after starting the server below · [Browse all apps](https://peterkuo.github.io/webApps/)

A large, high-contrast stopwatch for iPhone, iPad, Android phones and tablets, and desktop browsers. No account or server is required to use the downloaded file.

## Using the stopwatch

- Press the orange button to start, pause or resume. The white digits show minutes and seconds. Orange digits show hundredths. Hours appear after 60 minutes.
- Press **Lap** while timing to mark a split. Tap the latest lap on the dial to see all lap times and cumulative times, newest first. Closing the list leaves timing unchanged.
- While paused, press **Reset** and confirm to clear the time and laps. Cancel keeps both.
- With a keyboard, use Tab to focus a button, Enter or Space to activate it and Escape to dismiss a dialog.

The display catches up after screen lock or switching apps using the device clock. Changing that clock affects the result. Display resolution does not guarantee timing accuracy. There is no alarm. The current session and language selection stay in local browser storage when available. Clearing site data can erase them. If saving fails, keep the page open. The production site loads [GoatCounter](https://www.goatcounter.com/help/privacy) online for page views. It reports a fixed path (`/webStopwatch/`) and title (`webStopwatch`), without query parameters, referring page URLs, readings, laps or button events. Local previews, offline launches and the standalone HTML skip analytics. [GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages#data-collection) logs visitors’ IP addresses for security.

## Updates and offline use

Browser tabs check for a newer release each time you open or reload the page. Installed apps keep a separate cached version. Use **? → Check for updates and install** inside the installed app to upgrade it. During a running or paused session the new version takes effect the next time you open the app. Clearing browser data or losing the cache can load the newest release.

With the page focused, use Ctrl+S, ⌘S or **? → Download offline HTML**. Open the saved file in a browser with JavaScript enabled. The file includes the app, translations and license, without your session. To keep a version, download it before updating. The saved file stays on that version even when online. Keep the old file and download a new copy for a newer version.

- **iPhone and iPad** — In Safari, use Share → Add to Home Screen → Add.
- **Android phones and tablets** — Open Chrome’s menu and choose Install or Add to Home screen.

Launch once online from the home screen to cache the app. Website offline caching and manual updates require HTTPS or localhost with service workers enabled. A local network preview over plain HTTP supports timing and downloading the standalone file.

Automatic uses the browser’s first language or English if unsupported. Choose from 18 languages with the globe. A direct language link such as `?lang=zh-TW` overrides a saved preference for that visit.

## Development

The suggested Home Screen name follows the current interface language. Run `node tools/offline.mjs` after editing `tools/directory-names.json` or the base manifest. Keep `home-names.js`, all 18 manifests and the offline HTML together.

Use Node.js 22.15+ or 24+ and Git. Run from the project root.

```sh
node tools/icons.mjs
node tools/offline.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```

Rebuild icons only after changing the icon artwork. Rebuild and commit `offline.html` after changes to the app, version or license. Open [the preview](http://127.0.0.1:4173/). A different port can be passed as the last argument to get a fresh cache.

For the optional browser tests, use a development environment with Playwright and its Chromium browser installed. For example, in a clean checkout with npm available:

```sh
npm install --no-save --no-package-lock playwright
npx playwright install chromium
node tools/layout.cjs
```

With Microsoft Edge already installed, use `node tools/layout.cjs msedge` after installing Playwright. These tests open the standalone file offline. No browser automation code ships with the app.

[GitHub Pages](https://peterkuo.github.io/webStopwatch/) serves the root of `main`. Keep the [sitemap](sitemap.xml) and language links in sync with `locales.js`. After release authorization, use `node tools/publish.mjs` on clean main with the confirmed origin. Verify Pages separately.

## Author and license

I write under the pen name TaiOne, which sounds like Taiwan. If these little tools make your day a bit easier, I hope they’ll bring Taiwan a little closer to your heart.

[MIT License](LICENSE) · [Handoff](docs/HANDOFF.md) · [Sources](docs/RIGHTS.md)

## Version history

Open Help (?) and expand **Version history** while online to open a previous release in a new tab or download its standalone HTML. The three latest older releases appear first. Saved settings stay separate. Older builds are fixed and do not get updates. For a confirmed release, run `node tools/publish.mjs` on a clean main branch after verifying the previous deployment. The publisher archives that release before incrementing the version. See [handoff](docs/HISTORY.md).
