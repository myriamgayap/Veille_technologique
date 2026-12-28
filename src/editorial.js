const newsTab = tabs.push('Actualités IA & tech') - 1;
const editorialByName = new Map(editorialSources.map(source=>[source.name,source]));
const editorialThemes = ['IA','Nouveautés tech'];
// Title-based relevance hints, not verified country attribution.
const europeHint = /\b(?:france|french|fran[cç]ais(?:e|es)?|paris|lyon|europe(?:an|enne)?|européen(?:ne)?|belgi(?:um|que|an)|luxembourg|german(?:y)?|allemagne|ital(?:y|ie|ian)|spain|espagne|spanish|netherlands|dutch|pays-bas|uk|united kingdom|british|royaume-uni|swiss|suisse|poland|polish|pologne|portugal|sweden|suède|norway|norvège|finland|finlande|denmark|danemark|ireland|irlande|austria|autriche|greece|grèce|cegid|qonto|arkéa|arkea|bred|bnp paribas|floa|mistral ai|dataiku|totalenergies|suez)\b/i;
const franceHint = /\b(?:france|french|fran[cç]ais(?:e|es)?|paris|lyon|cegid|qonto|arkéa|arkea|bred|floa|mistral ai|dataiku)\b/i;
const financeHint = /\b(?:banks?|banking|banques?|bancaires?|fintech|payment[s]?|paiements?|credit|crédit|finance|financial|affacturage|iban|cegid|qonto|arkéa|arkea|bred|bnp paribas|floa|fidelity)\b/i;
let cyberFilter='europe';
function cyberNewsSection(compact=false) {
  const all=items().filter(row=>row[0]===cyberNewsTheme && recent(row,30) && Date.parse(row[2])<=Date.now());
  const text=row=>row[3]+' '+row[4];
  const reviewed=row=>reviewedCyberByUrl.has(publicationId(row));
  const order=(a,b)=>Date.parse(b[2])-Date.parse(a[2]);
  const matched=all.filter(row=>cyberFilter==='all'||(cyberFilter==='finance'?financeHint.test(text(row)):cyberFilter==='france'?franceHint.test(text(row)):europeHint.test(text(row))));
  const checked=matched.filter(reviewed).sort(order);
  const recentPress=matched.filter(row=>!reviewed(row)).sort(order);
  const lead=compact?[...recentPress.slice(0,cyberFilter==='finance'?1:2),...checked.slice(0,cyberFilter==='finance'?3:2)]:checked;
  const rows=[...lead,...matched.filter(row=>!lead.includes(row)).sort(order)].slice(0,compact?4:40);
  return '<section class="news-desk" aria-label="Actualités cyber"><div class="row"><h2>Cyberattaques &amp; actualités cyber</h2>'+
    (compact?'<button type="button" onclick="go(1)">Voir les incidents</button>':'')+'</div>'+
    '<p>France et Europe en priorité · Presse spécialisée, distincte des alertes officielles et des pannes de service. Les articles et revendications ne sont pas automatiquement des incidents confirmés.</p>'+
    '<div class="filters">'+[['europe','France / Europe'],['france','France'],['finance','Banques & finance'],['all','Monde']].map(([key,title])=>'<button type="button" data-cyber-filter="'+key+'" aria-pressed="'+(cyberFilter===key)+'">'+title+'</button>').join('')+'</div>'+
    '<p><small>30 derniers jours · recherche indicative dans les titres ; dernières actualités et cas relus. Monde affiche toutes les sources.</small></p><div class="highlights">'+
    (rows.length?rows.map(row=>'<article><span class="tag">'+(reviewed(row)?'Article vérifié · voir la source':'Presse · à vérifier')+'</span><h3>'+link(row[5],row[3])+'</h3>'+(row[4]?'<p>'+esc(row[4])+'</p>':'')+'<p><small>'+esc(row[1])+' · '+date(row[2])+'</small></p>'+actionButton(row,[])+'</article>').join(''):'<article>Aucun article correspondant reçu. Consulte les sources ou élargis le filtre.</article>')+'</div></section>';
}
document.addEventListener('click',event=>{
  const button=event.target.closest('button[data-cyber-filter]');
  if(!button)return;
  cyberFilter=button.dataset.cyberFilter;
  render();
  document.querySelector('button[data-cyber-filter="'+cyberFilter+'"]')?.focus();
});

