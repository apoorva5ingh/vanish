/* © 2026 Apoorva Deep Singh. All rights reserved. */
(() => {
  'use strict';const {A,$,send,theme,message}=UI;let tabId, data, busy=false;
  const fmt=n=>Number(n||0).toLocaleString();
  async function render(){if(busy)return;data=await send('status',{tabId});theme(data.settings.theme);$('master').checked=data.settings.enabled;$('master').disabled=false;$('site').checked=data.siteDisabled;$('site').disabled=!data.host;$('report').disabled=!data.host||data.siteDisabled;$('host').textContent=data.host||'Browser page';$('page').textContent=fmt(data.page);$('total').textContent=fmt(data.total);$('status').textContent=!data.settings.enabled?'Protection off':data.siteDisabled?'Paused on this site':'Protection on';$('subtitle').textContent=data.feedback?'Network + cosmetic events':'Cosmetic events only';$('version').textContent='v'+A.runtime.getManifest().version;}
  async function act(fn,note){if(busy)return;busy=true;['master','site','report'].forEach(id=>$(id).disabled=true);try{await fn();message(note);}catch(e){message(e.message,true);}finally{busy=false;await render().catch(e=>message(e.message,true));}}
  $('master').addEventListener('change',()=>{const enabled=$('master').checked;act(()=>send('patch',{value:{enabled}}),enabled?'Protection enabled. Reload if needed.':'Protection paused.');});
  $('site').addEventListener('change',()=>{const disabled=$('site').checked;act(()=>send('site',{host:data.host,disabled}),'Site setting saved. Reload to restore blocked resources.');});
  $('report').addEventListener('click',()=>act(()=>send('site',{host:data.host,disabled:true}),'Allowlisted locally. Reload this page.'));
  $('options').addEventListener('click',()=>A.runtime.openOptionsPage());
  A.storage.onChanged.addListener((c,a)=>{if(!busy&&(c.total||c.pages||c.settings))render().catch(e=>message(e.message,true));});
  (async()=>{tabId=(await A.tabs.query({active:true,currentWindow:true}))[0]?.id;await render();})().catch(e=>message(e.message,true));
})();
