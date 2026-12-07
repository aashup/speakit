# SpeakIt – Text to Voice

A Chrome extension (Manifest V3) that reads selected text aloud using the
browser's built-in Web Speech API. No server, no account, no network calls.

## Features

- **Right-click → "Text to voice"** on any selected text to hear it.
- **Keyboard shortcuts**
  | Action | Windows / Linux | macOS |
  | --- | --- | --- |
  | Start reading the selection | `Ctrl+Shift+3` | `Control+Shift+3` |
  | Stop reading | `Ctrl+Shift+2` | `Control+Shift+2` |

  Remap them at `chrome://extensions/shortcuts`.
- **Popup settings** (click the toolbar icon): pitch, rate and volume, saved
  with `chrome.storage.sync` so they follow your Chrome profile.

## Install (unpacked)

1. Clone this repository.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and select the project folder.
4. Select text on any `http`/`https` page and right-click → **Text to voice**.

Pages opened before installing need a reload so the content script is injected.
It does not run on `chrome://` pages or the Chrome Web Store.

## Project layout

```
speakit/
├── manifest.json     Extension manifest (MV3): permissions, service worker,
│                     content script, popup, icons, keyboard commands
├── dashboard.html    Toolbar popup: pitch / rate / volume settings form
├── js/               Extension scripts + vendored jQuery/Bootstrap  → js/README.md
└── img/              Toolbar and store icons (16–128 px)          → img/README.md
```

## How it works

```
context menu / Ctrl+Shift+3 ──► js/background.js (service worker)
                                   │  {action:'speak'} / {action:'stop'}
                                   ▼
                                js/content.js (in every page frame)
                                   │  reads chrome.storage.sync "settings"
                                   ▼
                                window.speechSynthesis.speak() / cancel()

dashboard.html + js/optionpage.js ──► chrome.storage.sync "settings"
```

- `background.js` registers the context menu and keyboard commands and forwards
  them to the content script of the relevant tab.
- `content.js` reads the selection in its own frame (frames with no selection
  do nothing), applies the saved settings, and speaks it.
- `optionpage.js` loads and saves the settings shown in the popup.

See [js/README.md](js/README.md) for per-script details and the storage format.

## Permissions

| Permission | Why |
| --- | --- |
| `contextMenus` | Adds the "Text to voice" right-click item |
| `storage` | Saves pitch / rate / volume |

The content script matches `http://*/*` and `https://*/*` so it can read the
current selection.

## Development

There is no build step: edit the files and click the reload icon on the
extension's card in `chrome://extensions`. Quick checks:

```bash
node --check js/background.js && node --check js/content.js && node --check js/optionpage.js
```

```bash
python3 -m json.tool manifest.json > /dev/null
```

## Changelog

### 1.1
- Migrated to Manifest V3 (service worker background, `action` popup);
  Chrome no longer runs MV2 extensions.
- Fixed: keyboard shortcuts never registered (missing semicolon broke
  `background.js`).
- Fixed: "Stop" shortcut called a non-existent `chrome.ttl` API; it now stops
  speech in the page.
- Fixed: pitch/rate/volume settings were ignored (passed to the
  `SpeechSynthesisUtterance` constructor, which only accepts text).
- Fixed: crash in the popup and content script before settings were first saved.
- Fixed: popup stylesheet never loaded (`<style href>` → `<link>`).
- Removed unused `background.html`, `web_accessible_resources`, and the
  `tabs`/`tts` permissions.
