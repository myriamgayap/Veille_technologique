const officialTranslator = 'https://api.cognitive.microsofttranslator.com/translate?api-version=3.0&from=en&to=fr';

async function localizeEditorial(results,old,env) {
  const prior=new Map(old.rows.filter(row=>row[12]==='fr').map(row=>[publicationKey(row[5]),row[3]]));
  const pending=[];
  for (const [offset,source] of editorialSources.entries()) {
    if(source.language!=='en') continue;
    const result=results[8+offset];
    const byRecency=result.rows.filter(row=>/^https:\/\//i.test(row[5]) && Number.isFinite(Date.parse(row[2])) && row[3])
      .sort((a,b)=>Date.parse(b[2])-Date.parse(a[2]));
    result.rows=[];
    let budget=3;
    for(const row of byRecency){
      const key=publicationKey(row[5]);
      const french=editorialFrench[key] || prior.get(key);
      if(french){row[3]=french;row[12]='fr';result.rows.push(row)}
      else if(env.AZURE_TRANSLATOR_KEY && budget>0){pending.push({row,result});budget--}
    }
  }
  if(!pending.length)return;
  try {
    const headers={'content-type':'application/json','Ocp-Apim-Subscription-Key':env.AZURE_TRANSLATOR_KEY};
    if(env.AZURE_TRANSLATOR_REGION)headers['Ocp-Apim-Subscription-Region']=env.AZURE_TRANSLATOR_REGION;
    const res=await fetch(officialTranslator,{method:'POST',headers,signal:AbortSignal.timeout(8000),
      body:JSON.stringify(pending.map(({row})=>({Text:row[3].slice(0,350)})))});
    if(!res.ok)return;
    const translated=await res.json();
    if(!Array.isArray(translated) || translated.length!==pending.length)return;
    for(const [i,{row,result}] of pending.entries()){
      const french=translated[i]?.translations?.find(item=>item.to==='fr')?.text?.trim();
      if(french){row[3]=french;row[12]='fr';result.rows.push(row)}
    }
  } catch {
    // Conserver les titres déjà traduits. N'afficher ni secret, ni titre non traduit.
  }
}
