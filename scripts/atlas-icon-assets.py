#!/usr/bin/env python3
"""Render all platform icon assets from one square PNG. WebP is produced by towebp."""
import argparse
import json
from pathlib import Path
from PIL import Image, ImageDraw, ImageOps

BACKGROUND = '#25152f'
DENSITIES = [('mdpi', 48, 108), ('hdpi', 72, 162), ('xhdpi', 96, 216), ('xxhdpi', 144, 324), ('xxxhdpi', 192, 432)]
WEB = {**{f'brand-{n}': n for n in (32, 64, 96)}, **{f'favicon-{n}': n for n in (16, 32, 48)}, 'icon-192': 192, 'icon-512': 512, 'icon-maskable-512': 512}
R = Image.Resampling.LANCZOS

def save(im, path):
    path.parent.mkdir(parents=True, exist_ok=True)
    im.save(path, format='PNG', optimize=True)

def text(path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(value, encoding='utf-8')

def shape(im, size, round_icon=False):
    out = im.resize((size, size), R).convert('RGBA')
    mask = Image.new('L', (size*4, size*4)); d = ImageDraw.Draw(mask)
    bounds=(0,0,size*4-1,size*4-1)
    if round_icon: d.ellipse(bounds,fill=255)
    else: d.rounded_rectangle(bounds,radius=round(size*4*.249),fill=255)
    out.putalpha(mask.resize((size,size),R)); return out

def inset(im, size, fraction, transparent=False):
    canvas=Image.new('RGBA' if transparent else 'RGB',(size,size),(0,0,0,0) if transparent else BACKGROUND)
    width=round(size*fraction); tile=shape(im,width); offset=(size-width)//2
    if transparent: canvas.alpha_composite(tile,(offset,offset))
    else: canvas.paste(tile,(offset,offset),tile)
    return canvas

def render(source, stage):
    with Image.open(source) as src:
        if src.format!='PNG' or src.width!=src.height or src.width<512: raise ValueError('Use a square PNG of at least 512px (1024px recommended).')
        img=Image.new('RGB',src.size,BACKGROUND); rgba=src.convert('RGBA'); img.paste(rgba,(0,0),rgba)
    img=img.resize((1024,1024),R)
    save(img,stage/'master.png')
    for name,size in WEB.items():
        asset=inset(img,size,.55) if 'maskable' in name else shape(img,size)
        save(asset,stage/'convert'/f'{name}.png')
        # Platform fallbacks are preserved separately: towebp may delete its inputs.
        if name.startswith(('favicon-','icon-')): save(asset,stage/'public'/f'{name}.png')
    save(img.resize((180,180),R),stage/'public/apple-touch-icon.png')
    ico=shape(img,48); ico.save(stage/'public/favicon.ico',sizes=[(16,16),(32,32),(48,48)])
    ios=stage/'native/ios/AppIcon.appiconset'; save(img,ios/'AppIcon-1024.png')
    text(ios/'Contents.json',json.dumps({'images':[{'filename':'AppIcon-1024.png','idiom':'universal','platform':'ios','size':'1024x1024'}],'info':{'author':'xcode','version':1}},indent=2)+'\n')
    android=stage/'native/android/res'
    for density,size,foreground in DENSITIES:
        folder=android/f'mipmap-{density}'
        save(shape(img,size),folder/'ic_launcher.png')
        save(shape(img,size,True),folder/'ic_launcher_round.png')
        save(inset(img,foreground,.52,True),folder/'ic_launcher_foreground.png')
    xml='''<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@color/atlas_launcher_background" />
    <foreground android:drawable="@mipmap/ic_launcher_foreground" />
</adaptive-icon>
'''
    for name in ('ic_launcher','ic_launcher_round'): text(android/'mipmap-anydpi-v26'/f'{name}.xml',xml)
    text(android/'values/atlas_launcher_colors.xml',f'<?xml version="1.0" encoding="utf-8"?>\n<resources><color name="atlas_launcher_background">{BACKGROUND}</color></resources>\n')

def validate(stage):
    for name,size in WEB.items():
        file=stage/'convert'/f'{name}.webp'
        with Image.open(file) as im:
            im.load()
            if im.format!='WEBP' or im.size!=(size,size): raise ValueError(f'Invalid WebP: {file}')
            if 'maskable' in name and im.convert('RGBA').getchannel('A').getextrema()!=(255,255): raise ValueError('Maskable icon must be opaque')
    for file in (stage/'native').rglob('*.png'):
        with Image.open(file) as im: im.verify()

if __name__=='__main__':
    p=argparse.ArgumentParser(); p.add_argument('mode',choices=['render','validate']); p.add_argument('stage',type=Path); p.add_argument('source',type=Path,nargs='?'); a=p.parse_args()
    if a.mode=='render': render(a.source,a.stage)
    else: validate(a.stage)
