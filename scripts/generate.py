# © 2026 Apoorva Deep Singh. All rights reserved.
"""Generate static rules, icons, initial config and Chromium manifest (stdlib + optional CairoSVG)."""
import json
from pathlib import Path
R=Path(__file__).resolve().parents[1]; E=R/'extension'
COPY='© 2026 Apoorva Deep Singh. All rights reserved.'
def dump(path,data):
    path.write_text(json.dumps(data,indent=2,ensure_ascii=False)+'\n')
config={"copyright":COPY,"version":1,"youtube":{"player":["#movie_player",".html5-video-player"],"adState":[".ad-showing",".ad-interrupting"],"adEvidence":[".ytp-ad-preview-container",".ytp-ad-text",".ytp-ad-simple-ad-badge",".ytp-ad-player-overlay",".ytp-ad-skip-button-container",".ytp-ad-duration-remaining"],"skip":[".ytp-skip-ad-button",".ytp-ad-skip-button",".ytp-ad-skip-button-modern",".ytp-ad-skip-button-container button"],"cosmetic":["ytd-display-ad-renderer","ytd-ad-slot-renderer","ytd-promoted-sparkles-web-renderer","ytd-promoted-video-renderer","ytd-in-feed-ad-layout-renderer","ytd-banner-promo-renderer","ytd-companion-slot-renderer","ytd-action-companion-ad-renderer","ytd-player-legacy-desktop-watch-ads-renderer","ytd-video-masthead-ad-v3-renderer","ytm-promoted-sparkles-web-renderer","ytm-ad-slot-renderer","ytm-promoted-video-renderer","#masthead-ad","#player-ads",".ytp-ad-overlay-container",".ytp-ad-image-overlay"]},"general":{"cosmetic":["ins.adsbygoogle",".adsbygoogle","div[id^=\"google_ads_iframe_\"]","iframe[id^=\"google_ads_iframe_\"]","div[id^=\"div-gpt-ad-\"]","[data-ad-slot]",".taboola-ad",".outbrain-ad",".advertisement-banner",".ad-banner-container"]},"settings":{"accelerate":True,"seek":True,"maxRate":16,"watchdogMs":25000}}
# Config is maintained by hand after initial creation.
if not (E/'config.json').exists(): dump(E/'config.json',config)
groups={"ads":["doubleclick.net","googlesyndication.com","googleadservices.com","adnxs.com","adsrvr.org","criteo.com","criteo.net","rubiconproject.com","openx.net","pubmatic.com","casalemedia.com","smartadserver.com","adform.net","adroll.com","yieldmo.com","bidswitch.net","contextweb.com","advertising.com","media.net","3lift.com","lijit.com","sharethrough.com","outbrain.com","taboola.com","mgid.com","adcolony.com","inmobi.com","indexexchange.com","smaato.net","spotxchange.com","teads.tv","adzerk.net","adpushup.com","adservice.google.com"],"trackers":["google-analytics.com","analytics.google.com","scorecardresearch.com","quantserve.com","bluekai.com","demdex.net","mathtag.com","exelator.com","agkn.com","krxd.net","rlcdn.com","bidswitch.com","moatads.com","adsymptotic.com","imrworldwide.com","chartbeat.net","segment.io","hotjar.com","clarity.ms","mouseflow.com","fullstory.com","luckyorange.com","newrelic.com","nr-data.net","mixpanel.com","amplitude.com"],"popups":["popads.net","popcash.net","propellerads.com","adsterra.com","hilltopads.net","clickadu.com","exoclick.com","adcash.com"]}
for i,(name,domains) in enumerate(groups.items()):
    rules=[]
    for n,domain in enumerate(domains):
        # Narrow request types; never block a top-level navigation or media.
        types=['script','image','xmlhttprequest','sub_frame','ping'] if name!='trackers' else ['script','image','xmlhttprequest','ping']
        rules.append({'id':i*1000+n+1,'priority':1,'action':{'type':'block'},'condition':{'urlFilter':f'||{domain}^','domainType':'thirdParty','resourceTypes':types}})
    dump(E/'rules'/f'{name}.json',rules)
icons={str(n):f'icons/on-{n}.png' for n in (16,32,48,128)}
m={'manifest_version':3,'name':'Vanish','version':'1.0.0','description':'Quiet, local-first ad and tracker filtering. '+COPY,'minimum_chrome_version':'120','permissions':['storage','alarms','tabs','declarativeNetRequest','declarativeNetRequestFeedback'],'host_permissions':['http://*/*','https://*/*'],'background':{'service_worker':'background.js'},'action':{'default_title':'Vanish','default_popup':'popup/index.html','default_icon':icons},'icons':icons,'options_ui':{'page':'options/index.html','open_in_tab':True},'content_scripts':[{'matches':['http://*/*','https://*/*'],'js':['common.js','content/filter.js'],'run_at':'document_start','all_frames':True,'match_about_blank':False}],'declarative_net_request':{'rule_resources':[{'id':k,'enabled':True,'path':f'rules/{k}.json'} for k in groups]}}
dump(E/'manifest.json',m)
# A simple shield/vanishing slash, generated for both states.
for state,c in [('on','#5ff4e3'),('off','#84909e')]:
    svg=f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128"><!-- {COPY} --><rect x="4" y="4" width="120" height="120" rx="29" fill="#111827"/><path d="M64 16 101 31v32c0 22-14 38-37 49-23-11-37-27-37-49V31Z" fill="none" stroke="{c}" stroke-width="7" stroke-linejoin="round"/><path d="m44 48 20 38 20-38" fill="none" stroke="{c}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/><path d="M88 25h21M96 16h13" stroke="#a78bfa" stroke-width="5" stroke-linecap="round"/></svg>'''
    (E/'icons'/f'{state}.svg').write_text(svg+'\n')
    import cairosvg
    for n in (16,32,48,128): cairosvg.svg2png(bytestring=svg.encode(),write_to=str(E/'icons'/f'{state}-{n}.png'),output_width=n,output_height=n)
