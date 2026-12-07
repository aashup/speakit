# Icons

Extension icons, referenced from `manifest.json`. Sizes verified with
`sips -g pixelWidth -g pixelHeight img/*.png`.

| File           | Size (px) | Referenced in `manifest.json`                  |
| -------------- | --------- | ---------------------------------------------- |
| `icon_16.png`  | 16 x 16   | `icons["16"]`, `action.default_icon["16"]`     |
| `icon_32.png`  | 32 x 32   | `icons["32"]`, `action.default_icon["32"]`     |
| `icon_64.png`  | 64 x 64   | `icons["64"]`, `action.default_icon["64"]`     |
| `icon_128.png` | 128 x 128 | `icons["128"]`, `action.default_icon["128"]`   |

`icons` is used on the extensions page, the Chrome Web Store and install
prompts; `action.default_icon` is the toolbar button. Chrome picks the
closest size for the display density.
