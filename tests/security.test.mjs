import {test} from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('tag options render literal text without HTML or selector interpolation',()=>{
 const src=read('script.js');new vm.Script(src);
 const start=src.indexOf('function syncTagFilterOptions('),end=src.indexOf('function setupTagFilter(',start);
 let choices=[];const select={value:'all',replaceChildren(...items){choices=items}};
 const literal='"><img src=x onerror=alert(1)>';
 const ctx={document:{getElementById:()=>select},localStorage:{getItem:()=>literal,setItem(){}},TAG_FILTER_KEY:'fixture',collectTagOptions:()=>[{norm:literal,display:literal}],Option:class{constructor(text,value){this.text=text;this.value=value}}};
 vm.createContext(ctx);vm.runInContext(src.slice(start,end),ctx);ctx.syncTagFilterOptions([]);
 assert.equal(choices[1].text,literal);assert.equal(choices[1].value,literal);assert.equal(select.value,literal);
});
test('both API paths reject redirects and suppress referrers',()=>{
 for(const path of ['script.js','api-response-fix.js']){
  const src=read(path);new vm.Script(src);
  assert.match(src,/credentials: "omit",\s*redirect: "error",\s*referrerPolicy: "no-referrer"/);
 }
 assert.equal((read('api-response-fix.js').match(/apiKey !== getOpenAiApiKey\(\)/g)||[]).length,2);
});
