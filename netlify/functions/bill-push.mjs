import { timingSafeEqual } from 'node:crypto';
import { getStore } from '@netlify/blobs';
import webPush from 'web-push';

function authorized(request, secret) {
  const supplied = Buffer.from(request.headers.get('authorization') || '');
  const expected = Buffer.from('Bearer ' + secret);
  return secret && supplied.length === expected.length && timingSafeEqual(supplied, expected);
}

export default async request => {
  const { VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT,
    INSIGHT_URL, PUSH_SETUP_KEY, PUSH_BILL_KEY } = process.env;
  const reply = (body, status = 200) => Response.json(body, {status, headers:{'Cache-Control':'no-store'}});
  if (![VAPID_PUBLIC_KEY,VAPID_PRIVATE_KEY,VAPID_SUBJECT,INSIGHT_URL,PUSH_SETUP_KEY,PUSH_BILL_KEY].every(Boolean)) {
    return reply({error:'Bill notifications need to be configured.'}, 503);
  }
  if (request.method === 'GET') return reply({key:VAPID_PUBLIC_KEY, insight:INSIGHT_URL});
  if (request.method !== 'POST') return reply({error:'Method not allowed.'}, 405);
  let body;
  try { body = await request.json(); } catch { return reply({error:'Invalid request.'},400); }
  const store = getStore({name:'bill-push', consistency:'strong'});
  if (body?.action === 'subscribe') {
    if (!authorized(request,PUSH_SETUP_KEY)) return reply({error:'Incorrect notification setup key.'},401);
    const subscription = body.subscription;
    try {
      const endpoint = new URL(subscription.endpoint);
      if (endpoint.origin !== 'https://web.push.apple.com' && !/^https:\/\/[a-z0-9-]+\.push\.apple\.com$/.test(endpoint.origin)) throw Error();
      if (endpoint.username || endpoint.password ||
          !/^[\w-]{87}$/.test(subscription.keys.p256dh) ||
          !/^[\w-]{22}$/.test(subscription.keys.auth)) throw Error();
    } catch { return reply({error:'Enable notifications from Insight on your iPhone Home Screen.'},400); }
    await store.setJSON('owner-iphone',subscription);
    return reply({ok:true});
  }
  if (!['bill','attendance'].includes(body?.action) || !authorized(request,PUSH_BILL_KEY)) {
    return reply({error:'Not authorized.'},401);
  }
  const attendance = body.action === 'attendance';
  const names = new Map([['shahala','SHAHALA P.K'],['shiji','SHIJI JAMES']]);
  if (attendance) {
    if (!names.has(body.staff) || !['in','out','pending','missing-in'].includes(body.kind) ||
        !/^attendance-\d{4}-\d{2}-\d{2}-(?:shahala|shiji)-(?:in|out|pending|missing-in)$/.test(body.id) ||
        !/^(?:[1-9]|1[0-2]):[0-5]\d:[0-5]\d (?:AM|PM)$/.test(body.time)) {
      return reply({error:'Invalid attendance alert.'},400);
    }
  } else if (!/^KZ-[a-z0-9-]{1,80}$/i.test(body.id) || !Number.isSafeInteger(body.paise) ||
      body.paise < 0 || !['Cash','GPay','Cash + GPay'].includes(body.payment) && body.paise !== 0) {
    return reply({error:'Invalid bill.'},400);
  }
  const subscription = await store.get('owner-iphone',{type:'json'});
  if (!subscription) return reply({sent:false});
  const durations = new Map([
    ['30 mins','30 Mins'], ['1 hour','1 Hour'], ['2 hours','2 Hours'],
    ['Unlimited','Unlimited'], ['Free Visit','Free Visit']
  ]);
  const duration = durations.get(body.duration);
  const kids = body.kids;
  const title = Number.isInteger(kids) && kids > 0 && kids <= 30 && duration
    ? kids + (kids === 1 ? ' Kid · ' : ' Kids · ') + duration
    : 'New Kidzy bill';
  const amount = ((body.paise || 0) / 100).toLocaleString('en-IN',{style:'currency',currency:'INR'});
  const missingCheckIn = attendance && body.kind === "missing-in";
  const pendingCheckout = attendance && body.kind === "pending";
  try {
    await webPush.sendNotification(subscription, JSON.stringify({
      id:body.id,
      title:missingCheckIn ? 'Staff check-in pending' : pendingCheckout ? 'Staff check-out pending' : attendance ? (body.kind === 'in' ? 'Staff checked in' : 'Staff checked out') : title,
      body:missingCheckIn ? names.get(body.staff) + ' has not checked in.' : pendingCheckout ? names.get(body.staff) + ' has not checked out.' : attendance ? names.get(body.staff) + ' · ' + body.time :
        amount + (body.paise ? ' · ' + body.payment : ' · No payment')
    }), {TTL:3600,timeout:4500,vapidDetails:{subject:VAPID_SUBJECT,publicKey:VAPID_PUBLIC_KEY,privateKey:VAPID_PRIVATE_KEY}});
    return reply({sent:true});
  } catch (error) {
    if ([404,410].includes(error.statusCode)) {
      return reply({error:'The iPhone subscription expired. Enable notifications again.'},410);
    }
    return reply({error:'Push delivery failed.'},502);
  }
};
