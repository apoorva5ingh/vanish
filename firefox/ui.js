/* © 2026 Apoorva Deep Singh. All rights reserved. */
(() => {
  const A=Vanish.api;
  const $=id=>document.getElementById(id);
  async function send(type,extra={}){const r=await A.runtime.sendMessage({type,...extra});if(!r?.ok)throw Error(r?.error||'Background unavailable');return r.value;}
  const theme=t=>document.documentElement.dataset.theme=t;
  function message(text,err=false){$('message').textContent=text;$('message').classList.toggle('error',err);}
  globalThis.UI={A,$,send,theme,message};
})();
