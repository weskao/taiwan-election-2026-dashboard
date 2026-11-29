#!/usr/bin/env python3
"""Regenerate the brand family from one square PNG or WebP."""
import os
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path
from PIL import Image, ImageDraw, ImageChops

ROOT = Path(__file__).resolve().parents[1]
BG = '#25152f'
R = Image.Resampling.LANCZOS

def save(im, path):
    path.parent.mkdir(parents=True, exist_ok=True)
    im.save(path, optimize=True)

def text(path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(value, encoding='utf-8')

def tile(im, size, circle=False):
    out = im.resize((size, size), R).convert('RGBA')
    mask = Image.new('L', (size*4, size*4))
    draw = ImageDraw.Draw(mask)
    bounds = (0, 0, size*4-1, size*4-1)
    if circle:
        draw.ellipse(bounds, fill=255)
    else:
        draw.rounded_rectangle(bounds, radius=round(size*.249*4), fill=255)
    out.putalpha(ImageChops.multiply(out.getchannel('A'), mask.resize(out.size, R)))
    return out

def opaque(im):
    out = Image.new('RGB', im.size, BG)
    out.paste(im, (0,0), im.getchannel('A'))
    return out

def inset(im, size, transparent=False):
    out = Image.new('RGBA' if transparent else 'RGB', (size,size), (0,0,0,0) if transparent else BG)
    width = round(size*.52)
    mark = tile(im, width)
    offset = (size-width)//2
    if transparent:
        out.alpha_composite(mark, (offset,offset))
    else:
        out.paste(mark, (offset,offset), mark)
    return out

def convert(folder):
    # Explicit portable mode for CI; the default is the maintainer's converter.
    if os.environ.get('ICON_CONVERTER') == 'pillow':
        for path in folder.glob('*.png'):
            with Image.open(path) as im:
                im.save(path.with_suffix('.webp'), quality=90, method=6)
    elif shutil.which('towebp'):
        subprocess.run(['towebp', str(folder)], check=True)
    elif Path('/bin/zsh').is_file():
        subprocess.run(['/bin/zsh', '-ic', 'command -v towebp >/dev/null || exit 127; towebp "$1"', 'atlas-icons', str(folder)], check=True)
    else:
        raise RuntimeError('towebp not found; expose your command or explicitly use ICON_CONVERTER=pillow.')

def generate(source, stage):
    with Image.open(source) as src:
        if src.format not in ('PNG','WEBP') or src.width != src.height or src.width < 512:
            raise ValueError('Use a square PNG or WebP of at least 512px (1024px recommended).')
        preserve = src.format == 'WEBP' and src.size == (1024,1024)
        im = src.convert('RGBA').resize((1024,1024), R)
    pending = stage/'convert'
    pending.mkdir()
    master = stage/'assets/branding/master.webp'
    master.parent.mkdir(parents=True)
    if preserve:
        shutil.copyfile(source, master)
    else:
        save(im, pending/'master.png')
    for n in (192,512):
        save(tile(im,n), pending/f'icon-{n}.png')
    convert(pending)
    for name, n, destination in [('master',1024,master), *[(f'icon-{n}',n,stage/f'public/icon-{n}.webp') for n in (192,512)]]:
        if name == 'master' and preserve:
            path = master
        else:
            path = pending/f'{name}.webp'
        with Image.open(path) as check:
            check.load()
            if check.format != 'WEBP' or check.size != (n,n):
                raise ValueError(f'Invalid converted asset: {path}')
        if path != destination:
            destination.parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(path,destination)
    public = stage/'public'
    save(inset(im,512),public/'icon-maskable-512.png')
    save(opaque(im).resize((180,180),R),public/'apple-touch-icon.png')
    tile(im,48).save(public/'favicon.ico',sizes=[(16,16),(32,32),(48,48)])
    ios = stage/'assets/native/ios/AppIcon.appiconset'
    save(opaque(im),ios/'AppIcon-1024.png')
    text(ios/'Contents.json','{"images":[{"filename":"AppIcon-1024.png","idiom":"universal","platform":"ios","size":"1024x1024"}],"info":{"author":"xcode","version":1}}\n')
    android = stage/'assets/native/android/res'
    folder = android/'mipmap-xxxhdpi'
    save(tile(im,192),folder/'ic_launcher.png')
    save(tile(im,192,True),folder/'ic_launcher_round.png')
    save(inset(im,432,True),folder/'ic_launcher_foreground.png')
    xml = """<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@color/atlas_launcher_background" />
    <foreground android:drawable="@mipmap/ic_launcher_foreground" />
</adaptive-icon>
"""
    for name in ('ic_launcher','ic_launcher_round'):
        text(android/'mipmap-anydpi-v26'/f'{name}.xml',xml)
    text(android/'values/atlas_launcher_colors.xml',f'<?xml version="1.0" encoding="utf-8"?>\n<resources><color name="atlas_launcher_background">{BG}</color></resources>\n')
    for path in stage.rglob('*.png'):
        with Image.open(path) as check:
            check.verify()

def main():
    source = Path(sys.argv[1]) if len(sys.argv)>1 and sys.argv[1] else ROOT/'assets/branding/master.webp'
    with tempfile.TemporaryDirectory(prefix='atlas-icons-') as tmp:
        stage = Path(tmp)
        generate(source,stage)
        # Only publish once every image has been rendered and decoded.
        for folder in ('public','assets'):
            for path in (stage/folder).rglob('*'):
                if path.is_file():
                    dst = ROOT/path.relative_to(stage)
                    dst.parent.mkdir(parents=True,exist_ok=True)
                    shutil.copyfile(path,dst)
        for old in ('favicon.svg','icon-192.png','icon-512.png','icon-maskable-512.webp', *[f'brand-{n}.{ext}' for n in (32,64,96) for ext in ('png','webp')], *[f'favicon-{n}.{ext}' for n in (16,32,48) for ext in ('png','webp')]):
            (ROOT/'public'/old).unlink(missing_ok=True)
        (ROOT/'assets/branding/master.png').unlink(missing_ok=True)
        for density in ('mdpi','hdpi','xhdpi','xxhdpi'):
            for name in ('ic_launcher','ic_launcher_round','ic_launcher_foreground'):
                (ROOT/f'assets/native/android/res/mipmap-{density}/{name}.png').unlink(missing_ok=True)
    print('Updated shared web, PWA, Apple and native launcher icons.')

if __name__ == '__main__':
    main()