const editorialGuides = {
  ai: {
    priority:'À tester si utile',
    affected:'Personnes qui utilisent déjà l’outil ou l’API annoncée, ou qui évaluent un cas d’usage IA.',
    action:'Lis l’annonce pour vérifier le produit, les conditions d’accès et les limites. Si ton usage est concerné, choisis un exemple réaliste avec des données non sensibles et compare le résultat à ton outil actuel.',
    verify:'Note les écarts de qualité, le temps gagné et le coût si celui-ci est documenté. Ne change pas le flux de travail sur la seule base de l’annonce.'
  },
  models: {
    priority:'À évaluer',
    affected:'Personnes qui comparent des modèles, bibliothèques ou jeux de données pour un projet.',
    action:'Ouvre la fiche ou le dépôt associé. Vérifie la licence, les ressources nécessaires et les limites décrites. Essaie-le en local ou dans un environnement de test, sans données confidentielles.',
    verify:'Compare sur deux ou trois exemples de ton projet. Garde le modèle actuel si le gain n’est pas net.'
  },
  devops: {
    priority:'À vérifier',
    affected:'Équipes qui utilisent le produit GitHub ou la fonctionnalité mentionnée dans l’annonce.',
    action:'Vérifie si l’annonce concerne une fonctionnalité utilisée dans tes dépôts et si elle modifie un comportement, une permission ou une échéance. Si oui, teste dans un dépôt de test avant toute modification en production.',
    verify:'Contrôle que le workflow concerné passe et que les permissions n’ont pas changé par surprise.'
  },
  cloud: {
    priority:'À vérifier',
    affected:'Personnes qui exploitent les services réseau, web ou cloud concernés par l’annonce.',
    action:'Vérifie si la fonctionnalité, la région et les conditions décrites correspondent à ton installation. Prépare un test séparé avant d’activer ou de changer un réglage.',
    verify:'Compare le comportement et les journaux avant et après le test. Garde une marche arrière avant de changer la production.'
  },
  read: {
    priority:'À lire',
    affected:'Personnes qui suivent le sujet ou le produit évoqué dans l’article.',
    action:'Lis l’article et identifie le fait nouveau. Si cela change un choix, un coût ou une échéance pour toi, vérifie le point auprès de la source officielle et note la prochaine décision. Sinon, aucune action immédiate.',
    verify:'Distingue ce qui est annoncé de ce qui est déjà disponible.'
  },
  'cyber-news': {
    priority:'À vérifier si concerné',
    affected:'Organisations ou utilisateurs mentionnés par l’article, et leurs prestataires concernés. Un article de presse ne confirme pas une compromission.',
    action:'Vérifie le périmètre et le statut auprès de l’organisation concernée. Si une dépendance existe, informe son responsable, conserve les preuves et applique le plan de continuité validé.',
    verify:'Vérifie les communications officielles avant de conclure à une fuite, à une intrusion ou à un rétablissement.'
  },
  cyber: {
    priority:'À vérifier',
    affected:'Organisations qui utilisent un produit ou une version cités dans le bulletin. Le site ne connaît pas ton inventaire.',
    action:'Compare le bulletin officiel à ton inventaire : produit, version et exposition. Si un équipement est concerné, transmets le bulletin à son responsable et prépare le correctif ou la mesure recommandée par l’éditeur dans un environnement de test.',
    verify:'Confirme la version installée et le bon fonctionnement après le changement. Ne déduis pas une version corrigée du titre seul.'
  }
};

const reviewedActions = {
  'https://blog.github.com/changelog/2026-12-08-dependabot-will-require-docker-v23-or-higher-ga': {
    priority:'À planifier si concerné',
    affected:'Équipes qui exécutent les mises à jour Dependabot avec Docker sur leurs propres serveurs d’exécution.',
    action:'GitHub annonce Docker Engine 23.0.0 minimum à partir du 1er février 2027 pour cet usage. Recense les serveurs concernés, vérifie leur version et teste la mise à niveau sur un serveur de test avant de la généraliser.',
    verify:'Lance une exécution Dependabot sur le serveur de test et vérifie que la mise à jour des dépendances se termine.'
  },
  'https://huggingface.co/blog/recall-eval': {
    priority:'À tester si utile',
    affected:'Équipes qui développent un agent reposant sur une mémoire de conversations ou de documents.',
    action:'Choisis trois faits fictifs que ton agent doit retrouver. Demande-lui de les restituer après plusieurs échanges, puis refais le test avec une information absente pour voir s’il sait dire qu’il ne la trouve pas.',
    verify:'Compte les faits retrouvés sans erreur et note les réponses inventées. Conserve les mêmes cas de test pour comparer les versions.'
  },
  'https://blog.cloudflare.com/consent-aware-rum-zaraz': {
    priority:'À vérifier',
    affected:'Sites utilisant Cloudflare Zaraz qui évaluent la mesure de performance des visiteurs.',
    action:'Si tu utilises déjà Zaraz, compare le comportement de la mesure de performance sur un site de test avant et après le choix de consentement. Vérifie les conditions décrites par Cloudflare pour ton offre et les régions visées.',
    verify:'Vérifie dans les requêtes réseau et le tableau de bord que les mesures ne remontent que dans les conditions attendues.'
  }
};

