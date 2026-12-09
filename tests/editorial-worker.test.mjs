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
  assert.equal(committed.rows.length,1);
  assert.equal(committed.rows[0][1],'Next');
  assert.equal(committed.rows[0][4],'');
  assert.ok(committed.sources.slice(8).every(status=>status.ok));
});

test('Les nouveaux titres anglophones sont publiés en français uniquement si la traduction réussit',async t=>{
  const rendered=new Map(sources.map(source=>[source.feed,source]));
  const at=new Date(Date.now()-60000).toUTCString();
  let requests=0;
  let committed;
  t.mock.method(globalThis,'fetch',async (url,options)=>{
    if (String(url).startsWith('https://api.cognitive.microsofttranslator.com/')) {
      requests++;
      const texts=JSON.parse(options.body);
      assert.equal(texts.length,sources.filter(source=>source.language==='en').length);
      assert.ok(texts.every(item=>item.Text==='New release'));
      return Response.json(texts.map(()=>({translations:[{to:'fr',text:'Nouvelle version'}]})));
    }
    const source=rendered.get(String(url));
    if(!source)return new Response('',{status:503});
    return new Response(`<rss><channel><item><title>${source.language==='en'?'New release':'Nouvelle version'}</title><link>${source.site}</link><pubDate>${at}</pubDate></item></channel></rss>`);
  });
  const env={AZURE_TRANSLATOR_KEY:'clé-de-test',BUCKET:{get:async()=>null,put:async(key,value)=>{committed=JSON.parse(value)}}};
  const res=await worker.fetch(new Request('https://test.invalid/archive'),env);
  assert.equal(res.status,200);
  assert.equal(committed.rows.length,sources.length);
  assert.ok(committed.rows.every(row=>row[3]==='Nouvelle version'));
  assert.equal(committed.rows.filter(row=>row[12]==='fr').length,sources.length-1);
  assert.equal(requests,1);
});
