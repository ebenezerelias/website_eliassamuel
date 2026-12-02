const {test} = require('node:test');
const assert = require('node:assert/strict');
const {validate, createHandler} = require('../server/memories.cjs');
const valid = {language: 'ta', name: 'எலியாஸ்', contact: '+91 90000 00000', connection: 'நினைவுகள்\nஅன்புடன் & நன்றி', memory: '', impact: '', remember: '', website: ''};
function request(body = valid, overrides = {}) {return {method: 'POST', headers: {host: 'example.com', origin: 'https://example.com', 'content-type': 'application/json'}, body, ...overrides};}
async function run(req, dependencies = {}) {
 const rows = [];
 const res = {code: 200, headers: {}, setHeader(k,v) {this.headers[k] = v;}, status(n) {this.code = n; return this;}, json(body) {this.body = body; return this;}};
 await createHandler({configured: () => true, append: async row => rows.push(row), uuid: () => 'test-id', now: () => new Date('2026-12-02T00:00:00Z'), ...dependencies})(req, res);
 return {res, rows};
}
test('stores exact Unicode and multiline text in correct columns', async () => {
 const {res, rows} = await run(request());
 assert.equal(res.code, 201);assert.equal(res.body.submissionId, 'test-id');
 assert.deepEqual(rows[0], ['test-id', '2026-12-02T00:00:00.000Z', 'ta', valid.name, valid.contact, valid.connection, '', '', '']);
});
test('requires name, WhatsApp number and one nonblank answer', () => {
 assert.equal(validate({...valid, language:'en', memory:' hello '}).data.memory,' hello ');
 assert.equal(validate({...valid, language:'en', connection:'  \n '}).error,'empty');
 assert.equal(validate({...valid,name:'   '}).error,'name_required');
 for (const contact of ['', 'test@example.com', '123', '+1234567890123456']) assert.equal(validate({...valid,contact}).error,'contact_required');
});
test('rejects invalid types, honeypots, language, malformed and oversized data', async () => {
 for(const body of [null, [], {language:'fr'}, {...valid, name:123}, {...valid, website:'bot'}, {...valid,name:'a'.repeat(201)}, {...valid,contact:'a'.repeat(301)}, {...valid,memory:'a'.repeat(10001)}]) {
  const {res, rows}=await run(request(body));assert.equal(res.code,400);assert.equal(rows.length,0);
 }
 assert.equal((await run(request('{broken'))).res.code,400);
 assert.equal((await run(request({...valid,extra:'x'.repeat(250001)}))).res.code,413);
});
test('enforces method, same-origin and JSON with no writes', async () => {
 for(const [req,code] of [[request(valid,{method:'GET'}),405],[request(valid,{headers:{host:'example.com',origin:'https://evil.example','content-type':'application/json'}}),403],[request(valid,{headers:{host:'example.com'}}),403],[request(valid,{headers:{host:'example.com',origin:'https://example.com','content-type':'text/plain'}}),415]]) {
  const result=await run(req);assert.equal(result.res.code,code);assert.equal(result.rows.length,0);
 }
});
test('configuration or provider failure never reports success',async()=>{
 assert.equal((await run(request(),{configured:()=>false})).res.code,503);
 let calls=0;const {res}=await run(request(),{append:async()=>{calls++;throw new Error('private provider details');}});
 assert.equal(calls,1);assert.equal(res.code,502);assert.deepEqual(res.body,{ok:false,error:'unconfirmed'});
});
test('formula-like visitor text is preserved as literal input for RAW append',async()=>{
 const {rows}=await run(request({...valid,connection:'=IMPORTXML("https://example.com","//x")'}));
 assert.equal(rows[0][5],'=IMPORTXML("https://example.com","//x")');
});
test('Google Sheets adapter uses RAW append, never retries, and verifies acknowledgement', async () => {
 const Module = require('node:module');
 const originalLoad = Module._load;
 const saved = {...process.env};
 const calls = [];
 let updatedRows = 1;
 Module._load = function(name,...args) {
  if (name === 'google-auth-library') return {GoogleAuth: class {async getClient() {return {request: async options => {calls.push(options); return {data:{updates:{updatedRows}}};}};}}};
  return originalLoad.call(this,name,...args);
 };
 try {
  process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL='test@project.iam.gserviceaccount.com';
  process.env.GOOGLE_PRIVATE_KEY='test-only';process.env.GOOGLE_SPREADSHEET_ID='test-sheet';
  delete require.cache[require.resolve('../api/memories.js')];
  const handler = require('../api/memories.js');
  const response = () => ({setHeader(){},status(code){this.code=code;return this;},json(body){this.body=body;return this;}});
  const res=response();await handler(request({...valid,connection:'=1+1\nதமிழ்'}),res);
  assert.equal(res.code,201);assert.equal(calls[0].params.valueInputOption,'RAW');assert.equal(calls[0].retry,false);assert.equal(calls[0].data.values[0][5],'=1+1\nதமிழ்');
  updatedRows=0;const failure=response();await handler(request(),failure);assert.equal(failure.code,502);
 } finally {
  Module._load=originalLoad;
  for(const key of ['GOOGLE_SERVICE_ACCOUNT_EMAIL','GOOGLE_PRIVATE_KEY','GOOGLE_SPREADSHEET_ID']) {if(saved[key]===undefined)delete process.env[key];else process.env[key]=saved[key];}
  delete require.cache[require.resolve('../api/memories.js')];
 }
});
