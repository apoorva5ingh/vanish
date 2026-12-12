/* © 2026 Apoorva Deep Singh. All rights reserved. */
const test=require('node:test'), assert=require('node:assert/strict');
require('../extension/common.js');const V=globalThis.Vanish,c=require('../extension/config.json');
test('bundled config validates',()=>assert.equal(V.config(c).version,c.version));
test('domain boundaries and subdomains',()=>{assert.equal(V.allowed('www.example.com',['example.com']),true);assert.equal(V.allowed('badexample.com',['example.com']),false);assert.equal(V.normalizeHost('https://Example.COM/path'),'example.com');assert.throws(()=>V.normalizeHost('*.example.com'));});
test('settings validation and deduplication',()=>{assert.deepEqual(V.settings({allowlist:['Example.com','example.com']}).allowlist,['example.com']);assert.throws(()=>V.settings({configUrl:'http://example.com/config.json'}));assert.throws(()=>V.settings({enabled:'true'}));});
test('config rejects CSS injection and generic targets',()=>{for(const selector of ['body','*','div {display:none}','.ad:has(video)','.ad,body','.ad\\n','[data-ad="https://evil.com"]']){const copy=structuredClone(c);copy.general.cosmetic=[selector];assert.throws(()=>V.config(copy),selector);}});
test('config rejects unsafe playback parameters',()=>{const copy=structuredClone(c);copy.settings.maxRate=100;assert.throws(()=>V.config(copy));});
test('unrecognized remote properties are discarded',()=>{assert.equal(V.config({...c,script:'alert(1)'}).script,undefined);});
