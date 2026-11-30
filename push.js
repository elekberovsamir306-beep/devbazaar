// Devbazaar: telefon bildirişləri (Web Push).
// Daxil olmuş istifadəçiyə "Mesaj bildirişlərini aç" düyməsi göstərir; icazə verəndə cihazı bazada qeyd edir.
// Hesabdan çıxanda cihazın abunəliyi ləğv olunur ki, başqasının mesajları bu telefona gəlməsin.
(() => {
  const C = window.DEVBAZAAR;
  if (!C || !C.supabaseUrl || !C.supabaseAnonKey) return;
  if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) return;
  if (window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()) return;

  const REF = new URL(C.supabaseUrl).hostname.split('.')[0];
  const SESSION_KEY = 'sb-' + REF + '-auth-token';
  const SAVED = 'devbazaar.push.saved';   // "<istifadəçi id>|<endpoint>"
  const HIDE = 'devbazaar.push.hide';     // düyməni bağlayanda 7 gün göstərmə
  const get = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const set = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) { /* yaddaş yoxdur */ } };

  function session() {
    try {
      const s = JSON.parse(get(SESSION_KEY) || 'null');
      if (!s || !s.access_token || !s.user) return null;
      if (s.expires_at && s.expires_at * 1000 < Date.now() + 30000) return { uid: s.user.id, token: null };
      return { uid: s.user.id, token: s.access_token };
    } catch (e) { return null; }
  }
  const b64u = (s) => { const p = '='.repeat((4 - (s.length % 4)) % 4); const b = atob((s + p).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(b, (c) => c.charCodeAt(0)); };

  let publicKey = null;
  async function vapidKey() {
    if (publicKey) return publicKey;
    const r = await fetch(C.supabaseUrl + '/functions/v1/push', { headers: { apikey: C.supabaseAnonKey, Authorization: 'Bearer ' + C.supabaseAnonKey } });
    if (!r.ok) throw new Error('Bildiriş serveri cavab vermədi');
    publicKey = (await r.json()).publicKey;
    return publicKey;
  }
  async function rpc(name, body, token) {
    const r = await fetch(C.supabaseUrl + '/rest/v1/rpc/' + name, {
      method: 'POST',
      headers: { apikey: C.supabaseAnonKey, Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (!r.ok) throw new Error('Cihaz qeyd olunmadı');
  }

  let busy = false;
  async function sync(ask) {
    if (busy) return false;
    busy = true;
    try {
      const s = session();
      const reg0 = await navigator.serviceWorker.getRegistration();
      if (!reg0) return false; // service worker hələ qeydiyyatda deyil
      const reg = reg0.active ? reg0 : await navigator.serviceWorker.ready;
      let sub = await reg.pushManager.getSubscription();
      if (!s) { // hesabdan çıxılıb: bu telefon artıq heç kimin mesajını almasın
        if (sub && get(SAVED)) { await sub.unsubscribe().catch(() => {}); set(SAVED, null); }
        return false;
      }
      if (!s.token) return false; // token yenilənir, sonra yenidən yoxlayacağıq
      if (Notification.permission === 'denied') return false;
      if (Notification.permission !== 'granted') {
        if (!ask) return false;
        if ((await Notification.requestPermission()) !== 'granted') return false;
      }
      if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64u(await vapidKey()) });
      const j = sub.toJSON();
      if (get(SAVED) !== s.uid + '|' + j.endpoint) {
        await rpc('save_push_sub', { p_endpoint: j.endpoint, p_p256dh: j.keys.p256dh, p_auth: j.keys.auth }, s.token);
        set(SAVED, s.uid + '|' + j.endpoint);
      }
      return true;
    } finally { busy = false; }
  }

  // "Mesaj bildirişlərini aç" düyməsi
  const css = document.createElement('style');
  css.textContent = '.pushpill{position:absolute;left:50%;bottom:calc(96px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:30;display:flex;align-items:center;gap:6px;max-width:calc(100% - 32px);background:var(--ink);color:var(--bg);border-radius:999px;padding:6px 6px 6px 16px;font:700 14px/1.2 var(--body);box-shadow:0 14px 30px -14px rgba(10,20,80,.55)}'
    + '.pushpill button{border:0;cursor:pointer;font:inherit;border-radius:999px}'
    + '.pushpill .go{background:var(--blue);color:#fff;padding:9px 14px}'
    + '.pushpill .x{background:transparent;color:inherit;opacity:.7;width:34px;height:34px;font-size:18px}'
    + '.pushpill button:focus-visible{outline:2px solid var(--pink);outline-offset:2px}';
  document.head.appendChild(css);

  let pill = null;
  function showPill(on) {
    const phone = document.getElementById('phone');
    if (!phone) return;
    if (on && !pill) {
      pill = document.createElement('div');
      pill.className = 'pushpill';
      pill.setAttribute('role', 'region');
      pill.setAttribute('aria-label', 'Mesaj bildirişləri');
      const t = document.createElement('span'); t.textContent = 'Yeni mesajlar telefonuna gəlsin?';
      const go = document.createElement('button'); go.className = 'go'; go.type = 'button'; go.textContent = 'Bildirişləri aç';
      const x = document.createElement('button'); x.className = 'x'; x.type = 'button'; x.textContent = '×'; x.setAttribute('aria-label', 'Bağla');
      go.onclick = async () => {
        go.disabled = true; go.textContent = 'Gözlə…';
        for (let i = 0; busy && i < 50; i++) await new Promise((r) => setTimeout(r, 100));
        let ok = false;
        try { ok = await sync(true); } catch (e) { ok = false; }
        if (ok) { toast('Bildirişlər açıldı'); showPill(false); return; }
        if (Notification.permission === 'denied') { toast('Bildirişlər brauzerdə bağlanıb. Sayt ayarlarından icazə ver.'); showPill(false); return; }
        toast('Bildirişləri açmaq alınmadı. Bir az sonra yenidən yoxla.');
        go.disabled = false; go.textContent = 'Bildirişləri aç';
      };
      x.onclick = () => { set(HIDE, String(Date.now())); showPill(false); };
      pill.append(t, go, x);
      phone.appendChild(pill);
    } else if (!on && pill) { pill.remove(); pill = null; }
  }
  function toast(msg) { const t = document.getElementById('toast'); if (!t) return; t.textContent = msg; t.classList.add('on'); clearTimeout(t._t); t._t = setTimeout(() => t.classList.remove('on'), 2800); }

  function tick() {
    const s = session();
    const tabs = document.getElementById('tabs');
    const inApp = !!(s && tabs && tabs.children.length);
    const hidden = Number(get(HIDE) || 0) > Date.now() - 7 * 864e5;
    showPill(inApp && Notification.permission === 'default' && !hidden);
    sync(false).catch(() => {});
  }
  window.addEventListener('load', () => { setTimeout(tick, 1500); setInterval(tick, 5000); });
})();
