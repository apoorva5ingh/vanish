/* © 2026 Apoorva Deep Singh. All rights reserved. */
(() => {
  'use strict';
  const COPYRIGHT = '© 2026 Apoorva Deep Singh. All rights reserved.';
  const DEFAULTS = Object.freeze({enabled:true, allowlist:[], theme:'dark', remoteEnabled:true, configUrl:'https://raw.githubusercontent.com/apoorva5ingh/vanish/main/extension/config.json'});
  const api = globalThis.browser || globalThis.chrome;
  const hostOf = value => {try {const u = new URL(value); return /^https?:$/.test(u.protocol) ? u.hostname.toLowerCase().replace(/\.$/,'') : ''; }catch{return '';}};
  function normalizeHost(value) {
    if(typeof value !== 'string') throw Error('Enter a hostname.');
    const s=value.trim().toLowerCase();
    if(!s || /[\s*@]/.test(s)) throw Error('Use a hostname or website URL, without wildcards.');
    const h=hostOf(s.includes('://')?s:'https://'+s);
    if(!h || h.length>253 || !/^[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?$/.test(h) || h.split('.').some(x=>!x || x.length>63 || x.startsWith('-') || x.endsWith('-'))) throw Error('Invalid hostname. IPv6 is not supported.');
    return h;
  }
  const allowed=(host,list)=>!!host && list.some(h=>host===h || host.endsWith('.'+h));
  function settings(value={}) {
    if(!value || typeof value!=='object' || Array.isArray(value)) throw Error('Invalid settings object.');
    const s={...DEFAULTS,...value};
    if(typeof s.enabled!=='boolean'||typeof s.remoteEnabled!=='boolean'||!['dark','light'].includes(s.theme)||!Array.isArray(s.allowlist)||s.allowlist.length>500) throw Error('Invalid setting.');
    const u=new URL(s.configUrl);
    if(u.protocol!=='https:'||u.username||u.password||u.hash) throw Error('Config URL must be HTTPS with no credentials or fragment.');
    return {enabled:s.enabled,remoteEnabled:s.remoteEnabled,theme:s.theme,allowlist:[...new Set(s.allowlist.map(normalizeHost))].sort(),configUrl:u.href};
  }
  // Only simple CSS selector tokens; no CSS declarations, pseudo-selectors, URLs or executable expressions.
  // Deterministic tokenization avoids pathological regular-expression backtracking.
  const cssToken = /[.#][\w-]+|\[[\w-]+(?:[~|^$*]?="[\w -]+")?\]|[a-zA-Z][\w-]*/y;
  function safeSelector(s){
    if(!s||s!==s.trim())return false;
    let i=0, first=true;
    while(i<s.length){
      if(s[i]===' '){while(s[i]===' ')i++;first=true;continue;}
      cssToken.lastIndex=i;const match=cssToken.exec(s);if(!match)return false;
      if(/^[a-zA-Z]/.test(match[0])&&!first)return false;
      i=cssToken.lastIndex;first=false;
    }
    return !first;
  }
  const adToken = /(?:^|[^a-z])(?:ads?|advertisement|sponsor(?:ed)?|promoted|promo|masthead|taboola|outbrain|skip|adsbygoogle|gpt)(?:[^a-z]|$)/i;
  function selectorList(list,kind) {
    if(!Array.isArray(list)||list.length>80||((kind!=='cosmetic')&&!list.length)) throw Error('Invalid selector list: '+kind);
    return [...new Set(list.map(s=>{
      if(typeof s!=='string'||s.length>180||!safeSelector(s)) throw Error('Unsafe selector: '+String(s).slice(0,80));
      if(kind!=='player' && !adToken.test(s) && s!=='ytd-companion-slot-renderer') throw Error('Selector must identify an ad: '+s);
      if(kind==='player' && !/^([.#][\w-]*(?:player|Player)[\w-]*)$/.test(s)) throw Error('Player selector must be a player class or id.');
      if(kind==='adState' && !/^\.[\w-]+$/.test(s)) throw Error('Ad state must be a class.');
      return s;
    }))];
  }
  function config(c) {
    if(!c||!Number.isSafeInteger(c.version)||c.version<1||!c.youtube||!c.general||!c.settings) throw Error('Invalid config schema.');
    const y=c.youtube, s=c.settings;
    if(typeof s.accelerate!=='boolean'||typeof s.seek!=='boolean'||!Number.isFinite(s.maxRate)||s.maxRate<1||s.maxRate>16||!Number.isInteger(s.watchdogMs)||s.watchdogMs<1000||s.watchdogMs>30000) throw Error('Invalid playback settings.');
    return {copyright:COPYRIGHT,version:c.version,youtube:{player:selectorList(y.player,'player'),adState:selectorList(y.adState,'adState'),adEvidence:selectorList(y.adEvidence,'adEvidence'),skip:selectorList(y.skip,'skip'),cosmetic:selectorList(y.cosmetic,'cosmetic')},general:{cosmetic:selectorList(c.general.cosmetic,'cosmetic')},settings:{accelerate:s.accelerate,seek:s.seek,maxRate:s.maxRate,watchdogMs:s.watchdogMs}};
  }
  const isYouTube=h=>allowed(h,['youtube.com','youtube-nocookie.com']);
  globalThis.Vanish={api,DEFAULTS,COPYRIGHT,hostOf,normalizeHost,allowed,settings,config,isYouTube};
})();