let editorialFrenchMode = pref('editorialLanguage')==='fr';

function editorialDisplayRow(row) {
  const reviewed = reviewedCyberByUrl.get(publicationId(row));
  if(reviewed) {
    row=[...row]; row[3]=reviewed.title;row[4]=reviewed.summary;
    row[6]='Article de presse';
  }
  if (!editorialFrenchMode || editorialByName.get(row[1])?.language!=='en') return row;
  const translated = editorialFrench[publicationId(row)];
  if (!translated) return row;
  const result = [...row];
  result[3] = translated;
  return result;
}

const englishGuides = {
  ai: {
    priority:'Test if useful',
    affected:'People who already use the announced tool or API, or are evaluating a similar AI use case.',
    action:'Read the source for access requirements and limitations. If the change is relevant, run a small test using non-sensitive examples and compare it with your current approach.',
    verify:'Record output quality, time saved and any documented costs before changing your workflow.'
  },
  models: {
    priority:'Evaluate',
    affected:'Teams considering new models, libraries or datasets for a project.',
    action:'Check the license, resource requirements and documented limitations. Then run a test in a separate environment with no confidential data.',
    verify:'Compare the model with your current option using the same two or three representative examples.'
  },
  devops: {
    priority:'Check if affected',
    affected:'Teams using the GitHub feature mentioned in the announcement.',
    action:'Check whether the change affects your workflows, permissions or deadlines. Try it in a test repository before changing production.',
    verify:'Confirm the workflow still passes and permissions have not broadened.'
  },
  cloud: {
    priority:'Check if affected',
    affected:'Teams using the network, web or cloud services described in the announcement.',
    action:'Check whether the feature, region and conditions match your setup. Test the change separately and prepare a rollback before you change production.',
    verify:'Compare behaviour and logs before and after the test.'
  },
  read: {
    priority:'Read and assess',
    affected:'People who follow or use the technology discussed in the article.',
    action:'Identify what actually changed. If that affects a decision, cost or deadline, confirm it with the original source and write down the next step.',
    verify:'Distinguish a reported change from an official announcement and an announcement from general availability.'
  },
  'cyber-news': {
    priority:'Check if affected',
    affected:'Organisations, customers and suppliers named in the report. A media report alone does not establish a compromise.',
    action:'Check the affected services and scope with the organisation through its official channels. If your environment depends on it, notify the owner and follow the approved incident and continuity procedures.',
    verify:'Confirm the incident status, any data exposure and service restoration with the official source.'
  },
  cyber: {
    priority:'Check if affected',
    affected:'Organisations that use the products or versions named in the advisory.',
    action:'Check your inventory against the official notice. If you are affected, send the notice to the system owner and validate the vendor’s fix or mitigation in a test environment.',
    verify:'Confirm the installed version and normal operation after the change. Do not infer fixed versions from the headline.'
  }
};

const englishReviewedActions = {
  'https://blog.github.com/changelog/2026-12-08-dependabot-will-require-docker-v23-or-higher-ga': {
    priority:'Plan if affected',
    affected:'Teams running Dependabot updates with Docker on their own self-hosted runners.',
    action:'GitHub says this setup will require Docker Engine 23.0.0 or later from 1 February 2027. Inventory the relevant runners, check their Docker versions and test the upgrade on one runner.',
    verify:'Run a Dependabot update on the test runner and confirm that it completes.'
  },
  'https://huggingface.co/blog/recall-eval': {
    priority:'Test if useful',
    affected:'Teams building an AI agent that retrieves information from past conversations or documents.',
    action:'Choose three fictional facts for the agent to recall after several exchanges. Then ask for a fact that is absent and see whether the agent can say it does not know.',
    verify:'Count correct recalls and invented answers. Keep the same examples when comparing versions.'
  },
  'https://blog.cloudflare.com/consent-aware-rum-zaraz': {
    priority:'Check if affected',
    affected:'Sites using Cloudflare Zaraz that are considering real-user performance monitoring.',
    action:'If you use Zaraz, compare monitoring on a test site before and after a visitor consents. Check Cloudflare’s conditions for your plan and regions.',
    verify:'Check the network requests and dashboard to confirm that measurements appear only under the expected conditions.'
  }
};

