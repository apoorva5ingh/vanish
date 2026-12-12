# © 2026 Apoorva Deep Singh. All rights reserved.
import json,struct
from pathlib import Path
root=Path(__file__).resolve().parents[1]
for folder in ('extension','firefox'):
    d=root/folder;m=json.loads((d/'manifest.json').read_text());assert m['manifest_version']==3
    paths=[*m['icons'].values(),m['action']['default_popup'],m['options_ui']['page']]
    paths+=m['background'].get('scripts',[m['background'].get('service_worker')]);paths += [p for c in m['content_scripts'] for p in c['js']+c.get('css',[])]
    ids=set();n=0
    for rs in m['declarative_net_request']['rule_resources']:
        paths.append(rs['path']);rules=json.loads((d/rs['path']).read_text())
        for rule in rules:
            assert rule['id'] not in ids;ids.add(rule['id']);assert rule['action']['type']=='block';assert 'main_frame' not in rule['condition']['resourceTypes'];n+=1
    for p in paths: assert (d/p).is_file(),p
    for state in ('on','off'):
        for size in (16,32,48,128):
            raw=(d/'icons'/f'{state}-{size}.png').read_bytes();assert raw[:8]==b'\x89PNG\r\n\x1a\n' and struct.unpack('>II',raw[16:24])==(size,size)
    print(f'{folder}: {n} rules, manifest paths and PNGs validated')
