# Vanish

**Less noise. More web.** · v1.0.0 · Manifest V3

© 2026 Apoorva Deep Singh. All rights reserved.

Vanish is a lightweight personal ad and tracker filter for Chrome, Edge, Brave and a generated Firefox build. Vanilla JavaScript; no account, analytics, runtime dependencies or backend. The extension works with its bundled config immediately; an optional remote config fetch is enabled by default and can be switched off.

## What is included

- Global switch, per-site exceptions, local page/lifetime counters, toolbar badge, on/off icons, light/dark settings, import/export, reset, one-click broken-site exception.
- 68 conservative third-party network rules split across ads, trackers and known popup-ad hosts. These do not block top-level navigations or media requests; popup scripts/frames are filtered, not arbitrary pop-up windows. This is a small curated list, not a comprehensive filter engine.
- YouTube desktop/mobile/embedded cosmetic rules, player-ad detection with corroborating signals, skip-button clicks, bounded playback acceleration/seek and restoration, navigation listeners and throttled observers. No changes to YouTube's backend or protected media mechanisms.
- Versioned JSON config, HTTPS refresh on install/startup and every six hours, bounded download, schema and selector validation, cached last-known-good config, bundled fallback. No remote executable code.
- All SVGs and PNGs at 16/32/48/128 px, a generated Firefox package, GitHub release automation and tests.

## Quick install (Chrome, Edge, Brave)

1. Extract `Vanish-source.zip` or `vanish-chromium.zip`. If using the repository ZIP, keep all files inside `extension/` together. If using the browser ZIP, its root is already the extension folder.
2. Visit `chrome://extensions`, `edge://extensions` or `brave://extensions`.
3. Enable Developer mode. Select **Load unpacked** and select the folder containing `manifest.json`.
4. Pin Vanish from the extensions menu. It starts enabled. Reload any already-open webpages, including YouTube.
5. Click Vanish to pause all filtering or exempt the current hostname. Reload the page after changing exceptions if previously blocked assets need to be requested again.
6. For updates, replace files in the same folder, click Reload on the browser's extensions page, and refresh open pages. Do not delete the folder while the extension is installed.

## Firefox

Use Firefox 128+ (prefer the current stable release). Extract the Firefox ZIP, open `about:debugging#/runtime/this-firefox`, select **Load Temporary Add-on**, and choose its `manifest.json`. The repository's `firefox/` folder is equivalent. Firefox uses MV3 background scripts rather than the Chromium service worker. Temporary installs disappear after restart. For persistent installation in standard Firefox, obtain a signed XPI through Mozilla's unlisted signing process. To enable network event stats, set `extensions.dnr.feedback` to `true` in `about:config` and reload the extension. Browser versions and policies can differ; Firefox has not been live-tested here.

## Screenshots

The popup is 320 px wide, with a dark navy background, cyan/purple toggle, local counters, site switch and settings link. Options has the same style and a light-theme switch. No live screenshots are included: the browser environment used to build this repository prohibits extension loading. Capture your own screenshot after loading the extension and add it to the README if publishing.

## Update the config without releasing the extension

Default URL: `https://raw.githubusercontent.com/apoorva5ingh/vanish/main/extension/config.json`. The configuration is hosted in this repository. If fetching fails, Vanish uses its bundled or cached configuration. Set another HTTPS raw-file URL in Settings if desired. GitHub Raw or GitHub Pages is sufficient; **Render is not required**.

1. Open YouTube and reproduce the issue. Use DevTools (F12), Elements, and inspect the ad's actual element/class or the visible skip control. Do not use a selector targeting the video itself, general page controls, or a generic element.
2. Edit `extension/config.json`. Add a simple ad-specific class/ID to `youtube.adEvidence`, `youtube.skip`, `youtube.adState`, or `youtube.cosmetic` as appropriate. Example: if a real replacement button has class `ytp-ad-skip-new-button`, add `.ytp-ad-skip-new-button` to `youtube.skip`. This is an illustrative selector, not a claim it exists today. The skip controller only clicks visible, enabled ad-specific candidates in the player. Keep original selectors if they are still valid. `general.cosmetic` is for general websites.
3. Increase `version` by one. Only simple tag/class/ID/attribute and descendant selectors are accepted; no pseudo-selectors, comma lists within a selector, CSS declarations, URLs, or executable code. Ad-related names are required for non-player selectors. Use `settings.accelerate` and `settings.seek` to disable risky playback manipulation independently; max rate 1–16 and watchdog 1000–30000 ms.
4. Run `node --test tests/common.test.cjs`; commit and push the JSON. When releasing a new bundled version, run `python3 scripts/build.py` before committing; this regenerates CSS and Firefox mirror. Confirm the raw URL displays JSON, not an HTML page.
5. Open Vanish Settings → Remote configuration → Check now. Verify the active config version increased. Reload YouTube and test content playback, captions, volume, speed and keyboard shortcuts.
6. If the new config fails, fix it and publish a higher version. To immediately revert to bundled, disable remote checks in settings and save. Remote updates may be limited by a page's inline style CSP for cosmetic additions; shipping the new CSS as a bundled release avoids this limitation.

