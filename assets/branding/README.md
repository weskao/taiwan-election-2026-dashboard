# Election Atlas brand artwork

The source is `master.png`: a square 1024px, year-free, illustrated map, ballot and analytics mark. Its rainbow artwork is decorative, not a party legend or an election result; the dashboard's existing theme and real party colors are unchanged.

## Regenerate

Install Pillow in a local Python environment if necessary (no project runtime dependency):

```sh
python3 -m venv "$HOME/.venvs/atlas-icons"
"$HOME/.venvs/atlas-icons/bin/python" -m pip install Pillow
export ICON_PYTHON="$HOME/.venvs/atlas-icons/bin/python"
```

Run from the repository root:

```sh
make icons ICON_SOURCE="$HOME/Downloads/new-icon.png"
npm test
npm run build
```

Input must be a square PNG (at least 512px; 1024px recommended), without external presentation padding or text. `make icons` without a source uses the committed master. The script renders PNGs to a temporary directory, invokes the user's existing `towebp "$STAGE/convert"` command, verifies every WebP decodes at the expected size, then copies assets. It also supports a `towebp` alias or function defined in interactive macOS zsh. It does not commit or push automatically. The converter must output same-basename `.webp` files next to its inputs. PNG inputs can be removed by the converter because they are staged separately.

## Outputs

- Header: WebP 32/64/96px, selected by pixel density; 32 CSS px.
- Tabs/bookmarks: WebP and PNG 16/32/48px, plus multi-size ICO fallback.
- PWA: WebP and PNG 192/512px, opaque 512px maskable version with inset art. Apple touch icon: opaque PNG 180px.
- iOS: opaque 1024px PNG and modern Xcode universal AppIcon catalog.
- Android: PNG launcher/round and adaptive foregrounds (mdpi through xxxhdpi), adaptive XML and background color. See `assets/native/README.md`.

The site uses Vite base-relative header URLs and Vite-processed favicon links. Installed icons can remain cached by the OS/browser; reinstall or clear the icon cache for review. All five routes share the header. A favicon may appear visually simplified at 16px due to resolution. Verify on actual launchers and browsers; the export generator does not perform native builds.
