# Connection Inspector Lite

An ultra-lightweight, zero-dependency, **strict ES3 JavaScript & CSS 2.1-first** connection diagnostic website built for older handsets, retro computers, e-readers, and embedded web browsers.

## Target Devices & Browsers

- **Older Handsets & Handhelds**: Nokia N900 (MicroB / Maemo), Symbian S60, iOS 4–9, Android 2.3–5.x, BlackBerry, KaiOS, Kindle e-readers, PSP / PS Vita / Nintendo 3DS.
- **Retro Computers & Embedded**: Internet Explorer 6–11, Firefox 3.6–52, TenFourFox (PowerPC), Safari 5–9, Opera Presto, QtWebKit, and lightweight kiosk browsers.
- **Text / No-JS Browsers**: Useful `<noscript>` fallback with direct plain-text / JSON links (`api.ip.sb`, `cloudflare.com/cdn-cgi/trace`, `api.ipquery.io`) and a direct link to [Connection Inspector TXT](https://theskanthunt42.github.io/connection-inspector-txt/).

## Features

- **Minimal 3-File Core**: `index.html`, `style.css`, and `app.js` — fast loading on 2G/3G links and 2-connection-per-host legacy browsers.
- **Strict ES3 + Legacy Transports**: Uses `XMLHttpRequest`, IE8/9 `XDomainRequest`, IE6 `ActiveXObject`, and automatic **JSONP `<script>` fallback** (`api.ip.sb`, `geojs.io`) for pre-CORS browsers.
- **Multi-Provider IP Intelligence**: Queries `ip.sb`, `ipquery.io`, `freeipapi.com`, `geojs.io`, and `cloudflare` (`/cdn-cgi/trace` including negotiated TLS & HTTP version and WARP status). Includes an on-demand **Query All Providers & IPv4/IPv6** button adding `ipapi.co`, `ipify`, and dual-stack `api-ipv4.ip.sb` / `api-ipv6.ip.sb`.
- **Proxy, VPN & Tor Detection**: Provider Tor/proxy/VPN/datacenter flags, Cloudflare WARP check, hosting/VPN ASN heuristics, multi-provider exit IP consistency, **ES3-safe timezone offset mismatch** (using `ip.sb` numeric UTC `offset` seconds without requiring `Intl`), Tor Browser / RFP heuristics, plus opt-in **Live Tor Exit List** and **WebRTC Leak Cross-Check** buttons.
- **JS & CSS Era Detection**: Safely identifies the browser's JavaScript era (`ES3` through `Modern`) and CSS engine era (`CSS 2.1` through `Modern CSS`).
- **3-Tier Compatibility Matrix**: 46 filterable (`All` / `Yes` / `No`) feature checks across Core Web/JS, Layout/Graphics/Media, and Modern/Embedded Hardware (including legacy WebSQL, AppCache, plugins, and Quirks Mode detection).
- **Handset & Retro Tools**: Live Key/Touch/Pointer event tester (`keyCode`, `which`, `key`, touch coordinates) and a safe ~200 ms CPU/JS mini-benchmark.
- **Plain-Text & JSON Export**: Readonly `<textarea>` report with Select All, Copy, and Download `.txt` / `.json` (gracefully degrades if `Blob` is absent).

## Query Flags

- `?local=1` — start in **Local-Only Mode** (no external requests)
- `?dark=1` — start in **Dark Mode**
- `?tor=1` — automatically download and check the live Tor exit-node list on load

## Local Testing

```bash
python3 -m http.server 8766 --directory /Volumes/Random/Builds/connection-inspector-lite
```

Then open `http://127.0.0.1:8766/`.

## Sibling Editions

- **Connection Inspector TXT** (text-based browsers `links`/`links2`/`lynx`/`w3m`/`elinks`, zero-JS HTML, split frames, offline acid tests):
  - Live: https://theskanthunt42.github.io/connection-inspector-txt/
  - Repo: https://github.com/theskanthunt42/connection-inspector-txt
- **Connection Inspector (Full)** (modern desktop/mobile browsers with WebGPU, codec `MediaCapabilities`, Canvas/WebGL/Audio fingerprinting, and 65+ Web API checks):
  - Live: https://theskanthunt42.github.io/connection-inspector/
  - Repo: https://github.com/theskanthunt42/connection-inspector
