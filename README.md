# Design Palette Extractor

A Chrome extension (Manifest V3) that **grabs the colors** used on a page, keeps them in a palette, and lets you **view and copy** them. Handy when you’re auditing a design or need to reuse a site’s color scheme.

## What it does

- **Extract palette** — One click in the popup analyzes the active tab (text, background, borders), deduplicates colors, and sorts by frequency.
- **Save** — Store palettes locally (URL + date + colors). Up to 50 palettes; oldest are dropped when full.
- **Browse** — See all saved palettes (newest first) with color swatches.
- **Copy** — Copy a full line of hex codes to the clipboard in one click.
- **Auto-save** — Optional toggle to save every extraction without an extra click.
- **Manage** — Open the options page to see all saved palettes and delete any you don’t need.

Everything stays in `chrome.storage.local`; nothing is sent to a server.

## Install (development)

1. Open Chrome → `chrome://extensions`
2. Turn on **Developer mode** (top right)
3. Click **Load unpacked**
4. Select the `design-palette-extractor` folder

You’ll see the extension in the toolbar. For Chrome Web Store submission you’ll want to add icons (at least 128×128 px).

## Using it

1. Open any normal web page (not `chrome://` or `edge://`).
2. Click the extension icon to open the popup.
3. Click **Extract palette** — colors from the page appear as swatches with hex codes.
4. **Copy hex** — Copies one line of hex codes to the clipboard.
5. **Save palette** — Adds the current palette to your list (or turn on **Auto-save** to save every extraction).
6. **Manage palettes** — Opens the options page where you can view and delete saved palettes.

Saved palettes show in the “Saved palettes” section (newest first). You can also open the options page from the extension details in `chrome://extensions`.

## Project structure

```
design-palette-extractor/
├── manifest.json
├── service-worker.js
├── content/
│   └── extractor.js
├── popup/
│   ├── index.html
│   ├── popup.js
│   └── popup.css
├── shared/
│   ├── constants.js
│   └── color-utils.js
└── options/
    ├── index.html
    ├── options.js
    └── options.css
```
