#!/usr/bin/env python3
"""Initial integration. Preserve unrelated project changes; fail on unfamiliar markup."""
import json, re
from pathlib import Path
root=Path.cwd()

def edit(path, transform):
    p=root/path; old=p.read_text(encoding='utf-8'); new=transform(old)
    if new!=old: p.write_text(new,encoding='utf-8')

def index(s):
    assert re.search(r'<link\s+rel="icon"[^>]*>',s), 'Existing favicon markup not found'
    icons='<link rel="icon" type="image/x-icon" href="/favicon.ico">'
    icons+=''.join(f'<link rel="icon" type="image/{fmt}" sizes="{n}x{n}" href="/favicon-{n}.{fmt}">' for fmt in ('png','webp') for n in (16,32,48))
    s=re.sub(r'<link\s+rel="icon"[^>]*>','',s)
    return s.replace('</head>',icons+'</head>',1)

def header(s):
    s,n=re.subn(r"const brandIcon\s*=.*\n", "const brandIcon=import.meta.env.BASE_URL+'brand-32.webp'\n",s,count=1); assert n,'Unknown header brand binding'
    s=re.sub(r'^const brandIconSrcset\s*=.*\n','',s,flags=re.M)
    s=s.replace("const brandIcon=import.meta.env.BASE_URL+'brand-32.webp'\n", "const brandIcon=import.meta.env.BASE_URL+'brand-32.webp'\nconst brandIconSrcset=[brandIcon+' 1x',import.meta.env.BASE_URL+'brand-64.webp 2x',import.meta.env.BASE_URL+'brand-96.webp 3x'].join(', ')\n")
    s=re.sub(r'\s+:srcset="brandIconSrcset"','',s); assert ':src="brandIcon"' in s
    return s.replace(':src="brandIcon"', ':src="brandIcon" :srcset="brandIconSrcset"',1)

def manifest(s):
    obj=json.loads(s)
    obj['icons']=[{'src':f'{name}.{fmt}','sizes':f'{size}x{size}','type':f'image/{fmt}','purpose':purpose} for fmt in ('png','webp') for name,size,purpose in [('icon-192',192,'any'),('icon-512',512,'any'),('icon-maskable-512',512,'maskable')]]
    return json.dumps(obj,indent=2,ensure_ascii=False)+'\n'

def makefile(s):
    if re.search(r'^icons:',s,re.M): raise SystemExit('Existing icons target: review before replacing.')
    return s+'\n.PHONY: icons\nicons: ## `make icons ICON_SOURCE=/path/icon.png`: regenerate all brand icons using towebp\n\tbash scripts/update-icons.sh "$(ICON_SOURCE)"\n'

def e2e(s):
    if 'brand-32.webp' in s or 'brand-(32|64|96)' in s: return s
    anchor="    await expect(page.getByRole('heading',{level:1})).toBeVisible()\n    if(['overview','council','mayor'].includes(route))"
    assert anchor in s, 'Five-route visual review changed; inspect before integrating.'
    return s.replace(anchor,"""    await expect(page.getByRole('heading',{level:1})).toBeVisible()
    const brand=page.locator('header img[aria-hidden="true"][width="32"][height="32"]')
    await expect(brand).toBeVisible()
    await expect.poll(()=>brand.evaluate((image:HTMLImageElement)=>image.complete&&image.naturalWidth>0&&/\\/brand-(32|64|96)\\.webp$/.test(new URL(image.currentSrc).pathname))).toBe(true)
    const brandBox=await brand.boundingBox()
    expect(brandBox?.width).toBe(32)
    expect(brandBox?.height).toBe(32)
    if(['overview','council','mayor'].includes(route))""",1)

def todo(s):
    heading='## Election Atlas 品牌圖示'
    assert heading in s
    start=s.index(heading); end=s.find('\n\n',start+len(heading)); end=s.find('\n\n',end+2)
    assert end>start
    block=heading+'''

- [x] Install the year-free illustrated 3D brand mark and responsive WebP header assets (1x/2x/3x).
- [x] Update browser favicon, Windows ICO fallback, Apple touch icon, PWA any/maskable icons and native Android/iOS export assets.
- [x] Add reusable `make icons ICON_SOURCE=...` with `towebp` and asset validation; preserve platform-required PNG files.
- [x] Add icon regression tests and five-route browser checks.
- [ ] Verify the latest full CI and native physical-device installation; confirm small-size recognizability.'''
    return s[:start]+block+s[end:]

def append(s,marker,value): return s if marker in s else s+'\n'+value+'\n'
edit('index.html',index); edit('src/components/layout/AppHeader.vue',header); edit('public/manifest.webmanifest',manifest)
edit('Makefile',makefile); edit('e2e/visual-review.spec.ts',e2e); edit('TODO.md',todo)
edit('CLAUDE.md',lambda s:append(s,'make icons ICON_SOURCE=', '- Regenerate brand artwork with `make icons ICON_SOURCE=/path/icon.png` from a square, year-free master PNG. Use `towebp` for header/favicons/PWA and retain PNG/ICO compatibility and native platform exports. Keep 32 CSS px header size, Vite base-relative URLs, opaque maskable/iOS icons and separate Android adaptive resources. Do not alter semantic controls or party data. Validate asset dimensions, unit tests, build and cross-device loading; physical native integration is separate.'))
edit('README.md',lambda s:append(s,'assets/branding/README.md','## 品牌圖示\n\n使用 `make icons ICON_SOURCE=/path/icon.png` 重新產生各平台圖示；詳見 [品牌圖示維護與原生匯出](assets/branding/README.md)。'))
edit('DESIGN.md',lambda s:append(s,'decorative multicolor brand artwork','- The illustrated app/launcher mark may use decorative multicolor brand artwork to represent the map, ballot and analytics. Its hues are not party encodings or real election results; the existing warm dashboard theme, controls, chart legends and official party colors remain unchanged.'))