Only use a trusted config host. Fetches use HTTPS, omit credentials and referrers, reject redirects, and are limited to 64 KiB and seven seconds. Cached validated data is used after fetch failure; if unavailable or disabled, bundled data is used. Remote data never gets evaluated as JavaScript. The config host can still see standard network metadata (IP, time, user agent). Disable remote checks for no intentional extension-originated external requests.

## How counters work

A filtering event is a DNR block match, a newly detected cosmetic element, or a detected YouTube ad episode. One advertisement can generate multiple events; totals are **not a count of unique advertisements**. Counts are saved to local storage; per-tab counts use session storage and reset on navigation, with SPA navigation detection on YouTube. The debug feedback API is available in Chromium for unpacked extensions, and Firefox may require the preference described above. If feedback is unavailable, network filtering still works but stats may undercount. A counter does not establish that every observed ad was removed. Closing a tab discards its page count. Reset clears both counters.

## Permissions

| Permission | Reason |
| --- | --- |
| `storage` | Local settings, config, totals, ephemeral tab counters. |
| `alarms` | Scheduled six-hour config checks without polling. |
| `tabs` | Obtain active and top-frame hostnames for exceptions, reset page counters, update badge. No browsing history stored. |
| `declarativeNetRequest` | Browser-native static network rules and dynamic site exceptions. |
| `declarativeNetRequestFeedback` | Debug match counts for unpacked development builds. |
| HTTP/HTTPS host access | Run cosmetic filtering in web pages/frames and retrieve the user-selected HTTPS config. Restricted browser pages are excluded by browser policy. |

No cookies, history, downloads, native messaging, webRequest interception, analytics or account permissions. Export uses a local file download link. Stats, settings and cached JSON remain on the device.

## Design and source layout

`extension/` is the canonical source. `firefox/` is a generated mirror with its own manifest and notes. `scripts/generate.py` regenerates the initial rules, icon sources/PNG files and base manifest (requires `python3 -m pip install cairosvg`); run `scripts/build.py` afterward. `scripts/build.py` needs Python 3 only and builds both ZIP files in `dist/`. `scripts/validate.py` checks manifests, rule IDs, referenced paths and PNG dimensions. `tests/common.test.cjs` runs with Node 22+; `tests/browser_smoke.py` is an optional Playwright/Chromium test.

JSON does not permit comments; copyright is carried by manifest description, config metadata, code headers, LICENSE and this README. DNR rule arrays cannot accept a copyright header without violating their schema. PNGs are binary assets; SVG sources have copyright comments.

## GitHub upload and releases (beginner checklist)

1. Sign in to GitHub, click New repository, name it `vanish`, choose visibility (public for GitHub Raw), and leave README/license initialization unchecked. Create the repo.
2. Extract the source ZIP and open a terminal in the `vanish/` folder. Make sure `.github/` is present, even if hidden in your file manager.
3. Run:

```bash
git init
git add .
git commit -m "Vanish v1.0.0"
git branch -M main
git remote add origin https://github.com/apoorva5ingh/vanish.git
git push -u origin main
```

Authenticate using GitHub CLI (`gh auth login`) or a GitHub-supported credential method. If the repository exists or has another owner, use its actual URL. Do not commit tokens.

4. Test before releasing: `node --test tests/common.test.cjs`, `python3 scripts/build.py`, `python3 scripts/validate.py` and the manual checklist below.
5. Tag the commit and push:

```bash
git tag -a v1.0.0 -m "Vanish 1.0.0"
git push origin v1.0.0
```

6. The Actions workflow validates, builds and creates the GitHub Release with `vanish-chromium.zip` and `vanish-firefox.zip`. Open Actions to inspect logs, then Releases to download assets. For later releases increment `extension/manifest.json` version, run the build, commit, push, and tag the matching `vX.Y.Z`.
7. Optional Render deployment: no server is supplied because static hosting solves the entire config requirement. To use Render anyway, create a Static Site connected to the repo, set publish directory to `extension`, leave build command empty (or `echo ready` if required), deploy, and set the HTTPS `/config.json` URL in Vanish Settings. This exposes the extension source too, so use only a public repo. GitHub Raw is simpler.

## Manual test checklist

