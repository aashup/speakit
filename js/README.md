# js/

Scripts for the SpeakIt extension, plus vendored third-party libraries used by
the popup (`dashboard.html`).

| Script | Runs in | Purpose |
| --- | --- | --- |
| `background.js` | Service worker | Context menu and keyboard shortcuts → `speak` / `stop` |
| `content.js` | Every page frame | Speaks the selection |
| `kruti.js` | Every page frame (+ Node) | Unicode → Kruti Dev converter |
| `page-tools.js` | Every page frame (popup talks to the top frame) | Kruti widget, copy unlock, form scan/fill |
| `optionpage.js` | Popup | Voice settings |
| `tools-popup.js` | Popup | Hindi tools buttons and form profiles |

Content scripts are loaded in this order (see `manifest.json`):
`content.js`, `kruti.js`, `page-tools.js`. `page-tools.js` uses the global
`KRUTI` that `kruti.js` defines.

## background.js (service worker)

- Creates the context-menu item `text-to-voice` (shown on a selection) in
  `chrome.runtime.onInstalled`, so it isn't created again when the worker restarts.
- Context-menu click → sends `{action: 'speak'}` to that tab.
- Shortcut `start-ttl` → `{action: 'speak'}`, `stop-ttl` → `{action: 'stop'}`,
  both to the active tab.
- Reads `chrome.runtime.lastError` so pages without content scripts fail quietly.

## content.js (speech)

- `{action: 'speak'}`: reads the selection in its own frame. If it's empty,
  does nothing (so only the frame holding the selection speaks). Otherwise loads
  `settings`, cancels any speech in progress and speaks with
  `window.speechSynthesis`, applying pitch, rate and volume.
- `{action: 'stop'}`: `speechSynthesis.cancel()`.

## kruti.js (converter)

`KRUTI.convert(text)` converts Unicode Hindi to Kruti Dev 010. Steps:

1. Normalize to NFC (nukta letters become consonant + ़).
2. Move each reph (र् at the start of a cluster) to after the cluster and its
   vowel signs, as a marker that becomes `Z`.
3. Move each short-i matra (ि) to before its whole consonant cluster (`f`).
4. Longest-match lookup against a table of conjuncts, half consonants
   (`C्`), `C्र` forms, nukta forms, letters, signs, digits and punctuation.
   Anything not in the table (spaces, Latin text, newlines) passes through.

Also works under Node (`module.exports`); tests are in `test/kruti.test.js`.

## page-tools.js (on-page tools)

Messages are sent by `tools-popup.js` with `{frameId: 0}`, so only the top
frame answers. Every reply is `{ok: true, ...}`.

| Message | Reply | Effect |
| --- | --- | --- |
| `{action: 'kruti_widget'}` | `{ok}` | Adds the converter panel (in a Shadow DOM), or shows/hides it if already there |
| `{action: 'unlock_copy'}` | `{ok}` | Stops page handlers for copy, cut, paste, contextmenu, selectstart and dragstart; forces `user-select: text` |
| `{action: 'form_scan'}` | `{ok, fields: [{key, label, kind, value}]}` | Lists form fields and their current values |
| `{action: 'form_fill', data: {key: value}}` | `{ok, count}` | Writes values into matching fields and fires `input` and `change` |

Form fields:

- Skipped: `hidden`, `submit`, `button`, `reset`, `image`, `file`, `password`, and disabled fields.
- `key` is `name`, else `id`, else `field_<position>`. Same-name checkboxes get
  `name=value`; a radio group is one field keyed by its name.
- `kind` and saved `value`:

  | kind | value |
  | --- | --- |
  | `text` (inputs, textarea, single select) | string |
  | `checkbox` | boolean (checked) |
  | `radio` | value of the checked radio, or `''` |
  | `multi` (multi-select) | array of selected values |

- `label` comes from `aria-label`, then the field's `<label>`, then `placeholder`,
  then the key (a radio group uses its `<legend>`).
- Text values are written with the element's native `value` setter so
  framework-controlled inputs (React) pick up the change.

## optionpage.js (voice settings)

Uses jQuery. On open, fills `#pitch`, `#rate`, `#volume` from `settings` (or
defaults). **Save** stores them; **Default** resets the selects to 1 without
saving. Messages go to `#status`.

## tools-popup.js (Hindi tools and profiles)

- **Open Kruti Dev converter** → `kruti_widget`, then closes the popup.
- **Unlock copy & paste** → `unlock_copy`.
- **Scan** → `form_scan`, then shows a checklist of fields with their values.
- **Save profile** → stores the ticked fields under the given name (asks before
  replacing an existing profile).
- **Fill** → `form_fill` with that profile; **Del** → deletes it after confirming.
- If the page has no content script, shows an error in `#status` instead.

## Storage

| Area | Key | Shape | Written by |
| --- | --- | --- | --- |
| `chrome.storage.sync` | `settings` | `{pitch, rate, volume}` (strings, default `'1'`) | `optionpage.js` |
| `chrome.storage.local` | `formProfiles` | `{profileName: {fieldKey: value}}` | `tools-popup.js` |

## Vendored third-party files

| File | Library | Used? |
| --- | --- | --- |
| `jquery-3.3.1.min.js` | jQuery 3.3.1 | Yes, by `optionpage.js` |
| `bootstrap.min.css` | Bootstrap 4 CSS | Yes, popup styling |
| `bootstrap.min.js` | Bootstrap 4 JS | No |
| `jquery-3.2.1.slim.min.js` | jQuery 3.2.1 slim | No |

The unused files aren't referenced anywhere and could be removed. Don't edit
vendored files; replace them with upstream copies to update.