function contextualAction(row) {
  const source = editorialByName.get(row[1]);
  const cyber = officialSecurityPublication(row);
  if (!source && !cyber) return null;
  const english = !editorialFrenchMode && (row[0]===cyberNewsTheme || source?.language==='en' || row[1]===sources[msrcIndex] || row[1]===sources[kevIndex]);
  const reviewed = reviewedCyberByUrl.get(publicationId(row));
  const guide = (english && reviewed ? {priority:'Check if affected',affected:reviewed.summary,action:reviewed.action,verify:reviewed.verify} : null) ||
    (english ? englishReviewedActions : reviewedActions)[publicationId(row)] ||
    (english ? englishGuides : editorialGuides)[source?.guide || 'cyber'];
  return {
    ...guide, row, english,
    priority:cyber && (row[0]==='Alertes cyber' || row[6]==='Exploitation confirmée') ?
      (english ? 'Check first if affected' : 'À vérifier en priorité si concerné') : guide.priority,
    kind:cyber ? (english ? 'Security advisory' : 'Avis cyber') : row[0]===cyberNewsTheme ? (english?'Cyber news · media report':'Actualité cyber · presse') : (english ? 'Tech news' : 'Actualité')
  };
}

function newsRows(theme, limit) {
  const rows = items().filter(row=>row[0]===theme && (editorialByName.has(row[1]) || row[1]==='CNIL'));
  const distinct = new Set();
  const diversified = rows.filter(row=>{
    if (distinct.has(row[1])) return false;
    distinct.add(row[1]);
    return true;
  });
  const primary = diversified.filter(row=>editorialByName.get(row[1])?.language==='en');
  const secondary = diversified.filter(row=>!primary.includes(row));
  const selected = [...primary.slice(0,secondary.length?limit-1:limit),...secondary].slice(0,limit);
  return [...selected,...rows.filter(row=>!selected.includes(row)).slice(0,limit-selected.length)];
}

function homeShortcuts() {
  const links=[
    [newsTab,'Quoi de neuf ?','Les annonces IA et tech'],
    [1,'Y a-t-il une panne ?','Les incidents et leur statut'],
    [actionsTab,'Que faire ?','Les actions et les contrôles']
  ];
  return '<section class="grid signal-shortcuts" aria-label="Accès rapides">'+links.map(([i,title,detail])=>
    `<button type="button" class="card" onclick="go(${i})"><b>${title}</b><small>${detail}</small></button>`).join('')+ '</section><section class="panel exam-links" aria-label="Suivi de la veille">' +
    '<strong>Suivi de la veille</strong> <button type="button" onclick="go(2)">H1, H2 et H3 · Synthèses et échéances</button> '+
    '<button type="button" onclick="go(relevanceTab)">Indicateurs de pertinence</button></section>';
}

function newsCard(row) {
  return `<article><span class="tag">${esc(row[0])}</span><h3>${link(row[5],row[3])}</h3>
    <p><small>${esc(row[1])} · ${date(row[2])}${editorialByName.get(row[1])?.language==='en'?' · Source en anglais':''}</small></p>${actionButton(row,[])}</article>`;
}

function newsSection(compact=false) {
  return '<section class="news-desk" aria-label="Actualités IA et tech">'+
    '<div class="row"><h2>Actualités IA &amp; tech</h2>'+(compact?'<button type="button" onclick="go(newsTab)">Toutes les actualités</button>':'')+'</div>'+
    (compact?'':'<div class="filters" aria-label="Langue des actualités"><button type="button" data-editorial-language="original" aria-pressed="'+!editorialFrenchMode+'">Titres originaux · actions en anglais</button><button type="button" data-editorial-language="fr" aria-pressed="'+editorialFrenchMode+'">Version française si disponible</button></div>')+
    '<p>Nouveaux outils, modèles et évolutions : ces publications sont séparées des pannes et des alertes cyber.</p>'+
    editorialThemes.map(label=>{
      const rows = newsRows(label,compact?2:6);
      return '<section><h3>'+esc(label)+'</h3><div class="highlights">'+
        (rows.length?rows.map(newsCard).join(''):'<article>Aucune publication chargée pour ce thème. Voir l’état des flux dans <button type="button" onclick="go(3)">Sources</button>.</article>')+
        '</div></section>';
    }).join('')+(compact?'':'<p><small>Les articles restent accessibles dans leur langue d’origine. Les conseils des sources anglophones sont en anglais par défaut. La version française reprend les traductions déjà vérifiées lorsqu’elles existent.</small></p>')+'</section>';
}

