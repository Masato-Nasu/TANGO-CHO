import {test} from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('saved retired model migrates; custom model preserved',()=>{
 const src=read('script.js');
 const fn=vm.runInNewContext(src.match(/const DEFAULT_OPENAI_MODEL = [^;]+;/)[0]+'\n'+src.match(/function normalizeOpenAiModel\(value\) \{[\s\S]*?\n\}/)[0]+'\nnormalizeOpenAiModel');
 for(const model of ['', 'gpt-5-mini','gpt-5-mini-2025-08-07'])assert.equal(fn(model),'gpt-6-luna');
 assert.equal(fn('gpt-6.1-terra'),'gpt-6.1-terra');
});
test('Responses helper migrates model, requests no reasoning, and protects credentials',async()=>{
 const calls=[];
 const ctx=vm.createContext({window:{addEventListener(){}},navigator:{},AbortController,setTimeout,clearTimeout,getOpenAiApiKey:()=> 'fixture',getOpenAiModel:()=> 'gpt-5-mini',ensureAiSettingsLoaded:async()=>{},fetch:async(url,init)=>{calls.push({url,init});return new Response(JSON.stringify({output_text:'{"ok":true}'}));}});
 vm.runInContext(read('api-response-fix.js'),ctx);
 assert.equal((await ctx.window.callOpenAiJson({instruction:'fixture',input:'fixture'})).ok,true);
 const {url,init}=calls[0]; const body=JSON.parse(init.body);
 assert.equal(url,'https://api.openai.com/v1/responses');assert.equal(body.model,'gpt-6-luna');assert.equal(body.reasoning.effort,'none');assert.equal(body.store,false);assert.equal(init.redirect,'error');assert.equal(init.credentials,'omit');
 ctx.fetch=async()=>new Response(JSON.stringify({error:{message:'PRIVATE'}}),{status:404});
 await assert.rejects(ctx.window.callOpenAiJson({instruction:'fixture',input:'fixture'}),e=>!e.message.includes('PRIVATE'));
});
test('HTML and offline cache use identical versioned assets',()=>{
 for(const p of ['script.js?v=48.0.6','api-response-fix.js?v=48.0.6']){assert.ok(read('index.html').includes(p));assert.ok(read('service-worker.js').includes(p));}
});
