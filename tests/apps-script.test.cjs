const {test} = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const {submit} = require('../memories-submit.js');
const sample = {submissionId:'11111111-1111-4111-8111-111111111111', language:'ta', name:'சோதனை — TEST', contact:'+91 90000 00000', connection:'=1+1\nதமிழ் & English <text>', memory:'', impact:'', remember:''};
function backend({fail=false, acknowledged=true}={}) {
 const rows=[['Submission ID']];let writes=0;let released=0;const options=[];
 const context=vm.createContext({ContentService:{MimeType:{JSON:'json'},createTextOutput(text){return {setMimeType(){return JSON.parse(text);}};}},LockService:{getScriptLock(){return {tryLock(){return true;},hasLock(){return true;},releaseLock(){released++;}};}},Sheets:{Spreadsheets:{Values:{
  get(id,range){if(fail)throw Error('private details');return {values:range.endsWith('A:A')?rows.map(row=>[row[0]]):[rows[Number(range.match(/!C(\d+)/)[1])-1].slice(2)]};},
  append(body,id,range,opts){writes++;options.push(opts);rows.push(body.values[0]);return {updates:{updatedRows:acknowledged?1:0}};}
 }}}});
 vm.runInContext(fs.readFileSync('apps-script/Code.gs','utf8'),context);
 return {post(data){return context.doPost({postData:{contents:typeof data==='string'?data:JSON.stringify(data)}});},rows,options,get writes(){return writes;},get released(){return released;}};
}
test('Apps Script saves exact Unicode, punctuation, multiline and formula-like text with RAW',()=>{
 const b=backend();assert.equal(b.post(sample).ok,true);assert.deepEqual(Array.from(b.rows[1]).slice(2),[sample.language,sample.name,sample.contact,sample.connection,'','','']);assert.equal(b.options[0].valueInputOption,'RAW');assert.equal(b.released,1);
});
test('same request ID retries return receipt without a second row; changed content conflicts',()=>{
 const b=backend();assert.equal(b.post(sample).ok,true);assert.equal(b.post(sample).ok,true);assert.equal(b.writes,1);assert.equal(b.post({...sample,memory:'different'}).error,'conflict');assert.equal(b.writes,1);
});
test('Apps Script validates fields, types, size and malformed JSON before writing',()=>{
 const b=backend();for(const input of ['broken',null,[],{...sample,name:''},{...sample,contact:''},{...sample,connection:''},{...sample,language:'fr'},{...sample,submissionId:'bad'},{...sample,memory:'x'.repeat(10001)},{...sample,name:123}]){assert.equal(b.post(input).ok,false);}assert.equal(b.writes,0);
});
test('Google failure or missing acknowledgement never produces success',()=>{
 assert.equal(backend({fail:true}).post(sample).error,'unconfirmed');assert.equal(backend({acknowledged:false}).post(sample).error,'unconfirmed');
});
const url='https://script.google.com/macros/s/test-deployment/exec';
test('browser sends plain-text CORS POST with exact payload and checks matching receipt',async()=>{
 let options;const result=await submit(url,sample,undefined,async(endpoint,opts)=>{assert.equal(endpoint,url);options=opts;return {ok:true,json:async()=>({ok:true,submissionId:sample.submissionId})};});
 assert.equal(result.ok,true);assert.equal(options.mode,'cors');assert.equal(options.credentials,'omit');assert.equal(options.headers['Content-Type'],'text/plain;charset=UTF-8');assert.deepEqual(JSON.parse(options.body),sample);
 for(const response of [{ok:true,json:async()=>({ok:true,submissionId:'wrong'})},{ok:false},{ok:true,json:async()=>({ok:false,error:'unconfirmed'})}])assert.equal((await submit(url,sample,undefined,async()=>response)).ok,false);
});
test('unconfigured endpoint never sends; network and unreadable responses never imply success',async()=>{
 const noFetch=()=>{throw Error('must not send');};assert.equal((await submit('',sample,undefined,noFetch)).error,'unavailable');
 await assert.rejects(submit(url,sample,undefined,async()=>{throw Error('network');}));
 await assert.rejects(submit(url,sample,undefined,async()=>({ok:true,json:async()=>{throw Error('HTML login page');}})));
});
