import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth, onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { getDatabase, ref, set, get, update, onValue, push, remove, runTransaction, onDisconnect } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";
import { TOPICS, QUESTIONS } from "./questions.js";
import { MATCH, ORDER, MARK, makeNetzplan } from "./tasks.js";

const firebaseConfig = {
  apiKey: "AIzaSyAOEdLtwgTzyhlN_2a2MHI9Z9EHFxi6pJM",
  authDomain: "fisi-schule-26.firebaseapp.com",
  databaseURL: "https://fisi-schule-26-default-rtdb.europe-west1.firebasedatabase.app",
  projectId: "fisi-schule-26",
  storageBucket: "fisi-schule-26.firebasestorage.app",
  messagingSenderId: "867937366151",
  appId: "1:867937366151:web:808c13bab69863d6778822"
};
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getDatabase(app);

const $ = id => document.getElementById(id);
const AVATARS = ['🦊','🐼','🐧','🤖','👾','🦉','🐯','🐙','🦄','🐸','🐺','🐨'];
const SYM = ['▲','◆','●','■'];
let me = { uid: null, guest: false, nick: '', avatar: '🦊' };

/* ---------- Bildschirme ---------- */
function show(name){
  document.querySelectorAll('.screen').forEach(s => s.classList.add('hidden'));
  $('s-' + name).classList.remove('hidden');
  window.scrollTo({ top: 0, behavior: 'smooth' });
  if (name === 'home') { setMusicMode('menu'); say(`Hey ${me.nick || 'du'}! Allein üben oder live gegen die Klasse?`); }
  if (name === 'soloSetup') say('Such dir Themen aus. Ich drück dir die Daumen!');
  if (name === 'progress') renderProgress();
  if (name === 'profile') renderProfile();
  if (name === 'liveMenu') $('liveNeedLogin').textContent = me.guest ? 'Für Live-Spiele brauchst du ein Konto. Melde dich dafür ab und registriere dich.' : 'Tritt mit einem Code bei oder starte selbst einen Raum.';
}
document.addEventListener('click', e => { const g = e.target.closest('[data-go]'); if (g && (me.uid || me.guest)) show(g.dataset.go); });

/* ---------- Moderator Byte ---------- */
function say(text, mood){
  $('bubble').textContent = text;
  const b = $('byte'); b.classList.remove('happy','sad');
  const mouth = b.querySelector('.mouth');
  mouth.setAttribute('d', mood === 'sad' ? 'M52 73 Q60 67 68 73' : 'M52 69 Q60 75 68 69');
  if (mood) { void b.getBoundingClientRect(); b.classList.add(mood); }
}
const PRAISE = ['Stark! Genau so!','Richtig, du Netzwerk-Profi!','Treffer! Weiter so!','Läuft bei dir!','Bombe, das sitzt!'];
const COMFORT = ['Knapp daneben, lies dir die Erklärung durch.','Kein Ding, daraus lernst du.','Fast! Beim nächsten Mal sitzt es.'];
const pick = a => a[Math.floor(Math.random() * a.length)];

/* ---------- Musik und Sounds (selbst erzeugt, lizenzfrei) ---------- */
let ac = null, master = null, musicOn = localStorage.getItem('music') === 'on', mode = 'menu', step = 0, nextT = 0, timerId = null;
const CHORDS = [[57,60,64],[53,57,60],[48,52,55],[55,59,62]];
const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
function ensureAudio(){
  if (ac) return;
  ac = new (window.AudioContext || window.webkitAudioContext)();
  master = ac.createGain(); master.gain.value = $('vol').value / 100 * 0.25; master.connect(ac.destination);
}
function note(freq, t, dur, type, vol){
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.05);
}
function scheduler(){
  const spb = 60 / (mode === 'quiz' ? 132 : 96) / 2;
  while (nextT < ac.currentTime + 0.15) {
    const chord = CHORDS[Math.floor(step / 8) % 4];
    note(mtof(chord[step % 3] + 12), nextT, spb * 0.9, 'triangle', 0.18);
    if (step % 4 === 0) note(mtof(chord[0] - 12), nextT, spb * 3.5, 'square', 0.06);
    if (mode === 'quiz' && step % 2 === 1) note(2400, nextT, 0.03, 'square', 0.015);
    nextT += spb; step++;
  }
}
function startMusic(){ ensureAudio(); ac.resume(); nextT = ac.currentTime + 0.05; clearInterval(timerId); timerId = setInterval(scheduler, 50); $('musicBtn').textContent = '🔊'; }
function stopMusic(){ clearInterval(timerId); timerId = null; $('musicBtn').textContent = '🔇'; }
function setMusicMode(m){ mode = m; }
function sfx(ok){ if (!musicOn || !ac) return; const t = ac.currentTime; if (ok) { note(880, t, .12, 'square', .12); note(1320, t + .1, .2, 'square', .12); } else { note(220, t, .25, 'sawtooth', .1); note(180, t + .12, .3, 'sawtooth', .1); } }
$('musicBtn').onclick = () => { musicOn = !musicOn; localStorage.setItem('music', musicOn ? 'on' : 'off'); musicOn ? startMusic() : stopMusic(); };
$('vol').oninput = e => { if (master) master.gain.value = e.target.value / 100 * 0.25; };
document.addEventListener('pointerdown', () => { if (musicOn && !timerId) startMusic(); }, { once: true });

/* ---------- Konfetti ---------- */
function confetti(){
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const c = $('confetti'), x = c.getContext('2d'); c.width = innerWidth; c.height = innerHeight;
  const cols = ['#3B82F6','#F5C044','#34C38F','#F2545B','#EEF3FA'];
  const ps = Array.from({ length: 140 }, () => ({ x: Math.random() * c.width, y: -20 - Math.random() * c.height * .4, vx: (Math.random() - .5) * 3, vy: 2 + Math.random() * 4, r: Math.random() * 6, s: 5 + Math.random() * 6, col: pick(cols) }));
  const t0 = performance.now();
  (function frame(t){
    x.clearRect(0, 0, c.width, c.height);
    ps.forEach(p => { p.x += p.vx; p.y += p.vy; p.r += .1; x.save(); x.translate(p.x, p.y); x.rotate(p.r); x.fillStyle = p.col; x.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); x.restore(); });
    if (t - t0 < 3200) requestAnimationFrame(frame); else x.clearRect(0, 0, c.width, c.height);
  })(t0);
}

