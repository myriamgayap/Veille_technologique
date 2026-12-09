const newsTab = tabs.push('Actualités IA & tech') - 1;
const editorialByName = new Map(editorialSources.map(source=>[source.name,source]));
const editorialThemes = ['IA','Nouveautés tech'];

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

function contextualAction(row) {
  const source = editorialByName.get(row[1]);
  const cyber = officialSecurityPublication(row);
  if (!source && !cyber) return null;
  const guide = reviewedActions[publicationId(row)] || editorialGuides[source?.guide || 'cyber'];
  return {
    ...guide, row,
    priority:cyber && (row[0]==='Alertes cyber' || row[6]==='Exploitation confirmée') ? 'À vérifier en priorité si concerné' : guide.priority,
    kind:cyber ? 'Avis cyber' : 'Actualité'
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
    <p><small>${esc(row[1])} · ${date(row[2])}</small></p>${actionButton(row,[])}</article>`;
}

function newsSection(compact=false) {
  return '<section class="news-desk" aria-label="Actualités IA et tech">'+
    '<div class="row"><h2>Actualités IA &amp; tech</h2>'+(compact?'<button type="button" onclick="go(newsTab)">Toutes les actualités</button>':'')+'</div>'+
    '<p>Nouveaux outils, modèles et évolutions : ces publications sont séparées des pannes et des alertes cyber.</p>'+
    editorialThemes.map(label=>{
      const rows = newsRows(label,compact?2:6);
      return '<section><h3>'+esc(label)+'</h3><div class="highlights">'+
        (rows.length?rows.map(newsCard).join(''):'<article>Aucune publication chargée pour ce thème. Voir l’état des flux dans <button type="button" onclick="go(3)">Sources</button>.</article>')+
        '</div></section>';
    }).join('')+(compact?'':'<p><small>Les titres sont présentés en français. Les liens ouvrent les articles originaux, parfois en anglais. Les recommandations du site sont des points de départ.</small></p>')+'</section>';
}

function actionDesk() {
  const relevant = items().filter(row=>matchesTechnologies(rowTechnology(row)));
  const selected = [
    relevant.find(row=>contextualAction(row)?.priority==='À vérifier en priorité si concerné'),
    relevant.find(row=>editorialByName.has(row[1]) && row[0]==='IA'),
    relevant.find(row=>editorialByName.has(row[1]) && row[0]==='Nouveautés tech')
  ].filter(Boolean);
  return selected.length ? '<section class="news-desk"><h3>Par quoi commencer ?</h3><div class="highlights">'+selected.map(row=>{
    const action = contextualAction(row);
    return `<article><span class="tag">${esc(action.priority)}</span><h3>${esc(row[3])}</h3>
      <p><small>${esc(row[1])} · ${date(row[2])}</small></p>${actionButton(row,[])}</article>`;
  }).join('')+'</div></section>' : '';
}

function contextualActionMarkup(action) {
  const row = action.row;
  return `<article id="action-detail"><span class="tag">${esc(action.priority)}</span>
    <h3 tabindex="-1">${esc(row[3])}</h3><p><small>${esc(action.kind)} · ${date(row[2])} · ${link(row[5],row[1])}</small></p>
    <h4>Suis-je concernée ?</h4><p>${esc(action.affected)}</p>
    <h4>Que faire maintenant ?</h4><p><strong>Conseil pratique du site</strong> · ${esc(action.action)}</p>
    <h4>Comment vérifier ?</h4><p>${esc(action.verify)}</p>
    <p><small>Ce conseil est une piste de vérification, pas une consigne officielle. Consulte la source pour les détails.</small></p></article>`;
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
