const kevEndpoint = 'https://raw.githubusercontent.com/cisagov/kev-data/develop/known_exploited_vulnerabilities.json';

function kevPublications(data) {
  if (!Array.isArray(data?.vulnerabilities)) throw new Error('Catalogue CISA KEV invalide');
  return data.vulnerabilities
    .filter(entry=>/^CVE-\d{4}-\d+$/.test(entry.cveID) && /^\d{4}-\d{2}-\d{2}$/.test(entry.dateAdded) && Number.isFinite(Date.parse(entry.dateAdded)))
    .sort((a,b)=>a.dateAdded.localeCompare(b.dateAdded))
    .map(entry=>[
      'Avis cyber', 'CISA · KEV', entry.dateAdded,
      entry.cveID+' · '+entry.vendorProject+' '+entry.product,
      'Vulnérabilité exploitée recensée par la CISA. Consulter le catalogue pour les mesures recommandées.',
      'https://www.cisa.gov/known-exploited-vulnerabilities-catalog?search_api_fulltext='+entry.cveID,
      'Exploitation confirmée'
    ]);
}

function bulletinReference(url) {
  return /^https?:\/\/(?:www\.cert\.ssi\.gouv\.fr|cert\.cyber\.gouv\.fr)\/(?:alerte|avis)\/(CERTFR-\d{4}-(?:ALE|AVI)-\d+)\/?(?:[?#]|$)/i.exec(url)?.[1].toUpperCase();
}

function microsoftCve(url) {
  return /^https:\/\/msrc\.microsoft\.com\/update-guide\/(?:[a-z]{2}-[a-z]{2}\/)?(?:vulnerability|advisory)\/(CVE-\d{4}-\d+)\/?(?:[?#]|$)/i.exec(url)?.[1].toUpperCase();
}

function versionedBulletin(url) {
  return Boolean(bulletinReference(url) || microsoftCve(url));
}

function publicationKey(url) {
  const cve = microsoftCve(url);
  if (cve) return 'https://msrc.microsoft.com/update-guide/vulnerability/'+cve;
  const reference = bulletinReference(url);
  if (!reference) return url.replace(/\/$/, '');
  const section = reference.includes('-ALE-') ? 'alerte' : 'avis';
  return 'https://cert.cyber.gouv.fr/'+section+'/'+reference;
}

function newestPublications(rows) {
  const publications = new Map();
  for (const row of rows) {
    const id = publicationKey(row[5]);
    const previous = publications.get(id);
    if (!previous || !versionedBulletin(row[5]) ||
        Date.parse(row[10] || row[2]) >= Date.parse(previous[10] || previous[2])) publications.set(id,row);
  }
  return [...publications.values()];
}

function publicationLabel(row) {
  if (row[1]==='CISA · KEV') return row[6];
  const reference = bulletinReference(row[5]);
  return reference ? (reference.includes('-ALE-') ? 'Alerte' : 'Avis') : row[0];
}
