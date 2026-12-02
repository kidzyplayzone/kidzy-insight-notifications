const api = '/.netlify/functions/bill-push';
const button = document.getElementById('enable');
const status = document.getElementById('status');
const key = document.getElementById('key');
let registration, config;
try {
  const response = await fetch(api);
  config = await response.json();
  if (!response.ok) throw Error(config.error);
  const url = new URL(config.insight);
  if (url.protocol !== 'https:') throw Error('Configure an HTTPS Insight link.');
  const direct = document.getElementById('direct');
  direct.href = url.href;
  direct.hidden = false;
  document.getElementById('insight').src = url.href;
  if (!navigator.standalone && !matchMedia('(display-mode: standalone)').matches) {
    throw Error('Open this site from the iPhone Home Screen to enable notifications.');
  }
  if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
    throw Error('Web push requires iOS 16.4 or later.');
  }
  await navigator.serviceWorker.register('/sw.js');
  registration = await navigator.serviceWorker.ready;
  button.disabled = false;
} catch (error) { status.textContent = error.message; }

button.addEventListener('click', async () => {
  if (!key.value.trim()) { status.textContent = 'Enter the notification setup key.'; return; }
  button.disabled = true;
  try {
    if (await Notification.requestPermission() !== 'granted') throw Error('Allow notifications for Kidzy Insight in iPhone Settings.');
    const value = config.key.replace(/-/g,'+').replace(/_/g,'/');
    const applicationServerKey = Uint8Array.from(atob(value.padEnd(Math.ceil(value.length/4)*4,'=')), c => c.charCodeAt(0));
    const subscription = await registration.pushManager.getSubscription() ||
      await registration.pushManager.subscribe({userVisibleOnly:true,applicationServerKey});
    const response = await fetch(api,{method:'POST',headers:{
      'Content-Type':'application/json','Authorization':'Bearer ' + key.value.trim()
    },body:JSON.stringify({action:'subscribe',subscription})});
    if (!response.ok) throw Error((await response.json()).error);
    key.value = '';
    status.textContent = 'Bill notifications are enabled on this iPhone.';
  } catch (error) { status.textContent = error.message; }
  finally { button.disabled = false; }
});
