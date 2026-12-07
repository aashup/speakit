# js/

Scripts for the "Text to voice" Chrome extension, plus vendored third-party
libraries used by the popup (`dashboard.html`).

## Own scripts

### background.js (service worker)

Registered in `manifest.json` as `"background": {"service_worker": "js/background.js"}`.
Plain top-level code with no DOM or `window`.

- Creates the context-menu item `text-to-voice` ("Text to voice", shown on a
  selection) in `chrome.runtime.onInstalled`, so it is not created again
  each time the worker restarts.
- On a click of that menu item, sends `{action: 'speak'}` to the clicked tab.
- On keyboard commands, sends to the active tab of the current window:
  - `start-ttl` sends `{action: 'speak'}`
  - `stop-ttl` sends `{action: 'stop'}`
- Sends with a callback that reads `chrome.runtime.lastError`, so pages with no
  content script (e.g. `chrome://`) fail silently.
- Receives no messages.

### content.js (content script)

Injected into pages (all frames). Receives:

- `{action: 'speak'}`: reads the selection in its own frame. If it is empty
  it does nothing, so only the frame holding the selection speaks. Otherwise
  it loads `settings` from storage, cancels any speech in progress and speaks
  the text with `window.speechSynthesis`, applying `pitch`, `rate` and `volume`.
- `{action: 'stop'}`: calls `speechSynthesis.cancel()`.

Sends no messages.

### optionpage.js (popup script)

Loaded by `dashboard.html` after jQuery. Works on the selects `#pitch`,
`#rate`, `#volume` and the buttons `#save`, `#default`.

- On open, fills the selects from the saved `settings` (or the defaults).
- **Save** writes the selected values to storage and shows an alert.
- **Default** resets the selects to `1`. It does not save until **Save** is clicked.

## Storage

`chrome.storage.sync`, key `settings`:

```js
{ settings: { pitch: '1', rate: '1', volume: '1' } }
```

Values are saved as strings from the selects; `content.js` converts them with
`Number()`. If nothing has been saved yet, both scripts fall back to
`pitch: 1, rate: 1, volume: 1`.

## Message flow

```
context menu "text-to-voice" --+
command "start-ttl" -----------+--> background.js --{action:'speak'}--> content.js --> speechSynthesis.speak()
command "stop-ttl" ------------+                  --{action:'stop'}---> content.js --> speechSynthesis.cancel()

dashboard.html + optionpage.js --> chrome.storage.sync "settings" <-- read by content.js on each speak
```

## Vendored third-party files

| File | Library | Used? |
| --- | --- | --- |
| `jquery-3.3.1.min.js` | jQuery 3.3.1 | Yes, by `dashboard.html` (required by `optionpage.js`) |
| `bootstrap.min.css` | Bootstrap 4 CSS | Yes, by `dashboard.html` |
| `bootstrap.min.js` | Bootstrap 4 JS | No |
| `jquery-3.2.1.slim.min.js` | jQuery 3.2.1 slim | No |

The unused files are not referenced anywhere in the extension and could be
removed. Do not edit the vendored files; replace them with upstream copies to
update.
