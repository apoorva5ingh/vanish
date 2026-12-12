# © 2026 Apoorva Deep Singh. All rights reserved.
"""Optional local Chromium smoke test. Requires playwright and Chromium; no external sites."""
import tempfile,os
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1];ext=root/'extension'
with tempfile.TemporaryDirectory() as tmp, sync_playwright() as p:
    context=p.chromium.launch_persistent_context(tmp,executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'),headless=True,ignore_default_args=['--disable-extensions'],args=['--no-sandbox',f'--disable-extensions-except={ext}',f'--load-extension={ext}'])
    worker=context.service_workers[0] if context.service_workers else context.wait_for_event('serviceworker',timeout=15000)
    eid=worker.url.split('/')[2]
    page=context.new_page();page.goto(f'chrome-extension://{eid}/options/index.html');page.wait_for_function("document.querySelector('#configStatus').textContent.includes('v1')",timeout=20000)
    def send(t,**kwargs):return page.evaluate('(m)=>chrome.runtime.sendMessage(m)',{'type':t,**kwargs})
    assert send('status')['ok'];assert send('patch',value={'remoteEnabled':False})['ok']
    assert send('patch',value={'enabled':False})['ok'];assert worker.evaluate('chrome.declarativeNetRequest.getEnabledRulesets()')==[]
    assert send('patch',value={'enabled':True})['ok'];assert len(worker.evaluate('chrome.declarativeNetRequest.getEnabledRulesets()'))==3
    assert send('site',host='example.test',disabled=True)['ok'];assert len(worker.evaluate('chrome.declarativeNetRequest.getDynamicRules()'))==2
    assert send('site',host='example.test',disabled=False)['ok']
    # Synthetic HTTP site and simulated ad container (no third-party traffic).
    context.route('https://example.test/**',lambda route:route.fulfill(status=200,content_type='text/html',body='<html><body><div class="adsbygoogle">Ad</div><main>Content</main></body></html>'))
    tab=context.new_page();tab.goto('https://example.test/');tab.wait_for_function("getComputedStyle(document.querySelector('.adsbygoogle')).display==='none'",timeout=10000)
    tab.wait_for_timeout(500);assert send('status')['value']['total']>=1
    assert send('site',host='example.test',disabled=True)['ok'];tab.wait_for_function("getComputedStyle(document.querySelector('.adsbygoogle')).display!=='none'",timeout=10000)
    assert send('reset')['ok'];assert send('status')['value']['total']==0
    popup=context.new_page();popup.goto(f'chrome-extension://{eid}/popup/index.html');popup.wait_for_function("!document.querySelector('#master').disabled")
    print('Chromium smoke: manifest loaded; options, popup, rules toggle, allowlist, cosmetic hide/restore, local counter and reset passed.')
    context.close()