function actionDesk() {
  const relevant = items().filter(row=>matchesTechnologies(rowTechnology(row)));
  const selected = [
    relevant.find(row=>reviewedCyberByUrl.has(publicationId(row)) && recent(row,30)),
    relevant.find(row=>['À vérifier en priorité si concerné','Check first if affected'].includes(contextualAction(row)?.priority)),
    relevant.find(row=>editorialByName.has(row[1]) && row[0]==='IA'),
    relevant.find(row=>editorialByName.has(row[1]) && row[0]==='Nouveautés tech')
  ].filter(Boolean);
  return selected.length ? '<section class="news-desk"><h3>Par quoi commencer ?</h3><div class="highlights">'+selected.map(row=>{
    const action = contextualAction(row);
    return `<article><span class="tag">${esc(action.priority)}</span><h3>${esc(row[3])}</h3>
      <p><small>${esc(row[1])} · ${date(row[2])}${editorialByName.get(row[1])?.language==='en'?' · Source en anglais':''}</small></p>${actionButton(row,[])}</article>`;
  }).join('')+'</div></section>' : '';
}

function contextualActionMarkup(action) {
  const row = action.row;
  const labels = action.english
    ? ['Who is affected?', 'What should I do next?', 'Practical guidance', 'How can I verify it?', 'This is practical guidance from Signal. Check the original source for official recommendations.']
    : ['Suis-je concernée ?', 'Que faire maintenant ?', 'Conseil pratique du site', 'Comment vérifier ?', 'Ce conseil est une piste de vérification. Consulte la source pour les recommandations officielles.'];
  return `<article id="action-detail" lang="${action.english?'en':'fr'}"><span class="tag">${esc(action.priority)}</span>
    <h3 tabindex="-1">${esc(row[3])}</h3><p><small>${esc(action.kind)} · ${date(row[2])} · ${link(row[5],row[1])}</small></p>
    <h4>${labels[0]}</h4><p>${esc(action.affected)}</p>
    <h4>${labels[1]}</h4><p><strong>${labels[2]}</strong> · ${esc(action.action)}</p>
    <h4>${labels[3]}</h4><p>${esc(action.verify)}</p>
    <p><small>${labels[4]}</small></p></article>`;
}

function githubFrenchTitle(components, status) {
  const product = (components || []).map(x=>typeof x==='string'?x:x?.name).filter(Boolean).join(', ');
  return (['resolved','postmortem'].includes(status) ? 'Incident GitHub résolu' : 'Incident GitHub') +(product ? ' · '+product : '');
}

function frenchLegacyRow(row) {
  let title, description;
  if (row[1]===sources[3]) {
    title=githubFrenchTitle(row[11] || db[3]?.inc?.find(incident=>publicationKey(incident.shortlink || '')===publicationId(row))?.components,row[6]);
    description='Consulte le statut officiel pour le détail du périmètre et les mises à jour.';
  } else if (row[1]===sources[msrcIndex]) {
    title='Bulletin de sécurité Microsoft'+(microsoftCve(row[5])?' · '+microsoftCve(row[5]):'');
    description='Vérifie les produits, versions et mesures recommandées dans le bulletin officiel.';
  } else if (row[1]==='Microsoft Research') {
    title='Nouvelle publication de Microsoft Research sur l’IA';
    description='L’article d’origine est accessible via le lien de la source.';
  } else if (socialSignal(row)) {
    title='Signal cyber à vérifier · BleepingComputer';
    description='Ouvre le signalement original pour l’examiner avant de le considérer comme confirmé.';
  } else return row;
  const display=[...row];
  display[3]=title;display[4]=description;
  display[13]=row[3]+' '+row[4];
  return display;
}

document.addEventListener('click', event=>{
  const button = event.target.closest('button[data-editorial-language]');
  if (!button) return;
  const choice = button.dataset.editorialLanguage;
  editorialFrenchMode = choice==='fr';
  put('editorialLanguage',choice);
  render();
  $(`button[data-editorial-language="${choice}"]`)?.focus();
});
