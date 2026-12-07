# SpeakIt – Text to Voice & Hindi Tools

A Chrome extension (Manifest V3) with four everyday tools, all in one toolbar
popup. Nothing is sent to any server: speech uses the browser's Web Speech API
and all data stays in your Chrome profile.

| Tool | What it does |
| --- | --- |
| 🔊 **Text to voice** | Reads the selected text aloud, with your choice of pitch, rate and volume. |
| 🔤 **Kruti Dev converter** | A floating panel on any page that converts Unicode (Mangal) Hindi to Kruti Dev 010, with a Copy button. |
| 📋 **Unlock copy & paste** | Removes a page's blocks on copy, paste, cut, right-click and text selection. |
| 📝 **Form profiles** | Saves the values of a page's form fields under a name and fills them back in later with one click. |

## Using it

### Text to voice
- Select text, then right-click → **Text to voice**, or press the shortcut:

  | Action | Windows / Linux | macOS |
  | --- | --- | --- |
  | Read the selection | `Ctrl+Shift+3` | `Control+Shift+3` |
  | Stop reading | `Ctrl+Shift+2` | `Control+Shift+2` |

  Remap them at `chrome://extensions/shortcuts`.
- Set **pitch**, **rate** and **volume** in the popup and click **Save**. They
  sync across your Chrome profile (`chrome.storage.sync`).

### Kruti Dev converter
1. Click the toolbar icon → **Open Kruti Dev converter on page**.
2. Type or paste Hindi into the top box. The Kruti Dev text appears below; click **📋 Copy**.
3. The **🔤 Kruti Converter** button in the top-right corner shows or hides the
   panel; **✕** removes it from the page.

The converter handles the parts of Kruti Dev that aren't one-to-one: the short-i
matra (ि) typed before its consonant cluster, reph (र्) typed after its cluster,
half consonants, common conjuncts (क्ष, त्र, ज्ञ, श्र, द्ध, द्य, …), nukta,
Devanagari digits and punctuation (।, quotes, brackets).

### Unlock copy & paste
Click **Unlock copy & paste on page**. It lasts until the page reloads.

### Form profiles
1. Fill a form once by hand.
2. Open the popup, type a profile name and click **1. Scan form fields**.
3. Untick any fields you don't want and click **2. Save profile**.
4. Next time, open the same form and click **Fill** next to the profile.

Text boxes, dropdowns (single and multiple), checkboxes and radio buttons are
supported. Fields are matched by `name`, then `id`, then position on the page,
so a profile works on the same form even after a reload. **Password and file
fields are never saved.** Profiles are stored locally (`chrome.storage.local`),
unencrypted, so avoid saving sensitive data.

## Install (unpacked)

1. Clone this repository.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and select the project folder.

Tabs that were open before installing need a reload. The tools work on
`http`/`https` pages, not on `chrome://` pages or the Chrome Web Store; the
popup tells you when a page can't be used.

## Project layout

```
speakit/
├── manifest.json     MV3 manifest: permissions, service worker, content scripts, popup, shortcuts
├── dashboard.html    Toolbar popup: voice settings, Hindi tools, form profiles
├── js/               Extension scripts + vendored jQuery/Bootstrap   → js/README.md
├── img/              Toolbar and store icons (16–128 px)            → img/README.md
└── test/             Node tests for the Kruti Dev converter
```

## How it works

```
                        ┌───────────────── dashboard.html (popup) ─────────────────┐
                        │ optionpage.js: voice settings → chrome.storage.sync       │
                        │ tools-popup.js: Hindi tools + form profiles               │
                        │                 profiles → chrome.storage.local           │
                        └───────────────┬──────────────────────────────────────────┘
                                        │ kruti_widget / unlock_copy / form_scan / form_fill
                                        ▼ (top frame only)
context menu / shortcuts ─► background.js ─► speak / stop ─► content scripts in every page
                            (service worker)                 ├─ content.js     speech
                                                             ├─ kruti.js       converter
                                                             └─ page-tools.js  widget, unlock, forms
```

See [js/README.md](js/README.md) for each script, the message formats and the
storage layout.

## Permissions

| Permission | Why |
| --- | --- |
| `contextMenus` | The "Text to voice" right-click item |
| `storage` | Voice settings (sync) and form profiles (local) |

Content scripts run on `http://*/*` and `https://*/*` so the tools can read the
selection and work with forms on any site.

## Development

There is no build step: edit the files, then click the reload icon on the
extension's card in `chrome://extensions`.

```bash
node test/kruti.test.js
```

```bash
for f in js/background.js js/content.js js/kruti.js js/page-tools.js js/optionpage.js js/tools-popup.js; do node --check "$f"; done
```

```bash
python3 -m json.tool manifest.json > /dev/null
```

## Changelog

### 1.2
- Added the Kruti Dev converter widget, copy & paste unlock and form profiles,
  ported from the separate form-recorder extension and fixed along the way:
  - a rewritten converter (the old one mapped letter by letter, so the short-i
    matra, reph, conjuncts and many letters came out wrong), with tests;
  - checkboxes, radio groups and multi-selects now save and fill correctly;
  - field labels no longer crash on unusual ids; password fields are skipped;
  - filled values use the native setter so React-style forms notice them;
  - the widget lives in a Shadow DOM so page styles can't break it, and Copy
    works on plain-http pages;
  - the copy unlock no longer blocks every mouse click on the page;
  - the popup reports pages it can't reach instead of claiming success.
- Redesigned the popup into three sections; status messages replace alerts.

### 1.1
- Migrated to Manifest V3; fixed keyboard shortcuts, the Stop shortcut, ignored
  pitch/rate/volume settings, first-run crashes and the popup stylesheet.
