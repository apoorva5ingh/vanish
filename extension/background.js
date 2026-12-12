/* © 2026 Apoorva Deep Singh. All rights reserved. */
'use strict';
if (typeof importScripts === 'function') importScripts('common.js');
const V=globalThis.Vanish, A=V.api, D=A.declarativeNetRequest;
const RULESETS=['ads','trackers','popups'], ALARM='vanish-config';
const quiet=e=>console.debug('[Vanish]',String(e?.message||e));
let queue=Promise.resolve(), state, bundled, current, remoteStatus='Bundled', total=0, pages={}, feedback=false;
const serial=fn=>{const p=queue.then(fn);queue=p.catch(quiet);return p;};
const num=n=>Number.isSafeInteger(n)&&n>=0?n:0;
const cap=n=>Math.min(Number.MAX_SAFE_INTEGER,n);
const iconPath=on=>Object.fromEntries([16,32,48,128].map(n=>[n,`icons/${on?'on':'off'}-${n}.png`]));
const enabledFor=url=>state.enabled&&!V.allowed(V.hostOf(url),state.allowlist);
async function badge(tab){
  if(!Number.isInteger(tab?.id)||tab.id<0)return;
  const on=enabledFor(tab.url)&&!!V.hostOf(tab.url), n=num(pages[tab.id]);
  await Promise.allSettled([A.action.setIcon({tabId:tab.id,path:iconPath(on)}),A.action.setBadgeBackgroundColor({tabId:tab.id,color:'#087e84'}),A.action.setBadgeText({tabId:tab.id,text:on&&n?(n>999?'999+':String(n)):''}),A.action.setTitle({tabId:tab.id,title:on?'Vanish · active':'Vanish · paused'})]);
}
async function badges(){await Promise.all((await A.tabs.query({})).map(badge));}
async function saveCounts(){await A.storage.local.set({total});if(A.storage.session)await A.storage.session.set({pages});}
async function applyRules(s){
  const old=await D.getDynamicRules();
  const addRules=s.allowlist.flatMap((host,i)=>[
    {id:100000+i*2,priority:100,action:{type:'allow'},condition:{initiatorDomains:[host],resourceTypes:['script','image','xmlhttprequest','sub_frame','ping']}},
    {id:100001+i*2,priority:100,action:{type:'allowAllRequests'},condition:{requestDomains:[host],resourceTypes:['main_frame']}}
  ]);
  await D.updateDynamicRules({removeRuleIds:old.map(r=>r.id),addRules});
  const active=await D.getEnabledRulesets();
  const wanted=s.enabled?RULESETS:[];
  await D.updateEnabledRulesets({enableRulesetIds:wanted.filter(x=>!active.includes(x)),disableRulesetIds:active.filter(x=>!wanted.includes(x))});
}
async function initialize(){
  const data=await A.storage.local.get(['settings','total','cachedConfig','cachedUrl']);
  try{state=V.settings(data.settings);}catch{state=V.settings();}
  total=num(data.total);
  try{pages=(await A.storage.session?.get('pages'))?.pages||{};}catch{pages={};}
  bundled=V.config(await (await fetch(A.runtime.getURL('config.json'))).json());current=bundled;
  if(state.remoteEnabled&&data.cachedUrl===state.configUrl){try{const c=V.config(data.cachedConfig);if(c.version>bundled.version||JSON.stringify(c)===JSON.stringify(bundled)){current=c;remoteStatus='Cached v'+c.version;}}catch{}}
  await applyRules(state);
  await A.storage.local.set({settings:state,activeConfig:current});
  if(!await A.alarms.get(ALARM))await A.alarms.create(ALARM,{periodInMinutes:360});
  await badges();
}
const ready=serial(initialize);
async function refresh(){
  if(!state.remoteEnabled){remoteStatus='Remote disabled';return remoteStatus;}
  const url=state.configUrl;
  try{
    const response=await fetch(url,{cache:'no-cache',credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',signal:AbortSignal.timeout(7000)});
    if(!response.ok)throw Error('HTTP '+response.status);
    const reader=response.body.getReader(), decoder=new TextDecoder();let text='',bytes=0;
    try{while(true){const {done,value}=await reader.read();if(done)break;bytes+=value.byteLength;if(bytes>65536)throw Error('Config too large');text+=decoder.decode(value,{stream:true});}text+=decoder.decode();}finally{await reader.cancel().catch(()=>{});}
    const c=V.config(JSON.parse(text));if(c.version<current.version)throw Error('Older config version');
    if(c.version===current.version&&JSON.stringify(c)!==JSON.stringify(current))throw Error('Increment version when changing config');
    current=c;await A.storage.local.set({cachedConfig:c,cachedUrl:url,activeConfig:c});remoteStatus='Remote v'+c.version;
  }catch(e){remoteStatus='Using v'+current.version+' · '+String(e.message).slice(0,90);quiet(e);}
  return remoteStatus;
}
// Fetch outside initial content readiness; a failed remote never prevents local blocking.
A.runtime.onStartup.addListener(()=>{ready.then(()=>serial(refresh)).catch(quiet);});
A.runtime.onInstalled.addListener(()=>{ready.then(()=>serial(refresh)).catch(quiet);});
A.alarms.onAlarm.addListener(a=>{if(a.name===ALARM)serial(refresh).catch(quiet);});
async function changeSettings(s){
  const next=V.settings(s), prev=state;
  try{await applyRules(next);state=next;await A.storage.local.set({settings:next});}catch(e){state=prev;await applyRules(prev).catch(quiet);throw e;}
  if(prev.configUrl!==next.configUrl||prev.remoteEnabled!==next.remoteEnabled){current=bundled;remoteStatus='Bundled';await A.storage.local.set({activeConfig:current});await A.storage.local.remove(['cachedConfig','cachedUrl']);}
  await badges();
  return state;
}
async function count(tabId,n){
  if(!state.enabled)return;
  total=cap(total+n);
  if(Number.isInteger(tabId)&&tabId>=0){pages[tabId]=cap(num(pages[tabId])+n);}
  await saveCounts();
  if(tabId>=0){try{await badge(await A.tabs.get(tabId));}catch{}}
}
try{D.onRuleMatchedDebug.addListener(info=>{
  if(!RULESETS.includes(info.rule.rulesetId))return;
  serial(()=>count(info.request.tabId,1)).catch(quiet);
});feedback=true;}catch(e){quiet(e);}
A.tabs.onUpdated.addListener((id,change,tab)=>{
  if(change.status==='loading'||change.url){serial(async()=>{delete pages[id];await saveCounts();await badge(tab);}).catch(quiet);}
});
A.tabs.onRemoved.addListener(id=>{serial(async()=>{delete pages[id];await saveCounts();}).catch(quiet);});
A.tabs.onActivated.addListener(({tabId})=>{serial(async()=>badge(await A.tabs.get(tabId))).catch(quiet);});
async function handle(msg,sender){
  if(sender.id!==A.runtime.id||!msg||typeof msg.type!=='string')throw Error('Invalid message');
  const tab=sender.tab;
  // Content scripts can only read their effective state or submit bounded local counts.
  if(msg.type==='context')return {enabled:!!tab&&enabledFor(tab.url)&&!V.allowed(V.hostOf(sender.url),state.allowlist),config:current};
  if(msg.type==='count'){
    if(tab&&enabledFor(tab.url)&&!V.allowed(V.hostOf(sender.url),state.allowlist)&&Number.isInteger(msg.n)&&msg.n>0&&msg.n<=100)await count(tab.id,msg.n);
    return true;
  }
  if(msg.type==='navigation'){if(tab&&sender.frameId===0){delete pages[tab.id];await saveCounts();await badge(tab);}return true;}
  if(!sender.url?.startsWith(A.runtime.getURL('')))throw Error('Not an extension page');
  switch(msg.type){
    case 'status':{let t;try{t=await A.tabs.get(msg.tabId);}catch{}const host=V.hostOf(t?.url);return {settings:state,total,page:num(pages[t?.id]),host,siteDisabled:V.allowed(host,state.allowlist),remoteStatus,version:current.version,feedback};}
    case 'settings':return changeSettings(msg.value);
    case 'patch':return changeSettings({...state,...msg.value});
    case 'site':{const h=V.normalizeHost(msg.host);let list=state.allowlist.filter(x=>x!==h);if(msg.disabled)list.push(h);else list=list.filter(x=>!V.allowed(h,[x]));return changeSettings({...state,allowlist:list});}
    case 'reset':total=0;pages={};await saveCounts();await badges();return true;
    case 'refresh':return refresh();
    default:throw Error('Unknown request');
  }
}
A.runtime.onMessage.addListener((msg,sender,reply)=>{
  // Read-only context avoids waiting behind a remote fetch; all mutations are serialized.
  const result=msg?.type==='context'?ready.then(()=>handle(msg,sender)):serial(()=>handle(msg,sender));
  result.then(value=>reply({ok:true,value}),e=>reply({ok:false,error:String(e.message||e)}));return true;
});