- [ ] Chrome/Edge/Brave loads unpacked without manifest errors; icon and popup render.
- [ ] YouTube skippable pre-roll: visible skip control activates; verify the actual content begins and speed/volume stay unchanged afterward.
- [ ] YouTube unskippable ad: if detectable and seekable, acceleration/seek may shorten it; verify sound/speed restored when the ad exits. Disable seek or acceleration in config if content is skipped or muted.
- [ ] YouTube homepage/search/sidebar: promoted cards/slots hidden; normal thumbnails and menus still usable.
- [ ] Navigate between two YouTube videos without reloading; test captions, quality menu, keyboard shortcuts and playback.
- [ ] Test m.youtube.com and a YouTube embed on another website; verify normal video playback.
- [ ] Open a news site, inspect Network in DevTools for blocked known third-party requests; verify text, links and images still function.
- [ ] Exempt a site: switch Disable on this site ON, reload, verify assets return; remove exception and reload again.
- [ ] Visit a login page and a payment checkout without submitting real details; if broken, exempt domain and reload. No guarantee that every third-party dependency is safe to block.
- [ ] Global OFF then ON: rules disabled/enabled and icon changes. Check ongoing YouTube ad state restoration.
- [ ] Restart Chromium: settings and total persist, page counts may reset; Firefox temporary install must be reloaded.
- [ ] Config invalid URL / invalid selector / offline: verify bundled or cached version continues; export/import settings and reset stats.

## Troubleshooting — 10 common problems

1. **Manifest rejected:** extract first, choose folder containing `manifest.json`, use current browser. Open Errors on the extension card; avoid selecting repository root.
2. **Ads came back after YouTube update:** inspect changed ad element in DevTools, edit correct config list, increment version, validate, push, check raw URL, Settings → Check now, verify version, reload. If player behavior changed rather than selector names, a code update is required; config cannot repair server-side changes.
3. **Video stuck, muted or speed altered:** global OFF; wait for the restore handler, then set preferred speed/volume manually if needed and reload. Disable `settings.seek` and/or `settings.accelerate`, bump version and update. The watchdog limits modification duration, not every possible player race.
4. **Site login, checkout or video breaks:** click Report broken site, reload; if an embedded identity provider still fails, exempt its hostname too. The button is a local exception, not a report uploaded to a server.
5. **Counter stays zero:** test known ad containers, ensure protection ON, reload page and use unpacked Chromium; Firefox may need `extensions.dnr.feedback=true`. No ads or unsupported feedback may produce zero.
6. **Config fetch fails:** verify HTTPS raw JSON, public permissions, no redirect, size under 64 KiB and valid version/schema. Open Settings → Check now; existing cache/bundled still works.
7. **Settings import fails:** use an exported file, valid JSON with `format: 1`, and supported fields. Do not import arbitrary downloaded configs as settings.
8. **Allowlisted site still has missing content:** reload; previously blocked network requests cannot be recreated automatically, and embedded frames may need a reload. Check other ad blockers or browser privacy settings.
9. **Firefox disappears on restart:** temporary add-on behavior; load again or use a signed XPI. Do not weaken browser security preferences for unsigned permanent installation.
10. **High CPU or conflict:** disable other blockers during diagnosis, try global OFF and reload. If needed disable acceleration/seek and remote config; report a reproducible example in your own repository. The observer is throttled but busy pages can still be costly.

## Verification and limitations

Six automated config/validation tests passed, syntax checks passed, and both manifest/rules/PNG packages passed static checks. The attempted live Chromium smoke test was blocked by the environment's administrator policy (`ERR_BLOCKED_BY_ADMINISTRATOR` for `chrome://extensions`, service worker not exposed). Real YouTube playback, mobile/embedded pages, Firefox runtime, strict page CSP remote cosmetics and compatibility with login/payment sites have not been verified. This is an installable v1 implementation, not a claim of guaranteed production reliability. YouTube changes ad delivery and may serve ads from the same streams as content; MV3 and DOM-based heuristics cannot guarantee universal or instant ad removal, zero flicker, or zero breakage. A short document-start state check is needed before cosmetic filters activate so exceptions are respected. Playback restoration is best-effort (e.g. process crashes or player replacement may defeat it). No anti-adblock evasion or DRM manipulation is included.

Reference docs: https://developer.chrome.com/docs/extensions/reference/api/declarativeNetRequest ; https://developer.mozilla.org/en-US/docs/Mozilla/Add-ons/WebExtensions/API/declarativeNetRequest ; https://developer.mozilla.org/en-US/docs/Mozilla/Add-ons/WebExtensions/manifest.json/background .

## Legal and copyright

For personal and educational use by the copyright holder and anyone they explicitly authorize. Blocking YouTube ads may violate YouTube's Terms of Service; use at your own discretion and review https://www.youtube.com/t/terms . Consider supporting creators through official ad-free options. Vanish is not affiliated with YouTube, Google, Mozilla, Microsoft or Brave. All rights reserved; the owner can replace LICENSE with MIT if they want to permit public reuse and redistribution. Public GitHub visibility alone is not an open-source license. See LICENSE.