/* ---------- Hilfen ---------- */
function rng(seedStr){ let h = 1779033703 ^ seedStr.length; for (let i = 0; i < seedStr.length; i++) { h = Math.imul(h ^ seedStr.charCodeAt(i), 3432918353); h = h << 13 | h >>> 19; } return () => { h = Math.imul(h ^ h >>> 16, 2246822507); h = Math.imul(h ^ h >>> 13, 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; }; }
function shuffled(arr, rand){ const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function prepQ(q, seed){ const r = rng(seed + q.id); const order = shuffled([0,1,2,3], r); return { ...q, o: order.map(i => q.o[i]), c: order.indexOf(q.c) }; }
const chosen = container => [...container.querySelectorAll('.chip.on')].map(b => b.dataset.t);
function pillFor(el, t){ el.textContent = TOPICS[t].name; el.style.background = TOPICS[t].color; }

/* ---------- Anmeldung ---------- */
let authMode = 'login';
document.querySelectorAll('[data-auth]').forEach(b => b.onclick = () => {
  authMode = b.dataset.auth;
  document.querySelectorAll('[data-auth]').forEach(x => x.classList.toggle('on', x === b));
  document.querySelector('.reg').classList.toggle('hidden', authMode !== 'register');
  $('authBtn').textContent = authMode === 'login' ? 'Anmelden' : 'Konto erstellen';
  $('authErr').textContent = '';
});
const AUTH_ERR = { 'auth/invalid-email': 'Die E-Mail-Adresse ist ungültig.', 'auth/missing-password': 'Gib ein Passwort ein.', 'auth/weak-password': 'Das Passwort braucht mindestens 6 Zeichen.', 'auth/email-already-in-use': 'Diese E-Mail ist schon registriert. Melde dich an.', 'auth/invalid-credential': 'E-Mail oder Passwort stimmen nicht.', 'auth/too-many-requests': 'Zu viele Versuche. Warte kurz und probier es erneut.', 'auth/network-request-failed': 'Keine Verbindung. Prüf dein Internet.' };
$('authForm').onsubmit = async e => {
  e.preventDefault();
  const mail = $('aMail').value.trim(), pass = $('aPass').value, nick = $('aNick').value.trim();
  if (authMode === 'register' && nick.length < 2) { $('authErr').textContent = 'Wähl einen Spitznamen mit mindestens 2 Zeichen.'; return; }
  $('authBtn').disabled = true;
  try {
    if (authMode === 'register') { const cr = await createUserWithEmailAndPassword(auth, mail, pass); await set(ref(db, 'profiles/' + cr.user.uid), { nick, avatar: pick(AVATARS) }); }
    else await signInWithEmailAndPassword(auth, mail, pass);
  } catch (err) { $('authErr').textContent = AUTH_ERR[err.code] || 'Das hat nicht geklappt. Prüf deine Eingaben.'; }
  $('authBtn').disabled = false;
};
$('guestBtn').onclick = () => { me = { uid: null, guest: true, nick: 'Gast', avatar: '🙂' }; renderMe(); show('home'); };
onAuthStateChanged(auth, async u => {
  if (u) {
    let p = null; for (let i = 0; i < 5 && !p; i++) { p = (await get(ref(db, 'profiles/' + u.uid))).val(); if (!p) await new Promise(r => setTimeout(r, 400)); }
    me = { uid: u.uid, guest: false, nick: p?.nick || 'Spieler', avatar: p?.avatar || '🦊' };
    renderMe(); show('home');
  } else if (!me.guest) { $('meBtn').classList.add('hidden'); show('auth'); say('Hi, ich bin Byte! Melde dich an, dann merke ich mir deinen Lernstand.'); }
});
function renderMe(){ $('meBtn').classList.remove('hidden'); $('meAvatar').textContent = me.avatar; $('meNick').textContent = me.nick; $('hello').textContent = `Was spielen wir, ${me.nick}?`; }

/* ---------- Profil ---------- */
let chosenAvatar = '🦊';
function renderProfile(){
  $('pNick').value = me.nick; chosenAvatar = me.avatar; $('pNick').disabled = me.guest;
  $('pTaunts').checked = tauntsOn();
  $('avatarGrid').innerHTML = '';
  AVATARS.forEach(a => { const b = document.createElement('button'); b.textContent = a; b.setAttribute('aria-label', 'Avatar ' + a); b.classList.toggle('on', a === chosenAvatar); b.onclick = () => { chosenAvatar = a; [...$('avatarGrid').children].forEach(x => x.classList.toggle('on', x === b)); }; $('avatarGrid').appendChild(b); });
  $('profErr').textContent = me.guest ? 'Als Gast wird dein Profil nicht gespeichert.' : '';
  $('logoutBtn').textContent = me.guest ? 'Gastmodus beenden' : 'Abmelden';
}
$('profSave').onclick = async () => {
  const nick = $('pNick').value.trim();
  if (!me.guest && nick.length < 2) { $('profErr').textContent = 'Der Spitzname braucht mindestens 2 Zeichen.'; return; }
  localStorage.setItem('taunts', $('pTaunts').checked ? 'on' : 'off');
  me.avatar = chosenAvatar; if (!me.guest) { me.nick = nick; await set(ref(db, 'profiles/' + me.uid), { nick, avatar: chosenAvatar }); }
  renderMe(); say('Schick! Profil gespeichert.', 'happy'); show('home');
};
$('logoutBtn').onclick = async () => { if (me.guest) { me = { uid: null, guest: false }; $('meBtn').classList.add('hidden'); show('auth'); } else await signOut(auth); };

/* ---------- Lernstand speichern ---------- */
async function recordAnswer(topic, ok){
  if (me.guest) { const s = JSON.parse(localStorage.getItem('guestStats') || '{}'); s[topic] = s[topic] || { r: 0, t: 0 }; s[topic].t++; if (ok) s[topic].r++; localStorage.setItem('guestStats', JSON.stringify(s)); return; }
  if (!me.uid) return;
  await runTransaction(ref(db, `users/${me.uid}/stats/${topic}`), cur => ({ r: (cur?.r || 0) + (ok ? 1 : 0), t: (cur?.t || 0) + 1 }));
}
async function recordGame(g){
  if (me.guest) { const a = JSON.parse(localStorage.getItem('guestGames') || '[]'); a.unshift(g); localStorage.setItem('guestGames', JSON.stringify(a.slice(0, 10))); return; }
  if (me.uid) await push(ref(db, `users/${me.uid}/games`), g);
}
async function renderProgress(){
  let stats = {}, games = [];
  if (me.guest) { stats = JSON.parse(localStorage.getItem('guestStats') || '{}'); games = JSON.parse(localStorage.getItem('guestGames') || '[]'); }
  else { const v = (await get(ref(db, 'users/' + me.uid))).val() || {}; stats = v.stats || {}; games = Object.values(v.games || {}).sort((a, b) => b.date - a.date).slice(0, 10); }
  const total = Object.values(stats).reduce((a, s) => a + s.t, 0);
  $('progLead').textContent = total ? `Du hast schon ${total} Fragen beantwortet.` : 'Noch keine Fragen beantwortet. Starte eine Runde!';
  $('progBars').innerHTML = '';
  let weakest = null;
  Object.entries(TOPICS).forEach(([k, t]) => {
    const s = stats[k] || { r: 0, t: 0 }, pct = s.t ? Math.round(s.r / s.t * 100) : 0;
    if (s.t && (!weakest || pct < weakest.p)) weakest = { n: t.name, p: pct };
    const d = document.createElement('div'); d.className = 'pb';
    d.innerHTML = `<div class="lab"><span></span><span>${pct} % · ${s.r} von ${s.t}</span></div><div class="track"><div class="fill" style="width:0;background:${t.color}"></div></div>`;
    d.querySelector('.lab span').textContent = t.name; $('progBars').appendChild(d);
    requestAnimationFrame(() => setTimeout(() => d.querySelector('.fill').style.width = pct + '%', 50));
  });
  say(weakest ? `Am meisten Luft nach oben hast du bei ${weakest.n}. Da üben wir!` : 'Spiel eine Runde, dann zeige ich dir hier deine Stärken.');
  $('progGames').innerHTML = games.length ? '' : '<p class="lead">Noch keine Runden gespielt.</p>';
  games.forEach(g => { const d = document.createElement('div'); const l = document.createElement('span'); l.textContent = `${new Date(g.date).toLocaleDateString('de-DE')} · ${g.mode}`; const r = document.createElement('span'); r.textContent = `${g.right} von ${g.total} richtig`; d.append(l, r); $('progGames').appendChild(d); });
}

/* ---------- Sprüche und trauriger Smiley ---------- */
const TAUNTS = ['Weniger Call of Duty zocken, mehr lernen!','Mehr Crazy Wulf trinken!','Mehr lernen, weniger schlafen!','Hast du das im Halbschlaf geklickt?','Byte ist enttäuscht … aber glaubt an dich!','Ping verloren? Nochmal!','Das war wohl ein Bluescreen im Kopf.','Strg + Z wäre jetzt praktisch, oder?'];
function tauntsOn(){ return localStorage.getItem('taunts') !== 'off'; }
let sadT = null;
function sad(text){
  const el = $('sad'); $('sadText').textContent = text || pick(TAUNTS);
  el.classList.remove('hidden'); void el.offsetWidth; el.style.animation = 'none'; void el.offsetWidth; el.style.animation = '';
  clearTimeout(sadT); sadT = setTimeout(() => el.classList.add('hidden'), 2600);
}
$('sad').onclick = () => $('sad').classList.add('hidden');

/* ---------- Aufgabentypen ---------- */
const TYPES = { mc: 'Quiz', match: 'Verbinden', order: 'Reihenfolge und Modellieren', mark: 'Markieren', netz: 'Netzplan berechnen' };
const LIMIT = { mc: 20, match: 60, order: 50, mark: 40, netz: 0 };
function topicChips(container){
  container.innerHTML = '';
  Object.entries(TOPICS).forEach(([k, t]) => { const b = document.createElement('button'); b.className = 'chip on'; b.dataset.t = k; b.style.setProperty('--c', t.color); b.textContent = t.name; b.onclick = () => b.classList.toggle('on'); container.appendChild(b); });
}
function typeChips(container, withNetz){
  container.innerHTML = '';
  Object.entries(TYPES).forEach(([k, n]) => { if (k === 'netz' && !withNetz) return; const b = document.createElement('button'); b.className = 'chip on'; b.dataset.t = k; b.style.setProperty('--c', '#EEF3FA'); b.textContent = n; b.onclick = () => b.classList.toggle('on'); container.appendChild(b); });
}
topicChips($('soloTopics')); topicChips($('hostTopics')); typeChips($('soloTypes'), true); typeChips($('hostTypes'), false);

function buildPool(topics, types, n, rand){
  const pools = {
    mc: shuffled(QUESTIONS.filter(q => topics.includes(q.t)).map(q => ({ kind: 'mc', id: q.id })), rand),
    match: shuffled(MATCH.filter(q => topics.includes(q.t)).map(q => ({ kind: 'match', id: q.id })), rand),
    order: shuffled(ORDER.filter(q => topics.includes(q.t)).map(q => ({ kind: 'order', id: q.id })), rand),
    mark: shuffled(MARK.filter(q => topics.includes(q.t)).map(q => ({ kind: 'mark', id: q.id })), rand),
    netz: Array.from({ length: 4 }, (_, i) => ({ kind: 'netz', id: 'np' + i }))
  };
  const W = { mc: 4, match: 1.4, order: 1.4, mark: 1.4, netz: 0.6 }, out = [];
  while (out.length < n) {
    const avail = types.filter(t => pools[t] && pools[t].length);
    if (!avail.length) break;
    const sum = avail.reduce((a, t) => a + W[t], 0); let r = rand() * sum, pickT = avail[0];
    for (const t of avail) { r -= W[t]; if (r <= 0) { pickT = t; break; } }
    out.push(pools[pickT].shift());
  }
  return out;
}
function makeTask(ref, seed){
  const r = rng(seed + ref.id);
  if (ref.kind === 'mc') return { kind: 'mc', ...prepQ(QUESTIONS.find(q => q.id === ref.id), seed) };
  if (ref.kind === 'match') { const m = MATCH.find(x => x.id === ref.id); const left = shuffled(m.p.map((p, i) => i), r); const right = shuffled(m.p.map((p, i) => i), r);
    return { kind: 'match', t: m.t, q: m.q, left: left.map(i => m.p[i][0]), right: right.map(i => m.p[i][1]), sol: left.map(i => right.indexOf(i)) }; }
  if (ref.kind === 'order') { const o = ORDER.find(x => x.id === ref.id); let sh = shuffled(o.i.map((x, i) => i), r); if (sh.every((x, i) => x === i)) sh = sh.reverse();
    return { kind: 'order', t: o.t, q: o.q, epk: !!o.epk, items: o.i, start: sh }; }
  if (ref.kind === 'mark') { const m = MARK.find(x => x.id === ref.id); const ord = shuffled(m.i.map((x, i) => i), r);
    return { kind: 'mark', t: m.t, q: m.q, items: ord.map(i => m.i[i]), sol: ord.map((i, k) => m.c.includes(i) ? k : -1).filter(k => k >= 0) }; }
  if (ref.kind === 'netz') return { kind: 'netz', ...makeNetzplan(r) };
}
const strip = s => s.replace(/^[EF]:/, '');
function grade(task, a){
  if (a == null) return 0;
  if (task.kind === 'mc') return a === task.c ? 1 : 0;
  if (task.kind === 'match') return task.sol.filter((s, i) => a[i] === s).length / task.sol.length;
  if (task.kind === 'order') return a.filter((x, i) => x === i).length / a.length;
  if (task.kind === 'mark') { const tp = a.filter(i => task.sol.includes(i)).length, fp = a.length - tp; return Math.max(0, tp - fp) / task.sol.length; }
  if (task.kind === 'netz') { let ok = 0, all = 0; task.nodes.forEach((n, i) => { const v = a.vals[i]; ['faz','fez','saz','sez','gp'].forEach(f => { all++; if (v && +v[f] === n[f] && v[f] !== '') ok++; }); all++; if (!!a.crit[i] === (n.gp === 0)) ok++; }); return ok / all; }
  return 0;
}

/* Rendert eine Aufgabe. getAnswer() liefert die aktuelle Antwort, reveal(a) zeigt die Lösung. */
function renderTask(box, task, opts){
  box.innerHTML = ''; const st = { sel: null };
  if (task.kind === 'mc') {
    const g = document.createElement('div'); g.className = 'mc';
    task.o.forEach((txt, i) => { const b = document.createElement('button'); b.className = 'ans'; const s = document.createElement('span'); s.className = 'sym'; s.textContent = SYM[i]; const t = document.createElement('span'); t.textContent = txt; b.append(s, t); b.onclick = () => opts.onPick && opts.onPick(i, b); g.appendChild(b); });
    box.appendChild(g);
    return { needsSubmit: false, getAnswer: () => null, reveal(a){ [...g.children].forEach((b, k) => { b.disabled = true; if (k === task.c) b.classList.add('right'); else b.classList.add('dim'); if (k === a && a !== task.c) b.classList.add('picked'); }); }, lock(){ [...g.children].forEach(b => b.disabled = true); } };
  }
  if (task.kind === 'match') {
    const cols = ['#F2545B','#3B82F6','#F5C044','#34C38F','#A78BFA','#FB923C','#2DD4BF'];
    const ans = task.left.map(() => -1); const g = document.createElement('div'); g.className = 'match';
    const L = document.createElement('div'), R = document.createElement('div'); L.className = R.className = 'col';
    const mk = (txt, side, i) => { const b = document.createElement('button'); b.className = 'mi'; const bd = document.createElement('span'); bd.className = 'badge'; const t = document.createElement('span'); t.textContent = txt; b.append(bd, t); b.onclick = () => click(side, i); return b; };
    task.left.forEach((x, i) => L.appendChild(mk(x, 'L', i))); task.right.forEach((x, i) => R.appendChild(mk(x, 'R', i)));
    g.append(L, R); box.appendChild(g);
    let locked = false;
    function paint(){
      [...L.children].forEach((b, i) => { const bd = b.querySelector('.badge'); b.classList.toggle('sel', st.sel === i); if (ans[i] >= 0) { bd.textContent = i + 1; bd.style.background = cols[i % cols.length]; bd.style.borderStyle = 'solid'; bd.style.borderColor = cols[i % cols.length]; } else { bd.textContent = ''; bd.style.background = 'transparent'; bd.style.borderStyle = 'dashed'; bd.style.borderColor = ''; } });
      [...R.children].forEach((b, j) => { const bd = b.querySelector('.badge'); const i = ans.indexOf(j); if (i >= 0) { bd.textContent = i + 1; bd.style.background = cols[i % cols.length]; bd.style.borderStyle = 'solid'; bd.style.borderColor = cols[i % cols.length]; } else { bd.textContent = ''; bd.style.background = 'transparent'; bd.style.borderStyle = 'dashed'; bd.style.borderColor = ''; } });
    }
    function click(side, i){ if (locked) return; if (side === 'L') { st.sel = st.sel === i ? null : i; if (ans[i] >= 0 && st.sel === i) { ans[i] = -1; } }
      else if (st.sel != null) { const prev = ans.indexOf(i); if (prev >= 0) ans[prev] = -1; ans[st.sel] = i; st.sel = null; }
      else { const prev = ans.indexOf(i); if (prev >= 0) ans[prev] = -1; }
      paint(); }
    paint();
    return { needsSubmit: true, getAnswer: () => ans.slice(), complete: () => ans.every(x => x >= 0), lock(){ locked = true; },
      reveal(a){ locked = true; [...L.children].forEach((b, i) => { const ok = a && a[i] === task.sol[i]; b.classList.add(ok ? 'ok' : 'bad'); if (!ok) { const s = document.createElement('span'); s.className = 'sol'; s.textContent = '→ ' + task.right[task.sol[i]]; b.querySelector('span:last-child').appendChild(s); } }); } };
  }
  if (task.kind === 'order') {
    let cur = task.start.slice(); const g = document.createElement('div'); g.className = 'order'; box.appendChild(g); let locked = false;
    function paint(){ g.innerHTML = ''; cur.forEach((idx, pos) => { const raw = task.items[idx]; const d = document.createElement('div'); d.className = 'oi' + (task.epk ? ' ' + raw[0] : ''); const t = document.createElement('span'); t.className = 'txt'; t.textContent = (task.epk ? (raw[0] === 'E' ? 'Ereignis: ' : 'Funktion: ') : (pos + 1) + '. ') + strip(raw);
      const up = document.createElement('button'); up.textContent = '▲'; up.setAttribute('aria-label', 'Nach oben'); up.onclick = () => { if (locked || pos === 0) return; [cur[pos - 1], cur[pos]] = [cur[pos], cur[pos - 1]]; paint(); };
      const dn = document.createElement('button'); dn.textContent = '▼'; dn.setAttribute('aria-label', 'Nach unten'); dn.onclick = () => { if (locked || pos === cur.length - 1) return; [cur[pos + 1], cur[pos]] = [cur[pos], cur[pos + 1]]; paint(); };
      d.append(t, up, dn); g.appendChild(d); }); }
    paint();
    return { needsSubmit: true, getAnswer: () => cur.slice(), complete: () => true, lock(){ locked = true; },
      reveal(a){ locked = true; if (a) cur = a.slice(); paint(); [...g.children].forEach((d, pos) => { d.querySelectorAll('button').forEach(b => b.remove()); const ok = cur[pos] === pos; d.classList.add(ok ? 'ok' : 'bad'); if (!ok) { const s = document.createElement('span'); s.className = 'sol'; s.textContent = 'richtig: ' + strip(task.items[pos]); d.appendChild(s); } }); } };
  }
  if (task.kind === 'mark') {
    const on = new Set(); const g = document.createElement('div'); g.className = 'mark'; let locked = false;
    task.items.forEach((x, i) => { const b = document.createElement('button'); b.className = 'mk'; b.textContent = x; b.onclick = () => { if (locked) return; on.has(i) ? on.delete(i) : on.add(i); b.classList.toggle('on', on.has(i)); }; g.appendChild(b); });
    box.appendChild(g);
    return { needsSubmit: true, getAnswer: () => [...on], complete: () => on.size > 0, lock(){ locked = true; },
      reveal(a){ locked = true; const s = new Set(a || []); [...g.children].forEach((b, i) => { b.classList.toggle('on', s.has(i)); const c = task.sol.includes(i); if (s.has(i) && c) b.classList.add('ok'); else if (s.has(i) && !c) b.classList.add('bad'); else if (!s.has(i) && c) b.classList.add('miss'); }); } };
  }
  if (task.kind === 'netz') {
    const tb = document.createElement('table'); tb.className = 'np-table';
    tb.innerHTML = '<tr><th>Vorgang</th><th>Beschreibung</th><th>Dauer</th><th>Vorgänger</th></tr>';
    task.nodes.forEach(n => { const tr = document.createElement('tr'); [n.k, n.name, n.d, n.pre.join(', ') || '–'].forEach(v => { const td = document.createElement('td'); td.textContent = v; tr.appendChild(td); }); tb.appendChild(tr); });
    const wrap = document.createElement('div'); wrap.className = 'np-wrap'; const grid = document.createElement('div'); grid.className = 'np-grid'; wrap.appendChild(grid);
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('class', 'np-svg'); grid.appendChild(svg);
    const maxL = Math.max(...task.nodes.map(n => n.lvl)); const els = {}; const crit = {};
    for (let l = 0; l <= maxL; l++) { const col = document.createElement('div'); col.className = 'np-col'; grid.appendChild(col);
      task.nodes.forEach((n, i) => { if (n.lvl !== l) return; const d = document.createElement('div'); d.className = 'node';
        const inp = f => { const x = document.createElement('input'); x.inputMode = 'numeric'; x.dataset.f = f; x.setAttribute('aria-label', f.toUpperCase() + ' ' + n.k); return x; };
        const lab = t => { const s = document.createElement('div'); s.className = 'lbl'; s.textContent = t; return s; };
        const top = document.createElement('div'); top.className = 'row2'; top.append(inp('faz'), inp('fez'));
        const tl = document.createElement('div'); tl.className = 'row2'; tl.append(lab('FAZ'), lab('FEZ'));
        const mid = document.createElement('div'); mid.className = 'mid'; mid.textContent = `${n.k} · ${n.name} · Dauer ${n.d}`;
        const bot = document.createElement('div'); bot.className = 'row3'; bot.append(inp('saz'), inp('gp'), inp('sez'));
        const bl = document.createElement('div'); bl.className = 'row3'; bl.append(lab('SAZ'), lab('GP'), lab('SEZ'));
        const cb = document.createElement('button'); cb.className = 'critBtn'; cb.textContent = 'Kritischer Pfad?'; cb.onclick = () => { crit[i] = !crit[i]; d.classList.toggle('crit', !!crit[i]); };
        d.append(tl, top, mid, bot, bl, cb); col.appendChild(d); els[n.k] = d; d.dataset.i = i; }); }
    box.append(tb, wrap);
    function arrows(){ const g = grid.getBoundingClientRect(); svg.setAttribute('width', grid.scrollWidth); svg.setAttribute('height', grid.scrollHeight); svg.innerHTML = '<defs><marker id="ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M1 1L9 5L1 9" fill="none" stroke="#A9B8CE" stroke-width="1.6"/></marker></defs>';
      task.nodes.forEach(n => n.suc.forEach(s => { const a = els[n.k].getBoundingClientRect(), b = els[s].getBoundingClientRect(); const x1 = a.right - g.left, y1 = a.top + a.height / 2 - g.top, x2 = b.left - g.left - 2, y2 = b.top + b.height / 2 - g.top; const mx = (x1 + x2) / 2;
        const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', `M${x1} ${y1} C${mx} ${y1} ${mx} ${y2} ${x2} ${y2}`); p.setAttribute('fill', 'none'); p.setAttribute('stroke', '#A9B8CE'); p.setAttribute('stroke-width', '1.6'); p.setAttribute('marker-end', 'url(#ah)'); svg.appendChild(p); })); }
    requestAnimationFrame(arrows); window.addEventListener('resize', arrows);
    const hint = document.createElement('p'); hint.className = 'fine'; hint.textContent = 'Vorwärts: FAZ = größter FEZ der Vorgänger, FEZ = FAZ + Dauer. Rückwärts: SEZ = kleinster SAZ der Nachfolger, SAZ = SEZ − Dauer. GP = SAZ − FAZ.'; box.appendChild(hint);
    let locked = false;
    const getAnswer = () => ({ vals: task.nodes.map((n, i) => { const o = {}; els[n.k].querySelectorAll('input').forEach(x => o[x.dataset.f] = x.value.trim()); return o; }), crit: task.nodes.map((n, i) => !!crit[i]) });
    return { needsSubmit: true, getAnswer, complete: () => true, lock(){ locked = true; },
      reveal(a){ task.nodes.forEach((n, i) => { els[n.k].querySelectorAll('input').forEach(x => { const ok = +x.value === n[x.dataset.f] && x.value !== ''; x.classList.add(ok ? 'good' : 'bad'); if (!ok) { x.value = n[x.dataset.f]; } x.disabled = true; }); els[n.k].classList.toggle('crit', n.gp === 0); const cb = els[n.k].querySelector('.critBtn'); cb.textContent = n.gp === 0 ? 'kritisch' : 'nicht kritisch'; cb.disabled = true; }); } };
  }
}
function solutionText(task){
  if (task.kind === 'mc') return task.e || ('Richtig ist: ' + task.o[task.c]);
  if (task.kind === 'match') return 'Grün = richtig verbunden. Bei Rot steht die richtige Lösung darunter.';
  if (task.kind === 'order') return 'Grün = richtige Position. Bei Rot siehst du, was dort hingehört.';
  if (task.kind === 'mark') return 'Grün umrandet = richtig markiert, rot = falsch markiert, grün gestrichelt = hättest du markieren müssen.';
  if (task.kind === 'netz') { const kp = task.nodes.filter(n => n.gp === 0).map(n => n.k).join(' → '); return `Projektende nach ${task.end} Tagen. Kritischer Pfad: ${kp}. Falsche Felder sind rot und wurden mit der Lösung gefüllt.`; }
}

/* ---------- Allein üben ---------- */
let solo = null, tick = null;
$('soloStart').onclick = () => {
  const ts = chosen($('soloTopics')), ty = chosen($('soloTypes'));
  if (!ts.length) { $('soloErr').textContent = 'Wähl mindestens ein Thema aus.'; return; }
  if (!ty.length) { $('soloErr').textContent = 'Wähl mindestens einen Aufgabentyp aus.'; return; }
  const seed = String(Math.random()); const refs = buildPool(ts, ty, +$('soloCount').value, Math.random);
  if (!refs.length) { $('soloErr').textContent = 'Für diese Auswahl gibt es noch keine Aufgaben. Wähl mehr Themen oder Typen.'; return; }
  $('soloErr').textContent = '';
  solo = { qs: refs.map(r => makeTask(r, seed)), i: 0, right: 0, pts: 0, log: [], timed: $('soloTimer').checked };
  setMusicMode('quiz'); show('quiz'); soloQuestion();
};
function runTimer(bar, secs, onEnd){
  clearInterval(tick); const t0 = performance.now(); bar.style.width = '100%'; bar.style.background = 'var(--green)';
  tick = setInterval(() => { const left = 1 - (performance.now() - t0) / (secs * 1000); bar.style.width = Math.max(0, left * 100) + '%'; if (left < .3) bar.style.background = 'var(--red)'; else if (left < .6) bar.style.background = 'var(--yellow)'; if (left <= 0) { clearInterval(tick); onEnd(); } }, 100);
  return () => (performance.now() - t0);
}
function feedback(f){ if (f >= 1) { say(pick(PRAISE), 'happy'); sfx(true); } else if (f >= .5) { say('Teilweise richtig. Schau dir die roten Stellen an!'); } else { say(pick(COMFORT), 'sad'); sfx(false); if (tauntsOn()) sad(); } }
function soloQuestion(){
  const task = solo.qs[solo.i], lim = LIMIT[task.kind];
  $('sad').classList.add('hidden');
  $('qNum').textContent = `Aufgabe ${solo.i + 1} von ${solo.qs.length} · ${TYPES[task.kind]}`; pillFor($('qTopic'), task.t); $('qScore').textContent = `${solo.pts} Punkte`;
  $('qText').textContent = task.q; $('explain').classList.add('hidden'); $('nextBtn').classList.add('hidden'); $('taskErr').textContent = '';
  say(pick(['Na, was meinst du?','Lies genau, es gibt Fallen!','Du schaffst das.','Denk an unsere Eselsbrücken!']));
  let elapsed = () => 0, done = false;
  const finish = a => {
    if (done) return; done = true; clearInterval(tick);
    const f = grade(task, a), ms = elapsed();
    const pts = Math.round(f * (solo.timed && lim ? 500 + 500 * Math.max(0, 1 - ms / (lim * 1000)) : 500));
    solo.pts += pts; if (f >= 1) solo.right++;
    solo.log.push({ q: task.q, ok: f >= 1, f });
    view.reveal(a); $('submitBtn').classList.add('hidden');
    $('explain').className = 'explain' + (f >= 1 ? '' : ' bad');
    $('explain').textContent = (f >= 1 ? `Richtig, +${pts} Punkte. ` : f > 0 ? `${Math.round(f * 100)} % richtig, +${pts} Punkte. ` : a == null ? 'Zeit abgelaufen. ' : 'Leider falsch. ') + solutionText(task);
    feedback(f); $('qScore').textContent = `${solo.pts} Punkte`;
    recordAnswer(task.t, f >= 1);
    $('nextBtn').textContent = solo.i + 1 < solo.qs.length ? 'Nächste Aufgabe' : 'Ergebnis ansehen';
    $('nextBtn').classList.remove('hidden'); $('nextBtn').focus();
  };
  const view = renderTask($('answers'), task, { onPick: i => finish(i) });
  $('submitBtn').classList.toggle('hidden', !view.needsSubmit);
  $('submitBtn').onclick = () => { if (view.complete && !view.complete()) { $('taskErr').textContent = task.kind === 'match' ? 'Verbinde zuerst alle Begriffe.' : 'Markiere mindestens einen Eintrag.'; return; } $('taskErr').textContent = ''; finish(view.getAnswer()); };
  $('timerBar').parentElement.classList.toggle('hidden', !(solo.timed && lim));
  if (solo.timed && lim) elapsed = runTimer($('timerBar'), lim, () => finish(view.needsSubmit ? view.getAnswer() : null));
}
$('nextBtn').onclick = () => { solo.i++; if (solo.i < solo.qs.length) soloQuestion(); else soloEnd(); };
function soloEnd(){
  setMusicMode('menu'); show('result');
  const pct = Math.round(solo.log.reduce((a, l) => a + l.f, 0) / solo.qs.length * 100);
  $('resTitle').textContent = pct >= 80 ? 'Hervorragend!' : pct >= 50 ? 'Gut gemacht!' : 'Dranbleiben lohnt sich!';
  $('resRight').textContent = `${pct} %`; $('resPts').textContent = `${solo.right} von ${solo.qs.length} komplett richtig · ${solo.pts} Punkte`;
  $('resList').innerHTML = ''; solo.log.forEach(l => { const d = document.createElement('div'); const a = document.createElement('span'); a.textContent = l.f >= 1 ? '✅' : l.f > 0 ? '🟡' : '❌'; const b = document.createElement('span'); b.textContent = l.q; d.append(a, b); $('resList').appendChild(d); });
  if (pct >= 80) confetti(); else if (pct < 40 && tauntsOn()) sad();
  say(pct >= 80 ? 'Wow! Damit bist du prüfungsreif in diesen Themen.' : pct >= 50 ? 'Solide! Schau dir die falschen Aufgaben nochmal an.' : 'Nicht aufgeben. Jede Runde macht dich sicherer.', pct >= 50 ? 'happy' : 'sad');
  recordGame({ date: Date.now(), mode: 'Allein', right: solo.right, total: solo.qs.length, pts: solo.pts });
}

/* ---------- Live-Spiel ---------- */
let room = null, unsub = [];
function clearSubs(){ unsub.forEach(f => f()); unsub = []; clearInterval(tick); }
function leaveRoom(msg){ clearSubs(); room = null; show('liveMenu'); if (msg) say(msg); }

$('hostBtn').onclick = async () => {
  if (me.guest) { $('hostErr').textContent = 'Für Live-Spiele brauchst du ein Konto.'; return; }
  const ts = chosen($('hostTopics')), ty = chosen($('hostTypes'));
  if (!ts.length) { $('hostErr').textContent = 'Wähl mindestens ein Thema aus.'; return; }
  if (!ty.length) { $('hostErr').textContent = 'Wähl mindestens einen Aufgabentyp aus.'; return; }
  $('hostErr').textContent = '';
  let code = null;
  for (let i = 0; i < 6 && !code; i++) { const c = String(1000 + Math.floor(Math.random() * 9000)); if (!(await get(ref(db, `rooms/${c}/meta`))).exists()) code = c; }
  if (!code) { $('hostErr').textContent = 'Kein freier Raum gefunden. Versuch es nochmal.'; return; }
  const tasks = buildPool(ts, ty, +$('hostCount').value, Math.random);
  if (!tasks.length) { $('hostErr').textContent = 'Für diese Auswahl gibt es keine Aufgaben.'; return; }
  await set(ref(db, 'rooms/' + code), { meta: { host: me.uid, status: 'lobby', tasks, qIndex: -1, sec: +$('hostSec').value, taunts: $('hostTaunts').checked, created: Date.now() } });
  onDisconnect(ref(db, 'rooms/' + code)).remove();
  room = { code, host: true, meta: null, players: {} };
  enterLobby();
};
$('joinBtn').onclick = async () => {
  const code = $('joinCode').value.trim();
  if (me.guest) { $('joinErr').textContent = 'Für Live-Spiele brauchst du ein Konto.'; return; }
  if (!/^\d{4}$/.test(code)) { $('joinErr').textContent = 'Der Raumcode hat 4 Ziffern.'; return; }
  const m = (await get(ref(db, `rooms/${code}/meta`))).val();
  if (!m) { $('joinErr').textContent = 'Diesen Raum gibt es nicht. Prüf den Code.'; return; }
  if (m.status === 'end') { $('joinErr').textContent = 'Dieses Spiel ist schon vorbei.'; return; }
  $('joinErr').textContent = '';
  await set(ref(db, `rooms/${code}/players/${me.uid}`), { nick: me.nick, avatar: me.avatar });
  onDisconnect(ref(db, `rooms/${code}/players/${me.uid}`)).remove();
  room = { code, host: false, meta: null, players: {}, right: 0, myAns: {} };
  enterLobby();
};
$('joinCode').addEventListener('keydown', e => { if (e.key === 'Enter') $('joinBtn').click(); });
$('leaveLobby').onclick = async () => { if (room) { if (room.host) await remove(ref(db, 'rooms/' + room.code)); else await remove(ref(db, `rooms/${room.code}/players/${me.uid}`)); } leaveRoom('Raum verlassen.'); };

function enterLobby(){
  show('lobby'); $('lobbyCode').textContent = room.code;
  $('lobbyHint').textContent = room.host ? 'Deine Mitspieler öffnen die Seite und geben diesen Code ein.' : 'Warte, bis der Host das Spiel startet.';
  $('startLive').classList.toggle('hidden', !room.host);
  say(room.host ? `Raum ${room.code} ist offen. Sag deiner Klasse den Code!` : 'Du bist drin! Gleich geht’s los.', 'happy');
  unsub.push(onValue(ref(db, `rooms/${room.code}/players`), s => {
    room.players = s.val() || {};
    const list = Object.values(room.players);
    $('lobbyPlayers').innerHTML = '';
    if (!list.length) $('lobbyPlayers').innerHTML = '<p class="lead">Noch niemand da.</p>';
    list.forEach(p => { const sp = document.createElement('span'); sp.textContent = `${p.avatar} ${p.nick}`; $('lobbyPlayers').appendChild(sp); });
    if (room.host && room.meta && room.meta.status === 'question') maybeAutoReveal();
  }));
  unsub.push(onValue(ref(db, `rooms/${room.code}/meta`), s => {
    const m = s.val();
    if (!m) { if (room) leaveRoom(room.host ? null : 'Der Host hat den Raum geschlossen.'); return; }
    const prev = room.meta; room.meta = m;
    if (m.status === 'question' && (!prev || prev.qIndex !== m.qIndex || prev.status !== 'question')) liveQuestion();
    else if (m.status === 'reveal' && prev?.status !== 'reveal') liveReveal();
    else if (m.status === 'board' && prev?.status !== 'board') liveBoard();
    else if (m.status === 'end' && prev?.status !== 'end') liveFinal();
  }));
}
$('startLive').onclick = async () => {
  if (!Object.keys(room.players).length) { $('lobbyHint').textContent = 'Warte, bis mindestens ein Mitspieler beigetreten ist.'; return; }
  await update(ref(db, `rooms/${room.code}/meta`), { status: 'question', qIndex: 0, scores: {}, last: {} });
};
const liveTask = () => makeTask(room.meta.tasks[room.meta.qIndex], room.code);
let answeredRef = null, answerCount = 0, liveView = null;
function liveQuestion(){
  setMusicMode('quiz'); show('live');
  $('sad').classList.add('hidden');
  const m = room.meta, task = liveTask(), secs = Math.max(m.sec, LIMIT[task.kind] || m.sec);
  $('lNum').textContent = `Aufgabe ${m.qIndex + 1} von ${m.tasks.length} · ${TYPES[task.kind]}`; pillFor($('lTopic'), task.t);
  $('lText').textContent = task.q; $('lInfo').classList.add('hidden'); $('lBoard').classList.add('hidden'); $('lNext').classList.add('hidden'); $('lErr').textContent = '';
  $('lAnswers').classList.remove('hidden');
  let sent = false; const t0 = performance.now();
  const send = async a => {
    if (room.host || sent) return; sent = true; room.myAns[m.qIndex] = a; liveView.lock(); $('lSubmit').classList.add('hidden');
    say('Antwort ist drin. Mal sehen …');
    try { await set(ref(db, `rooms/${room.code}/answers/${m.qIndex}/${me.uid}`), { a: a == null ? -1 : a, ms: Math.round(performance.now() - t0) }); } catch (e) { say('Deine Antwort kam zu spät.', 'sad'); }
  };
  liveView = renderTask($('lAnswers'), task, { onPick: (i, btn) => { if (room.host || sent) return; btn.classList.add('picked'); [...btn.parentElement.children].forEach(b => { if (b !== btn) b.classList.add('dim'); }); send(i); } });
  if (room.host) liveView.lock();
  $('lSubmit').classList.toggle('hidden', room.host || !liveView.needsSubmit);
  $('lSubmit').onclick = () => { if (liveView.complete && !liveView.complete()) { $('lErr').textContent = task.kind === 'match' ? 'Verbinde zuerst alle Begriffe.' : 'Markiere mindestens einen Eintrag.'; return; } $('lErr').textContent = ''; send(liveView.getAnswer()); };
  say(room.host ? 'Die Aufgabe läuft. Alle antworten auf ihrem Handy!' : pick(['Schnell sein lohnt sich!','Konzentration!','Du schaffst das!']));
  runTimer($('lTimerBar'), secs, () => { if (!room) return; if (!room.host && !sent && liveView.needsSubmit) send(liveView.getAnswer()); if (room.host && room.meta.status === 'question') setTimeout(hostReveal, 800); });
  if (answeredRef) answeredRef(); answerCount = 0;
  answeredRef = onValue(ref(db, `rooms/${room.code}/answers/${m.qIndex}`), s => {
    answerCount = s.exists() ? Object.keys(s.val()).length : 0;
    $('lCount').textContent = `${answerCount} von ${Object.keys(room.players).length} abgegeben`;
    if (room.host) maybeAutoReveal();
  });
  unsub.push(() => answeredRef && answeredRef());
}
function maybeAutoReveal(){ const n = Object.keys(room.players).length; if (n && answerCount >= n && room.meta.status === 'question') hostReveal(); }
let revealing = false;
async function hostReveal(){
  if (revealing) return; revealing = true; clearInterval(tick);
  const m = room.meta, task = liveTask(), secs = Math.max(m.sec, LIMIT[task.kind] || m.sec);
  const ans = (await get(ref(db, `rooms/${room.code}/answers/${m.qIndex}`))).val() || {};
  const scores = { ...(m.scores || {}) }, last = {};
  Object.keys(room.players).forEach(uid => {
    const a = ans[uid]; const f = a ? grade(task, a.a === -1 ? null : a.a) : 0;
    const pts = Math.round(f * (500 + 500 * Math.max(0, 1 - (a ? a.ms : 0) / (secs * 1000))));
    scores[uid] = (scores[uid] || 0) + pts; last[uid] = { pts, f, answered: !!a };
  });
  await update(ref(db, `rooms/${room.code}/meta`), { status: 'reveal', scores, last });
  revealing = false;
}
function liveReveal(){
  clearInterval(tick); const m = room.meta, task = liveTask();
  liveView.reveal(room.host ? null : room.myAns[m.qIndex]); $('lSubmit').classList.add('hidden');
  const mine = m.last?.[me.uid];
  $('lInfo').className = 'explain' + (mine && mine.f < 1 ? ' bad' : '');
  if (room.host) { const n = Object.values(m.last || {}).filter(x => x.f >= 1).length; $('lInfo').textContent = `${n} von ${Object.keys(room.players).length} komplett richtig. ${solutionText(task)}`; say('Auflösung! Gleich kommt die Rangliste.'); }
  else if (mine) {
    $('lInfo').textContent = (mine.f >= 1 ? `Richtig, +${mine.pts} Punkte! ` : mine.f > 0 ? `${Math.round(mine.f * 100)} % richtig, +${mine.pts} Punkte. ` : mine.answered ? 'Leider falsch. ' : 'Keine Antwort abgegeben. ') + solutionText(task);
    if (mine.f >= 1) { say(pick(PRAISE), 'happy'); sfx(true); } else if (mine.f < .5) { say(pick(COMFORT), 'sad'); sfx(false); if (m.taunts && tauntsOn()) sad(); }
    if (mine.answered) recordAnswer(task.t, mine.f >= 1);
    if (mine.f >= 1) room.right++;
  }
  $('lInfo').classList.remove('hidden');
  $('lNext').textContent = 'Rangliste zeigen'; $('lNext').classList.toggle('hidden', !room.host);
  $('lNext').onclick = () => update(ref(db, `rooms/${room.code}/meta`), { status: 'board' });
}
function ranking(){ const sc = room.meta.scores || {}; return Object.entries(room.players).map(([uid, p]) => ({ uid, ...p, pts: sc[uid] || 0 })).sort((a, b) => b.pts - a.pts); }
function boardRows(el, list, taunt){
  el.innerHTML = '';
  list.forEach((p, i) => { const d = document.createElement('div'); if (p.uid === me.uid) d.className = 'me'; const a = document.createElement('span'); a.textContent = (i + 1) + '.'; const b = document.createElement('span'); b.textContent = p.avatar; const c = document.createElement('span'); c.textContent = p.nick; const e = document.createElement('span'); e.textContent = p.pts; d.append(a, b, c, e); el.appendChild(d);
    if (taunt && i === list.length - 1 && list.length > 1) { const t = document.createElement('p'); t.className = 'taunt'; t.textContent = `😢 ${p.nick}: ${taunt}`; el.appendChild(t); } });
}
function liveBoard(){
  setMusicMode('menu');
  $('lAnswers').classList.add('hidden'); $('lInfo').classList.add('hidden'); $('lText').textContent = 'Zwischenstand';
  const list = ranking(), taunt = room.meta.taunts ? TAUNTS[room.meta.qIndex % TAUNTS.length] : null;
  boardRows($('lBoard'), list, taunt); $('lBoard').classList.remove('hidden');
  const pos = list.findIndex(p => p.uid === me.uid);
  if (!room.host && taunt && pos === list.length - 1 && list.length > 1) sad(taunt);
  say(room.host ? `${list[0]?.nick || 'Niemand'} führt gerade!` : pos === 0 ? 'Du bist vorne! Halt durch!' : `Platz ${pos + 1}. Da geht noch was!`, 'happy');
  const lastQ = room.meta.qIndex + 1 >= room.meta.tasks.length;
  $('lNext').textContent = lastQ ? 'Siegerehrung' : 'Nächste Aufgabe'; $('lNext').classList.toggle('hidden', !room.host);
  $('lNext').onclick = () => update(ref(db, `rooms/${room.code}/meta`), lastQ ? { status: 'end' } : { status: 'question', qIndex: room.meta.qIndex + 1 });
}
function liveFinal(){
  setMusicMode('menu'); show('final'); confetti();
  const list = ranking();
  $('podium').innerHTML = '';
  [1, 0, 2].forEach(i => { const p = list[i]; if (!p) return; const w = document.createElement('div'); w.className = 'p p' + (i + 1); const av = document.createElement('div'); av.className = 'av'; av.textContent = p.avatar; const n = document.createElement('div'); n.textContent = `${p.nick} · ${p.pts}`; const bar = document.createElement('div'); bar.className = 'bar'; bar.textContent = i + 1; w.append(av, n, bar); $('podium').appendChild(w); });
  boardRows($('finalRest'), list.slice(3), null);
  const pos = list.findIndex(p => p.uid === me.uid);
  if (room.meta.taunts && list.length > 1) { const lp = list[list.length - 1]; const t = document.createElement('p'); t.className = 'taunt'; t.textContent = `😢 ${lp.nick}: ${pick(TAUNTS)}`; $('finalRest').appendChild(t); if (!room.host && pos === list.length - 1) sad(); }
  say(room.host ? `Glückwunsch an ${list[0]?.nick}! Danke fürs Leiten.` : pos === 0 ? 'Du hast gewonnen! Legendär!' : `Platz ${pos + 1} von ${list.length}. Starke Runde!`, 'happy');
  if (!room.host) { const mine = list[pos]; recordGame({ date: Date.now(), mode: `Live, Platz ${pos + 1}`, right: room.right, total: room.meta.tasks.length, pts: mine?.pts || 0 }); }
}
$('finalHome').onclick = async () => { if (room?.host) await remove(ref(db, 'rooms/' + room.code)); clearSubs(); room = null; show('home'); };
