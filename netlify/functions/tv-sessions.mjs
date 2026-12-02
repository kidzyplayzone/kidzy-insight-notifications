export default async request => {
  const reply = (body, status = 200) =>
    Response.json(body, {status, headers:{'Cache-Control':'no-store'}});
  if (request.method !== 'GET') return reply({error:'Method not allowed'}, 405);
  const configured = process.env.KIDZY_COUNTER_URL || '';
  if (!/^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(configured)) {
    return reply({error:'Set KIDZY_COUNTER_URL to the Counter web app /exec link.'}, 503);
  }
  try {
    const response = await fetch(configured + '?page=tv-data', {signal:AbortSignal.timeout(10000)});
    if (!response.ok || !response.headers.get('content-type')?.includes('application/json')) {
      return reply({error:'Counter did not return timer data.'}, 502);
    }
    const sessions = await response.json();
    if (!Array.isArray(sessions)) return reply({error:'Invalid timer data.'}, 502);
    return reply(sessions);
  } catch {
    return reply({error:'Could not reach Counter timer data.'}, 502);
  }
};
