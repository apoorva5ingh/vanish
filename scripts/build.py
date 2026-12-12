# © 2026 Apoorva Deep Singh. All rights reserved.
"""Build Firefox mirror and release archives without third-party dependencies."""
import json, shutil, zipfile
from pathlib import Path
root=Path(__file__).resolve().parents[1]; src=root/'extension'; dest=root/'firefox'
# Generate CSS shipped by the manifest (not subject to page inline-style CSP).
c=json.loads((src/'config.json').read_text());copyright=c['copyright'];version=c['version']
css=[f'/* {copyright} */']
for mode,selectors in [('yt',c['youtube']['cosmetic']),('general',c['general']['cosmetic'])]:
    if selectors: css.append(',\n'.join(f':root[data-vanish-mode="{mode}"][data-vanish-version="{version}"] {selector}' for selector in selectors)+' { display: none !important; }')
(src/'content'/'cosmetic.css').write_text('\n'.join(css)+'\n')
(src/'content'/'bundled-version.js').write_text(f'/* {copyright} */\nglobalThis.VanishBundledVersion = {version};\n')
m=json.loads((src/'manifest.json').read_text());m['content_scripts'][0]['js']=['common.js','content/bundled-version.js','content/filter.js'];m['content_scripts'][0]['css']=['content/cosmetic.css'];(src/'manifest.json').write_text(json.dumps(m,indent=2,ensure_ascii=False)+'\n')
dest.mkdir(exist_ok=True)
for item in src.iterdir():
    target=dest/item.name
    if item.is_dir(): shutil.copytree(item,target,dirs_exist_ok=True)
    else: shutil.copy2(item,target)
m=json.loads((src/'manifest.json').read_text()); m.pop('minimum_chrome_version',None);m['background']={'scripts':['common.js','background.js']};m['browser_specific_settings']={'gecko':{'id':'vanish@apoorva5ingh.github.io','strict_min_version':'128.0','data_collection_permissions':{'required':['none']}}}
(dest/'manifest.json').write_text(json.dumps(m,indent=2)+'\n')
dist=root/'dist';dist.mkdir(exist_ok=True)
for folder in (src,dest):
    with zipfile.ZipFile(dist/f'vanish-{ "chromium" if folder==src else "firefox"}.zip','w',zipfile.ZIP_DEFLATED) as z:
        for p in sorted(folder.rglob('*')):
            if p.is_file() and p.name!='README.md': z.write(p,p.relative_to(folder))
