import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';

const deployment = JSON.parse(await readFile('vercel.json','utf8'));
const sources = JSON.parse(await readFile('src/editorial-sources.json','utf8'));
const built = await readFile('dist/server/index.js','utf8');
const {default:worker} = await import('data:text/javascript;base64,'+Buffer.from(built).toString('base64'));

test('Chaque flux éditorial est relayé par Vercel et par le Worker', async t=>{
  const hits=[];
  t.mock.method(globalThis,'fetch',async url=>{
    hits.push(String(url));
    return new Response('<rss><channel/></rss>');
  });
  for (const [offset,source] of sources.entries()) {
    const path='/feed/'+(8+offset);
    assert.equal(deployment.rewrites.find(route=>route.source===path)?.destination,source.feed);
    assert.equal((await worker.fetch(new Request('https://test.invalid'+path),{})).status,200);
    assert.equal(hits.at(-1),source.feed);
  }
  assert.equal((await worker.fetch(new Request('https://test.invalid/feed/99'),{})).status,404);
});

test('Les nouveautés récoltées sont archivées sans recopier l’article',async t=>{
  const rendered = new Map(sources.map(source=>[source.feed,source]));
  const at=new Date(Date.now()-60000).toUTCString();
  t.mock.method(globalThis,'fetch',async url=>{
    const source=rendered.get(String(url));
    if (!source) return new Response('',{status:503});
    return new Response(`<rss><channel><item><title>Nouvelle publication</title><link>${source.site}</link><pubDate>${at}</pubDate><description>Ne pas recopier</description></item></channel></rss>`);
  });
  let committed;
  const env = {BUCKET:{get:async()=>null,put:async(key,value)=>{committed=JSON.parse(value)}}};
  const res=await worker.fetch(new Request('https://test.invalid/archive'),env);
  assert.equal(res.status,200);
  const feedRows=committed.rows.filter(row=>row[6]!=='Article de presse');
  assert.equal(feedRows.length,sources.length);
  assert.ok(feedRows.every(row=>row[3]==='Nouvelle publication' && row[4]===''));
  assert.ok(committed.sources.slice(8).every(status=>status.ok));
});

test('Les nouveaux titres anglophones sont archivés sans service de traduction',async t=>{
  const rendered=new Map(sources.map(source=>[source.feed,source]));
  const at=new Date(Date.now()-60000).toUTCString();
  let committed;
  t.mock.method(globalThis,'fetch',async url=>{
    const source=rendered.get(String(url));
    if(!source)return new Response('',{status:503});
    return new Response(`<rss><channel><item><title>${source.language==='en'?'New release':'Nouvelle version'}</title><link>${source.site}</link><pubDate>${at}</pubDate></item></channel></rss>`);
  });
  const env={BUCKET:{get:async()=>null,put:async(key,value)=>{committed=JSON.parse(value)}}};
  const res=await worker.fetch(new Request('https://test.invalid/archive'),env);
  assert.equal(res.status,200);
  const feedRows=committed.rows.filter(row=>row[6]!=='Article de presse');
  assert.equal(feedRows.length,sources.length);
  assert.equal(feedRows.filter(row=>row[3]==='New release').length,sources.filter(source=>source.language==='en').length);
});

test('Migration de l’archive : nouveaux flux, cas relus et historique conservé',async t=>{
  const at=new Date(Date.now()-60000).toISOString();
  const oldRow=['Avis cyber','CERT-FR · Avis',at,'History','', 'https://cert.cyber.gouv.fr/avis/CERTFR-2026-AVI-9999/','Avis'];
  const old={at:Date.now(),rows:[oldRow],sources:Array.from({length:8},()=>({ok:true,ts:Date.now()}))};
  const seen=[];
  t.mock.method(globalThis,'fetch',async url=>{
    seen.push(String(url));
    return new Response('',{status:503});
  });
  let committed;
  const env={BUCKET:{get:async()=>({json:async()=>old}),put:async(key,value)=>{committed=JSON.parse(value)}}};
  const res=await worker.fetch(new Request('https://test.invalid/archive'),env);
  assert.equal(res.status,200);
  assert.equal(committed.sources.length,8+sources.length);
  assert.ok(seen.includes('https://therecord.media/feed'));
  assert.ok(committed.rows.some(row=>row[3]==='History'));
  const curated=committed.rows.find(row=>row[3].startsWith('Cegid cyberattack'));
  assert.equal(curated[0],'Actualités cyber');
  assert.equal(curated[8]??null,null);
});
