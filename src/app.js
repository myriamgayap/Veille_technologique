const $=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),date=s=>s?new Date(s).toLocaleDateString('fr-FR'):'—',time=s=>s?new Date(s).toLocaleString('fr-FR'):'Jamais',day=86400000;
const names=['IA','Réglementation','Métiers tech','Alertes cyber','Réseaux sociaux','Avis cyber','Nouveautés tech','Actualités cyber'], horizons=['IA et cybersécurité','Évolution réglementaire','Nouveaux métiers tech'],tabs=['Vue d’ensemble','Incidents IT','Synthèses','Sources','Pertinence'];
const seed=[
['IA','CNIL','2025-07-22','Développer une IA dans le respect du RGPD','Repères pour examiner les données personnelles utilisées dans un projet d’IA.','https://www.cnil.fr/fr/developpement-des-systemes-dia-les-recommandations-de-la-cnil-pour-respecter-le-rgpd'],
['Réglementation','CNIL','2025-06-19','IA et intérêt légitime','Recommandations pour documenter le choix de la base légale lors du développement d’un système.','https://www.cnil.fr/fr/recommandations-developpement-ia-interet-legitime'],
['Métiers tech','ANSSI','2025-01-01','Les professionnels de la cybersécurité','L’enquête étudie les parcours professionnels et plus de 23 000 offres françaises. Un point de départ pour comparer les compétences recherchées.','https://cyber.gouv.fr/offre-de-service/formations-entrainement-et-decouverte-des-metiers/observatoires-des-metiers/observatoire-des-metiers-enquete-2025/']];
seed.push(['Alertes cyber','CERT-FR','2024-02-09','Vulnérabilité dans Fortinet FortiOS et FortiProxy','Alerte historique sur le VPN SSL. Consulter le bulletin pour les versions affectées et les correctifs.','https://cert.cyber.gouv.fr/alerte/CERTFR-2024-ALE-004/','Alerte','',null,null,'2024-07-01']);
seed.push([
  'Avis cyber','Microsoft MSRC','2026-12-06','CVE-2026-145693 ? Microsoft Exchange Server',
  'Vuln?rabilit? exploit?e dans Outlook sur le Web (OWA) pour Exchange Server. Consulter le bulletin Microsoft pour les versions concern?es et les mesures d?att?nuation.',
  'https://msrc.microsoft.com/update-guide/en-US/advisory/CVE-2026-145693','Avis'
]);
const cyberNewsTheme = 'Actualités cyber';
const reviewedCyberCases = [
 {source:'The Record',date:'2026-12-23',title:'Cegid cyberattack disrupts banking connections for Qonto customers',url:'https://therecord.media/hackers-test-bank-accounts-after-cyberattack-on-french-accounting-firm',summary:'Cegid suspended two banking platforms during a security investigation. Qonto reported suspicious test transactions and disconnected the integration. No broader compromise of Qonto was established in the report.',action:'Identify whether your accounting and payment workflows depend on Cegid CRB or CSB. Check the provider’s official updates; use only approved alternative payment routes and reconcile transactions before retrying.',verify:'Confirm outstanding transactions against bank statements and validate the integration with the provider before restoring it.'},
 {source:'Le Monde Informatique · Sécurité',date:'2026-12-24',title:'BNP Paribas Factor suspends portal after unusual activity',url:'https://www.lemondeinformatique.fr/cybersecurite-conformite/bnp-paribas-factor-suspend-son-portail-apres-la-detection-d-operations-inhabituelles',summary:'The factoring subsidiary temporarily disabled its portal as a precaution. An intrusion or data leak has not been confirmed. The report also discusses separate incidents in Luxembourg and France.',action:'If your company uses the affected factoring portal, contact your usual account manager using an existing verified channel and arrange continuity for pending operations.',verify:'Reconcile each pending transaction and confirm official restoration before using the portal again.'},
 {source:'The Record',date:'2026-12-03',title:'BRED Banque Populaire cyberattack exposes customer data',url:'https://therecord.media/france-cyberattack-bred-breach',summary:'BRED temporarily suspended online banking and restricted transfers after a breach exposed customer information. The article reported no evidence of associated financial losses at that time.',action:'Affected customers should follow official bank communications, review transactions and beware of phishing messages. Security teams should review third-party access and test incident response procedures.',verify:'Confirm any suspicious transaction directly with the bank through a known channel; validate the scope and remediation from official updates.'},
 {source:'Le Monde Informatique · Sécurité',date:'2026-12-25',title:'Cyber incidents at French public services, Suez and TotalEnergies Belgium',url:'https://www.lemondeinformatique.fr/cybersecurite-conformite/cyberattaques-en-serie-a-noel-de-la-place-beauvau-a-suez-et-totalenergies',summary:'The report describes several distinct incidents, including interruptions of customer portals in France and Belgium. The causes and confirmed impacts differ by organisation; no common attack is established.',action:'Identify affected service providers and business dependencies. Use their official channels to verify the disruption and plan continuity without bypassing security controls.',verify:'Confirm the status of each service and check whether any data exposure has been confirmed.'}
];
const reviewedCyberRows = reviewedCyberCases.map(c=>[cyberNewsTheme,c.source,c.date,c.title,c.summary,c.url,'Article de presse']);
const reviewedCyberByUrl = new Map(reviewedCyberCases.map(c=>[publicationKey(c.url),c]));
const certAvisIndex=5, msrcIndex=6, kevIndex=7;
const horizonThemes = [[names[0],names[3],names[5],names[7]], [names[1]], [names[2]]];
const h1Filter = horizons[0];
const sources=['CERT-FR','CNIL','Microsoft Research','GitHub Status','BleepingComputer · Bluesky','CERT-FR · Avis','Microsoft MSRC','CISA · KEV',...editorialSources.map(source=>source.name)], urls=['https://www.cert.ssi.gouv.fr/alerte/','https://www.cnil.fr/fr','https://www.microsoft.com/en-us/research/blog/','https://www.githubstatus.com/','https://bsky.app/profile/bleepingcomputer.com','https://cert.cyber.gouv.fr/avis/','https://msrc.microsoft.com/update-guide','https://www.cisa.gov/known-exploited-vulnerabilities-catalog',...editorialSources.map(source=>source.site)];
const relevanceTab=4, eventsTab=5, scopeTab=6;
let db=JSON.parse(localStorage.signalDB||'{}'),notes=JSON.parse(localStorage.signalNotes||'[]'),tab=location.hash==='#pertinence'?relevanceTab:0,theme='',src='',q='',period=30,days=0,busy=false;
const persist=()=>{localStorage.signalDB=JSON.stringify(db)},items=()=>newestPublications([...(archiveState?.rows || []).filter(showArchivedPublication), ...feedCandidates(), ...savedSignals()].filter(isPublication).filter(visiblePublication)).map(knownPublication).map(frenchLegacyRow).map(editorialDisplayRow).sort((a,b)=>Date.parse(b[10] || b[2])-Date.parse(a[10] || a[2])),recent=(r,n)=>Date.now()-Date.parse(r[2])<=n*day,ok=i=>db[i]?.ok&&Date.now()-db[i].ts<day/24,link=(u,t)=>/^https?:\/\//i.test(u)?'<a target="_blank" rel="noopener" href="'+esc(u)+'">'+esc(t)+'</a>':'';
async function collect() {
  if (busy) return;
  busy = true;
  const attempts = sources.map((_,i)=>startSourceAttempt(i));
  if (tab===3) redraw();
  await Promise.all(sources.map(async (_,i)=>{
    try {
      const res = await fetch('/feed/'+i,{signal:AbortSignal.timeout(15000)});
      if (!res.ok) throw Error();
      const data = {};
      let updates;
      if (i===3) {
        const {incidents} = await res.json();
        if (!Array.isArray(incidents)) throw Error();
        data.inc = incidents;
        updates = githubPublications(incidents);
        recordGithubHistory(incidents);
      } else if (i===4) {
        const {feed} = await res.json();
        if (!Array.isArray(feed)) throw Error();
        updates = feed.filter(x=>x.post?.author?.did===socialDid)
          .map(x=>socialRow(x.post.record,x.post.uri.split('/').pop())).filter(Boolean);
      } else if (i===kevIndex) {
        updates = kevPublications(await res.json());
      } else {
        const doc = new DOMParser().parseFromString(await res.text(),'text/xml');
        if (doc.querySelector('parsererror') || !['rss','feed','RDF'].includes(doc.documentElement.localName)) throw Error();
        updates = [...doc.querySelectorAll('item,entry')].map(entry=>{
          const get = key=>entry.getElementsByTagName(key)[0]?.textContent || '';
          const title = get('title');
          const editorial = editorialSources[i-kevIndex-1];
          const theme = editorial?.theme ?? (i===0 ? names[3] : (i===certAvisIndex || i===msrcIndex) ? names[5] : i===2 || /intelligence artificielle|\bIA\b/i.test(title) ? names[0] : names[1]);
          const url = entry.querySelector('link')?.getAttribute('href') || get('link');
          const body = editorial ? '' : new DOMParser().parseFromString(get('description') || get('summary'),'text/html').body.textContent.slice(0,320);
          const published = get('pubDate') || get('published') || get('dc:date') || get('updated');
          const updated = get('updated') || get('modified');
          const kind = i===0 ? 'Alerte' : (i===certAvisIndex || i===msrcIndex) ? 'Avis' : '';
          return [theme,sources[i],published,title,body,url,kind,'',null,null,
            kind && Number.isFinite(Date.parse(updated)) ? updated : null];
        }).filter(row=>isPublication(row) && row[3] && (i!==2 || /AI|machine learning|language model|artificial intelligence/i.test(row[3]+' '+row[4])));
      }
      if (i!==3) {
        const merged = newestPublications([...(db[i]?.rows || []), ...updates]);
        if (i===msrcIndex || i===kevIndex || i>kevIndex) {
          merged.sort((a,b)=>Date.parse(a[10] || a[2])-Date.parse(b[10] || b[2]));
        }
        data.rows = merged.slice(-600);
      }
      endSourceAttempt(i, attempts[i], updates);
      db[i] = {...data,ok:true,ts:Date.now()};
    } catch {
      endSourceAttempt(i, attempts[i], null);
      db[i] = {...db[i],ok:false};
    }
  }));
  persist();
  busy = false;
  redraw();
}

