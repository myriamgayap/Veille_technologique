module.exports = async function collectDaily(request, response) {
  if (request.method !== 'GET') return response.status(405).end();

  try {
    const upstream = await fetch('https://observatoire-signal-myriam.brightcress3.chatgpt.site/archive', {
      signal: AbortSignal.timeout(20000),
      headers: {'cache-control':'no-cache'}
    });
    if (!upstream.ok) throw new Error('Archive indisponible');
    const {at,sources} = await upstream.json();
    if (!Number.isFinite(at) || Date.now()-at > 15*60000 || !Array.isArray(sources)) {
      throw new Error('Archive non actualisée');
    }
    const failed = [0,2,5,6,7,15,16,17,18,19].filter(i=>!sources[i]?.ok);
    return response.status(failed.length ? 502 : 200).json({at,failed});
  } catch {
    return response.status(502).json({error:'Collecte serveur indisponible'});
  }
};
