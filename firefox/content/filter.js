/* © 2026 Apoorva Deep Singh. All rights reserved. */
(() => {
  'use strict';
  const V=globalThis.Vanish,A=V.api,yt=V.isYouTube(location.hostname),quiet=e=>console.debug('[Vanish]',String(e?.message||e));
  let config, enabled=false, style, observer, scheduled=false, pending=0, flushTimer, seen=new WeakSet(), video=null, snapshot=null, episode=false, suppressed=false, seeked=false, clicked=new WeakSet(), watchdog, lastURL=location.href, contextEpoch=0;
  const send=async msg=>{const r=await A.runtime.sendMessage(msg);if(!r?.ok)throw Error(r?.error||'Vanish background unavailable');return r.value;};
  const visible=el=>!!el&&el.isConnected&&el.getClientRects().length>0&&getComputedStyle(el).visibility!=='hidden'&&getComputedStyle(el).display!=='none';
  function tally(n=1){pending+=n;if(!flushTimer)flushTimer=setTimeout(flush,200);}
  function flush(){clearTimeout(flushTimer);flushTimer=null;const n=pending;pending=0;if(n&&enabled)for(let i=0;i<n;i+=100)send({type:'count',n:Math.min(100,n-i)}).catch(quiet);}
  function restore(){
    clearTimeout(watchdog);watchdog=null;
    const s=snapshot;snapshot=null;
    if(s){try{if(s.video.muted===true)s.video.muted=s.muted;}catch(e){quiet(e);}try{if(s.video.playbackRate===s.appliedRate)s.video.playbackRate=s.rate;}catch(e){quiet(e);}}
  }
  function resetEpisode(){restore();episode=false;suppressed=false;seeked=false;clicked=new WeakSet();}
  const mediaEvents=['loadedmetadata','durationchange','playing','emptied','ended','ratechange','volumechange'];
  function mediaEvent(e){if(e.type==='emptied'||e.type==='ended'){resetEpisode();}schedule();}
  function attach(v){if(v===video)return;resetEpisode();if(video)mediaEvents.forEach(e=>video.removeEventListener(e,mediaEvent));video=v;if(video)mediaEvents.forEach(e=>video.addEventListener(e,mediaEvent));}
  function setStyle(){
    style?.remove();style=null;
    document.documentElement?.removeAttribute('data-vanish-version');
    document.documentElement?.removeAttribute('data-vanish-mode');
    if(!enabled||!config||!document.documentElement)return;
    const selectors=yt?config.youtube.cosmetic:config.general.cosmetic;
    if(!selectors.length)return;
    if(config.version===globalThis.VanishBundledVersion){document.documentElement.setAttribute('data-vanish-mode',yt?'yt':'general');document.documentElement.setAttribute('data-vanish-version',String(config.version));return;}
    style=document.createElement('style');style.setAttribute('data-vanish','');style.textContent=selectors.join(',\n')+' { display: none !important; }';
    (document.head||document.documentElement).append(style);
  }
  function cosmetics(){
    if(config.version===globalThis.VanishBundledVersion){if(document.documentElement?.getAttribute('data-vanish-version')!==String(config.version))setStyle();}else if(!style?.isConnected)setStyle();
    const selectors=yt?config.youtube.cosmetic:config.general.cosmetic;
    if(!selectors.length)return;
    let n=0;for(const el of document.querySelectorAll(selectors.join(','))){if(!seen.has(el)){seen.add(el);n++;if(n===100)break;}}
    if(n)tally(n);
  }
  function handleYT(){
    const y=config.youtube, player=document.querySelector(y.player.join(','));
    if(!player){attach(null);resetEpisode();return;}
    const v=player.querySelector('video');attach(v);
    const state=y.adState.some(s=>player.matches(s));
    const evidence=[...player.querySelectorAll(y.adEvidence.join(','))].some(visible);
    const buttons=[...player.querySelectorAll(y.skip.join(','))].filter(b=>visible(b)&&!b.disabled&&b.getAttribute('aria-disabled')!=='true'&&/^(BUTTON|DIV|SPAN)$/.test(b.tagName)&&(/(?:ad[-_ ]?skip|skip[-_ ]?ad|skip[-_ ]?button)/i.test(String(b.className))||/skip.*ad/i.test(b.getAttribute('aria-label')||'')));
    // State class, visible ad UI and skip controls are independent signals. Require
    // corroboration for destructive seek; never seek solely from a text match.
    const isAd=state||evidence||buttons.length>0;
    if(!isAd){resetEpisode();return;}
    if(!episode){episode=true;tally();}
    for(const b of buttons){if(!clicked.has(b)){clicked.add(b);b.click();return;}}
    if(!v||suppressed||!state||(!evidence&&!buttons.length)){restore();return;}
    if(!config.settings.accelerate&&!config.settings.seek){restore();return;}
    if(!snapshot){snapshot={video:v,muted:v.muted,rate:v.playbackRate,appliedRate:v.playbackRate};watchdog=setTimeout(()=>{suppressed=true;restore();},config.settings.watchdogMs);}
    if(config.settings.accelerate){v.muted=true;for(const rate of [...new Set([config.settings.maxRate,Math.min(config.settings.maxRate,8),Math.min(config.settings.maxRate,4)])]){try{v.playbackRate=rate;snapshot.appliedRate=v.playbackRate;break;}catch{}}}
    if(config.settings.seek&&!seeked&&Number.isFinite(v.duration)&&v.duration>0&&v.currentTime<v.duration-0.15&&v.seekable.length){
      const end=Math.min(v.duration-0.05,v.seekable.end(v.seekable.length-1));if(end>v.currentTime&&end>=v.seekable.start(v.seekable.length-1)){seeked=true;v.currentTime=end;}
    }
  }
  function run(){scheduled=false;if(!enabled||!config)return;try{cosmetics();if(yt)handleYT();}catch(e){suppressed=true;restore();quiet(e);}}
  function schedule(){if(enabled&&!scheduled){scheduled=true;setTimeout(run,60);}}
  function stop(){enabled=false;observer?.disconnect();observer=null;style?.remove();style=null;document.documentElement?.removeAttribute('data-vanish-version');document.documentElement?.removeAttribute('data-vanish-mode');attach(null);resetEpisode();clearTimeout(flushTimer);flushTimer=null;pending=0;}
  function start(){if(!enabled)return;setStyle();if(!observer){observer=new MutationObserver(schedule);observer.observe(document,{subtree:true,childList:true,attributes:true,attributeFilter:yt?['class','style','hidden','aria-hidden','aria-disabled','disabled','src']:['class','id','data-ad-slot']});}schedule();}
  async function sync(){const epoch=++contextEpoch;try{const data=await send({type:'context'});if(epoch!==contextEpoch)return;const next=V.config(data.config);if(!data.enabled){stop();config=next;return;}if(config?.version!==next.version)resetEpisode();config=next;enabled=true;start();}catch(e){if(epoch===contextEpoch)stop();quiet(e);}}
  function navigate(){if(location.href!==lastURL){lastURL=location.href;flush();seen=new WeakSet();resetEpisode();if(window===window.top)send({type:'navigation'}).catch(quiet);}schedule();}
  A.storage.onChanged.addListener((changes,area)=>{if(area==='local'&&(changes.settings||changes.activeConfig)){if(changes.settings)stop();sync();}});
  if(yt)document.addEventListener('yt-navigate-finish',navigate,true);
  window.addEventListener('popstate',navigate);window.addEventListener('pagehide',()=>{restore();flush();});window.addEventListener('pageshow',sync);
  sync();
})();