function go(i){tab=i;history.replaceState(null,'',location.pathname+location.search+(i===relevanceTab?'#pertinence':i===actionsTab?'#actions':i===newsTab?'#actualites':''));render()}function filter(t,n=0){go(0);theme=t;days=n;q='';src='';render();$('#feed').scrollIntoView()}function list(){const cards=githubActionCards();let rows=items().filter(r=>matchesTechnologies(rowTechnology(r))&&(!theme||(theme===h1Filter ? horizonThemes[0].includes(r[0]) : r[0]===theme))&&(!src||src===r[1])&&(!days||recent(r,days))&&rowTechnology(r).toLowerCase().includes(q.trim().toLowerCase()));$('#results').innerHTML=rows.map(r=>'<article><span class="tag">'+esc(publicationLabel(r).toUpperCase())+'</span><h3>'+esc(r[3])+'</h3><p>'+esc(r[4])+'</p><small>'+esc(r[1])+' · '+esc(publicationDates(r))+' · '+link(r[5],'Lire la source')+'</small>'+actionButton(r,cards)+'</article>').join('')||'<div class="panel">Aucune publication pour ces filtres.</div>'}
function due(i){let start=new Date(2026,10,23),last=notes.find(x=>x.i===i),d=last?new Date(last.ts):start;if(i===0)d.setDate(d.getDate()+7);else d.setMonth(d.getMonth()+1);return d}
function filterHorizon(i){filter(i===0 ? h1Filter : names[i])}
function hz(){return horizons.map((h,i)=>'<button class="horizon" onclick="filterHorizon('+i+')"><b>H'+(i+1)+'</b><span>'+h+'<small>'+(i?'Mensuel':'Hebdomadaire')+' · '+(due(i)<new Date()?'En retard':'Échéance')+' '+date(due(i))+'</small></span></button>').join('')}
function opts(a,v){return a.map(x=>'<option '+(v===x?'selected':'')+'>'+esc(x)+'</option>').join('')}
function render(){nav.innerHTML=[0,newsTab,actionsTab,...tabs.keys()].filter((i,index,all)=>all.indexOf(i)===index).map(i=>'<button class="'+(tab===i?'active':'')+'" onclick="go('+i+')" '+(i===scopeTab?'data-scope-tab':'')+' aria-current="'+(tab===i?'page':'false')+'">'+esc(tabs[i])+'</button>').join('');let r=items().filter(x=>recent(x,period)),fresh=sources.filter((_,i)=>ok(i)).length;
if(!tab){view.innerHTML=homeShortcuts()+cyberNewsSection(true)+newsSection(true)+weekly()+'<div class="row"><h2>Indicateurs clés</h2><select aria-label="Période des indicateurs" onchange="period=+this.value;render()">'+[7,30].map(n=>'<option value="'+n+'" '+(n===period?'selected':'')+'>'+n+' derniers jours</option>').join('')+'</select></div><div class="grid">'+[['Publications',r.length,'Sur la période','filter(\'\',period)'],['Incidents IT',ok(3)&&db[3].inc.length?db[3].inc.length:'—','Couverture partielle','go(1)'],['Alertes prioritaires',ok(0)?r.filter(x=>x[0]===names[3]).length:'—','Bulletins d’alerte CERT-FR','filter(names[3],period)'],['Sources à jour',fresh+'/'+sources.length,busy?'Collecte en cours…':'Flux automatisés','go(3)']].map(([t,v,s,a])=>'<button class="card" onclick="'+a+'">'+t+'<strong>'+v+'</strong><small>'+s+'</small></button>').join('')+'</div><div class="cols"><section id="feed"><h2>Fil de veille</h2>'+technologyFilter()+'<div class="filters"><input aria-label="Recherche" placeholder="Rechercher une publication…" oninput="q=this.value;list()" value="'+esc(q)+'"><select aria-label="Thème" onchange="theme=this.value;list()"><option value="">Tous les thèmes</option>'+opts([h1Filter,...names,'Incident IT'],theme)+'</select><select aria-label="Source" onchange="src=this.value;list()"><option value="">Toutes les sources</option>'+opts([...new Set(items().map(x=>x[1]))],src)+'</select><select aria-label="Dates" onchange="days=+this.value;list()">'+[0,7,30].map(n=>'<option value="'+n+'" '+(days===n?'selected':'')+'>'+(n?n+' jours':'Toutes dates')+'</option>').join('')+'</select></div><div id="results"></div></section><aside><h2>Horizons de veille</h2>'+hz()+'<h2>État des services</h2><div class="panel">Outlook & Microsoft 365<p>Vérification auprès de Microsoft.</p>'+link('https://status.cloud.microsoft/','Consulter le statut officiel')+'</div></aside></div>';list()}
if(tab===relevanceTab)renderMonthlyReview();
if(tab===actionsTab)renderActions();
if(tab===newsTab)view.innerHTML=newsSection();
if(tab===1){const incidentCards=githubActionCards();view.innerHTML='<h2>Incidents IT</h2>'+cyberNewsSection()+'<h2>Statut des services</h2>'+[['Outlook & Microsoft 365','État public et périmètre des services Microsoft. Les incidents propres à ton organisation sont visibles dans le centre d’administration.','https://status.cloud.microsoft/'],['Azure','Disponibilité publique par région et service.','https://azure.status.microsoft/fr-fr/status']].map(x=>'<article><span class="tag">CONSULTATION MANUELLE</span><h3>'+x[0]+'</h3><p>'+x[1]+'</p>'+link(x[2],'Voir le statut officiel')+'</article>').join('')+'<article><h3>GitHub</h3><small>Dernière vérification réussie · '+time(db[3]?.ts)+'</small><p>'+(ok(3)?(db[3].inc.length?'Incidents signalés':'Aucun incident ouvert signalé par GitHub'):'Statut actuel indisponible')+'</p>'+githubPublications(db[3]?.inc).map(frenchLegacyRow).map(row=>'<p>'+link(row[5],row[3])+' · '+esc(githubStatuses[row[6]] || row[6])+' · '+time(row[10])+actionButton(row,incidentCards)+'</p>').join('')+link(urls[3],'État du service')+'</article>';}
if(tab===2)view.innerHTML=changesPanel()+'<h2>Calendrier des synthèses</h2>'+horizons.map((h,i)=>'<article><span class="tag">H'+(i+1)+'</span><h3>'+h+'</h3><p>Dernière synthèse · '+time(notes.find(n=>n.i===i)?.ts)+'<br>Prochaine échéance · '+date(due(i))+(due(i)<new Date()?' · En retard':'')+(i===2?'<br>Premier bilan à six mois · 23 mai 2027':'')+'</p><button onclick="saveNote('+i+')">Enregistrer une synthèse</button></article>').join('')+'<h2>Historique sur cet appareil</h2>'+ (notes.map(n=>'<article><b>H'+(n.i+1)+' · '+date(n.ts)+'</b><p>'+esc(n.text)+'</p></article>').join('')||'Aucune synthèse enregistrée.');
if(tab===3)renderSourceTracking()}
function saveNote(i){let t=prompt('Synthèse H'+(i+1)+' · Faits marquants, impact et sources');if(t?.trim()){notes.unshift({i,text:t.trim(),ts:Date.now()});localStorage.signalNotes=JSON.stringify(notes);render()}}
const socialDid = 'did:plc:kbdifeeymt5ppkl4gtq3i7be';
const socialName = 'BleepingComputer · Bluesky';
let streamStatus = 'Connexion en cours';
function socialRow(record, key) {
  const title = record.embed?.external?.title || record.text?.split('\n')[0];
  if (!title || !Number.isFinite(Date.parse(record.createdAt))) return null;
  return ['Réseaux sociaux', socialName, record.createdAt, title, 'Signal publié sur le compte du média.', 'https://bsky.app/profile/'+socialDid+'/post/'+key,'signal',record.embed?.external?.uri || ''];
}
function weekly() {
  const today = new Date();
  const monday = new Date(today);
  monday.setDate(today.getDate() - (today.getDay()+6)%7);
  monday.setHours(0,0,0,0);
  const incidents = ok(3) ? db[3].inc.map(x=>['Incident confirmé','GitHub Status',x.updated_at,githubFrenchTitle(x.components,x.status),'',x.shortlink]) : [];
  const cards = githubActionCards();
  const week = [...incidents,...items().filter(row=>row[0]!=='Incident IT')].filter(r=>matchesTechnologies(rowTechnology(r)) && Date.parse(r[2])>=+monday && Date.parse(r[2])<=+today);
  const priority = r=>r[0]==='Incident confirmé'?0:r[0]==='Alertes cyber'?1:r[0]==='Réseaux sociaux'?3:2;
  week.sort((a,b)=>priority(a)-priority(b)||Date.parse(b[2])-Date.parse(a[2]));
  return '<section class="weekly"><div class="row"><h2>À la une cette semaine</h2><small>Depuis le '+date(monday)+'</small></div><div class="highlights">'+(week.slice(0,3).map(r=>'<article><span class="tag">'+esc(publicationLabel(r).toUpperCase())+'</span><h3>'+link(r[5],r[3])+'</h3><small>'+esc(r[1])+' · '+time(r[2])+'</small>'+actionButton(r,cards)+'</article>').join('') || '<article>'+(busy?'Recherche des publications de la semaine…':'Aucun événement de cette semaine dans les données reçues.')+'</article>')+'</div></section>';
}
function redraw() {
  const input = document.activeElement;
  const search = input?.matches('input[aria-label="Recherche"]');
  const pos = search && input.selectionStart;
  render();
  if (search) {const field=document.querySelector('input[aria-label="Recherche"]');field?.focus({preventScroll:true});field?.setSelectionRange(pos,pos)}
}
function listen() {
  const socket = new WebSocket('wss://jetstream2.us-east.bsky.network/subscribe?wantedCollections=app.bsky.feed.post&wantedDids='+socialDid);
  socket.onopen=()=>{streamStatus='Connecté';if(tab===3)redraw()};
  socket.onmessage=({data})=>{
    let e;try{e=JSON.parse(data)}catch{return}
    const c=e.commit;
    if(e.did!==socialDid || c?.collection!=='app.bsky.feed.post')return;
    const url='https://bsky.app/profile/'+socialDid+'/post/'+c.rkey;
    let rows=(db[4]?.rows||[]).filter(r=>r[5]!==url);
    if(c.operation!=='delete' && c.record){const row=socialRow(c.record,c.rkey);if(row){rows.push(row);rememberPublications([row],Date.now(),false);saveSources()}}
    db[4]={...db[4],rows:rows.slice(-600)};
    persist();redraw();
  };
  socket.onclose=()=>{streamStatus='Reconnexion · relève chaque minute';if(tab===3)redraw();setTimeout(listen,15000)};
  socket.onerror=()=>socket.close();
}
let ctx=radar.getContext('2d');ctx.translate(380,135);ctx.strokeStyle='#526e46';for(let r=25;r<240;r+=29){ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.stroke()}for(let i=0;i<16;i++){ctx.rotate(Math.PI/8);ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(250,0);ctx.stroke()}ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,210,-1.2,-.55);ctx.fillStyle='#bcff582a';ctx.fill();for(let [x,y] of [[48,-56],[-92,44],[136,28],[-65,-81]]){ctx.fillStyle='#c8ff6a';ctx.fillRect(x,y,5,5)}if(location.hash==='#actions')tab=actionsTab;if(location.hash==='#actualites')tab=newsTab;render();collect();listen();setInterval(collect,60000);document.addEventListener("visibilitychange",()=>{if(!document.hidden)collect()});
