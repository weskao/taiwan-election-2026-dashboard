# Election Watch brand artwork

The canonical source is `master.webp` (1024 × 1024), supplied in commit fa71f931. The illustrative map, ballot and analytics are decorative, not actual results, district boundaries or party colors.

## Update from one file

```sh
make icons ICON_SOURCE="$HOME/Downloads/new-icon.png"
# or use an already converted WebP:
make icons ICON_SOURCE="$HOME/Downloads/new-icon.webp"
npm test
npm run build
```

Use a square image at least 512px, ideally 1024px; no presentation background or year text. Without ICON_SOURCE, the committed master is used. A 1024px WebP input is retained byte-for-byte. The renderer requires Python 3.9+ and Pillow (development only); if needed:

```sh
python3 -m venv "$HOME/.venvs/atlas-icons"
"$HOME/.venvs/atlas-icons/bin/python" -m pip install Pillow
export ICON_PYTHON="$HOME/.venvs/atlas-icons/bin/python"
```

The default converter is your `towebp` command, accepting a temporary directory and producing same-basename WebP files; executable or interactive macOS zsh function/alias works. It may delete staged PNGs without affecting Apple PNG outputs. For portable CI or development without the personal command, explicitly run `ICON_CONVERTER=pillow make icons`. The script checks dimensions and alpha (opaque maskable, transparent Android corners) before publishing; no automatic Git commit, push or deployment. The HTML, Vue and manifest use fixed filenames, so future changes need no code edits.

## Minimal asset family

| Path | Use |
| --- | --- |
| public/icon-192.webp | Shared header (32 CSS px), browser favicon, PWA 192px |
| public/icon-512.webp | PWA 512px |
| public/icon-maskable-512.webp | Opaque inset PWA maskable WebP icon |
| public/apple-touch-icon.png | Opaque 180px iOS home-screen icon |
| public/favicon.ico | 16/32/48px fallback in one file |
| assets/native/ | Minimal Android launcher, round, adaptive WebP resources and iOS 1024px PNG AppIcon |

Do not add separate 1x/2x/3x header assets or duplicate PNG/WebP variants without a platform requirement. The browser and launcher scale the supplied images. The shared header supports GitHub Pages base paths and all hash routes. Clear existing cached favicons or reinstall the PWA if an older icon remains visible.

```sh
git add -A -- public assets/branding assets/native
git commit -m "chore(branding): refresh Election Watch icons"
git push origin develop
```
