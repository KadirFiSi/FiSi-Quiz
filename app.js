import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth, onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { getDatabase, ref, set, get, update, onValue, push, remove, runTransaction, onDisconnect } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";
import { TOPICS, QUESTIONS } from "./questions.js";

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
function topicChips(container){
  container.innerHTML = '';
  Object.entries(TOPICS).forEach(([k, t]) => { const b = document.createElement('button'); b.className = 'chip on'; b.dataset.t = k; b.style.setProperty('--c', t.color); b.textContent = t.name; b.onclick = () => b.classList.toggle('on'); container.appendChild(b); });
}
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
  $('avatarGrid').innerHTML = '';
  AVATARS.forEach(a => { const b = document.createElement('button'); b.textContent = a; b.setAttribute('aria-label', 'Avatar ' + a); b.classList.toggle('on', a === chosenAvatar); b.onclick = () => { chosenAvatar = a; [...$('avatarGrid').children].forEach(x => x.classList.toggle('on', x === b)); }; $('avatarGrid').appendChild(b); });
  $('profErr').textContent = me.guest ? 'Als Gast wird dein Profil nicht gespeichert.' : '';
  $('logoutBtn').textContent = me.guest ? 'Gastmodus beenden' : 'Abmelden';
}
$('profSave').onclick = async () => {
  const nick = $('pNick').value.trim();
  if (!me.guest && nick.length < 2) { $('profErr').textContent = 'Der Spitzname braucht mindestens 2 Zeichen.'; return; }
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

/* ---------- Allein üben ---------- */
topicChips($('soloTopics')); topicChips($('hostTopics'));
let solo = null, tick = null;
$('soloStart').onclick = () => {
  const ts = chosen($('soloTopics'));
  if (!ts.length) { $('soloErr').textContent = 'Wähl mindestens ein Thema aus.'; return; }
  $('soloErr').textContent = '';
  const pool = shuffled(QUESTIONS.filter(q => ts.includes(q.t)), Math.random);
  const n = Math.min(+$('soloCount').value, pool.length);
  solo = { qs: pool.slice(0, n).map(q => prepQ(q, String(Math.random()))), i: 0, right: 0, pts: 0, log: [], timed: $('soloTimer').checked };
  setMusicMode('quiz'); show('quiz'); soloQuestion();
};
function renderAnswers(container, q, onPick){
  container.innerHTML = '';
  q.o.forEach((txt, i) => { const b = document.createElement('button'); b.className = 'ans'; const s = document.createElement('span'); s.className = 'sym'; s.textContent = SYM[i]; const t = document.createElement('span'); t.textContent = txt; b.append(s, t); b.onclick = () => onPick(i, b); container.appendChild(b); });
}
function runTimer(bar, secs, onEnd){
  clearInterval(tick); const t0 = performance.now(); bar.style.width = '100%'; bar.style.background = 'var(--green)';
  tick = setInterval(() => { const left = 1 - (performance.now() - t0) / (secs * 1000); bar.style.width = Math.max(0, left * 100) + '%'; if (left < .3) bar.style.background = 'var(--red)'; else if (left < .6) bar.style.background = 'var(--yellow)'; if (left <= 0) { clearInterval(tick); onEnd(); } }, 100);
  return () => (performance.now() - t0);
}
function soloQuestion(){
  const q = solo.qs[solo.i];
  $('qNum').textContent = `Frage ${solo.i + 1} von ${solo.qs.length}`; pillFor($('qTopic'), q.t); $('qScore').textContent = `${solo.pts} Punkte`;
  $('qText').textContent = q.q; $('explain').classList.add('hidden'); $('nextBtn').classList.add('hidden');
  say(pick(['Na, was meinst du?','Lies genau, es gibt Fallen!','Du schaffst das.','Denk an unsere Eselsbrücken!']));
  let elapsed = () => 0, done = false;
  const finish = (i, btn) => {
    if (done) return; done = true; clearInterval(tick);
    const ms = elapsed(), ok = i === q.c;
    const pts = ok ? (solo.timed ? Math.round(500 + 500 * Math.max(0, 1 - ms / 20000)) : 500) : 0;
    solo.pts += pts; if (ok) solo.right++;
    solo.log.push({ q: q.q, ok });
    [...$('answers').children].forEach((b, k) => { b.disabled = true; if (k === q.c) b.classList.add('right'); else b.classList.add('dim'); });
    if (btn && !ok) btn.classList.add('picked');
    $('explain').className = 'explain' + (ok ? '' : ' bad');
    $('explain').textContent = (ok ? `Richtig, +${pts} Punkte. ` : i === -1 ? 'Zeit abgelaufen. ' : 'Leider falsch. ') + q.e;
    say(ok ? pick(PRAISE) : pick(COMFORT), ok ? 'happy' : 'sad'); sfx(ok);
    $('qScore').textContent = `${solo.pts} Punkte`;
    recordAnswer(q.t, ok);
    $('nextBtn').textContent = solo.i + 1 < solo.qs.length ? 'Nächste Frage' : 'Ergebnis ansehen';
    $('nextBtn').classList.remove('hidden'); $('nextBtn').focus();
  };
  renderAnswers($('answers'), q, finish);
  $('timerBar').parentElement.classList.toggle('hidden', !solo.timed);
  if (solo.timed) elapsed = runTimer($('timerBar'), 20, () => finish(-1, null));
}
$('nextBtn').onclick = () => { solo.i++; if (solo.i < solo.qs.length) soloQuestion(); else soloEnd(); };
function soloEnd(){
  setMusicMode('menu'); show('result');
  const pct = Math.round(solo.right / solo.qs.length * 100);
  $('resTitle').textContent = pct >= 80 ? 'Hervorragend!' : pct >= 50 ? 'Gut gemacht!' : 'Dranbleiben lohnt sich!';
  $('resRight').textContent = `${solo.right}/${solo.qs.length}`; $('resPts').textContent = `${solo.pts} Punkte`;
  $('resList').innerHTML = ''; solo.log.forEach(l => { const d = document.createElement('div'); const a = document.createElement('span'); a.textContent = l.ok ? '✅' : '❌'; const b = document.createElement('span'); b.textContent = l.q; d.append(a, b); $('resList').appendChild(d); });
  if (pct >= 80) confetti();
  say(pct >= 80 ? 'Wow! Damit bist du prüfungsreif in diesen Themen.' : pct >= 50 ? 'Solide! Schau dir die falschen Fragen nochmal an.' : 'Nicht aufgeben. Jede Runde macht dich sicherer.', pct >= 50 ? 'happy' : 'sad');
  recordGame({ date: Date.now(), mode: 'Allein', right: solo.right, total: solo.qs.length, pts: solo.pts });
}

/* ---------- Live-Spiel ---------- */
let room = null, unsub = [];
const qById = id => QUESTIONS.find(q => q.id === id);
function clearSubs(){ unsub.forEach(f => f()); unsub = []; clearInterval(tick); }
function leaveRoom(msg){ clearSubs(); room = null; show('liveMenu'); if (msg) say(msg); }

$('hostBtn').onclick = async () => {
  if (me.guest) { $('hostErr').textContent = 'Für Live-Spiele brauchst du ein Konto.'; return; }
  const ts = chosen($('hostTopics')); if (!ts.length) { $('hostErr').textContent = 'Wähl mindestens ein Thema aus.'; return; }
  $('hostErr').textContent = '';
  let code = null;
  for (let i = 0; i < 6 && !code; i++) { const c = String(1000 + Math.floor(Math.random() * 9000)); if (!(await get(ref(db, `rooms/${c}/meta`))).exists()) code = c; }
  if (!code) { $('hostErr').textContent = 'Kein freier Raum gefunden. Versuch es nochmal.'; return; }
  const pool = shuffled(QUESTIONS.filter(q => ts.includes(q.t)), Math.random).slice(0, +$('hostCount').value).map(q => q.id);
  await set(ref(db, 'rooms/' + code), { meta: { host: me.uid, status: 'lobby', qIds: pool, qIndex: -1, sec: +$('hostSec').value, created: Date.now() } });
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
  room = { code, host: false, meta: null, players: {}, right: 0 };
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
function liveQ(){ return prepQ(qById(room.meta.qIds[room.meta.qIndex]), room.code); }
let answeredRef = null, answerCount = 0, liveStart = 0;
function liveQuestion(){
  setMusicMode('quiz'); show('live');
  const m = room.meta, q = liveQ();
  $('lNum').textContent = `Frage ${m.qIndex + 1} von ${m.qIds.length}`; pillFor($('lTopic'), q.t);
  $('lText').textContent = q.q; $('lInfo').classList.add('hidden'); $('lBoard').classList.add('hidden'); $('lNext').classList.add('hidden');
  $('lAnswers').classList.remove('hidden');
  let picked = false; liveStart = performance.now();
  renderAnswers($('lAnswers'), q, async (i, btn) => {
    if (room.host || picked) return; picked = true;
    const ms = Math.round(performance.now() - liveStart);
    [...$('lAnswers').children].forEach(b => { b.disabled = true; if (b !== btn) b.classList.add('dim'); });
    btn.classList.add('picked'); say('Antwort ist drin. Mal sehen …');
    try { await set(ref(db, `rooms/${room.code}/answers/${m.qIndex}/${me.uid}`), { a: i, ms }); } catch (e) { say('Deine Antwort kam zu spät.', 'sad'); }
  });
  if (room.host) [...$('lAnswers').children].forEach(b => b.disabled = true);
  say(room.host ? 'Die Frage läuft. Alle antworten auf ihrem Handy!' : pick(['Schnell sein lohnt sich!','Konzentration!','Welche Farbe nimmst du?']));
  runTimer($('lTimerBar'), m.sec, () => { if (room?.host && room.meta.status === 'question') hostReveal(); });
  if (answeredRef) answeredRef(); answerCount = 0;
  answeredRef = onValue(ref(db, `rooms/${room.code}/answers/${m.qIndex}`), s => {
    answerCount = s.exists() ? Object.keys(s.val()).length : 0;
    $('lCount').textContent = `${answerCount} von ${Object.keys(room.players).length} geantwortet`;
    if (room.host) maybeAutoReveal();
  });
  unsub.push(() => answeredRef && answeredRef());
}
function maybeAutoReveal(){ const n = Object.keys(room.players).length; if (n && answerCount >= n && room.meta.status === 'question') hostReveal(); }
let revealing = false;
async function hostReveal(){
  if (revealing) return; revealing = true; clearInterval(tick);
  const m = room.meta, q = liveQ();
  const ans = (await get(ref(db, `rooms/${room.code}/answers/${m.qIndex}`))).val() || {};
  const scores = { ...(m.scores || {}) }, last = {};
  Object.keys(room.players).forEach(uid => {
    const a = ans[uid]; const ok = a && a.a === q.c;
    const pts = ok ? Math.round(500 + 500 * Math.max(0, 1 - a.ms / (m.sec * 1000))) : 0;
    scores[uid] = (scores[uid] || 0) + pts; last[uid] = { pts, ok: !!ok, answered: !!a };
  });
  await update(ref(db, `rooms/${room.code}/meta`), { status: 'reveal', scores, last });
  revealing = false;
}
function liveReveal(){
  clearInterval(tick);
  const m = room.meta, q = liveQ();
  [...$('lAnswers').children].forEach((b, k) => { b.disabled = true; b.classList.remove('dim'); if (k === q.c) b.classList.add('right'); else b.classList.add('dim'); });
  const mine = m.last?.[me.uid];
  $('lInfo').className = 'explain' + (mine && !mine.ok ? ' bad' : '');
  if (room.host) { const n = Object.values(m.last || {}).filter(x => x.ok).length; $('lInfo').textContent = `${n} von ${Object.keys(room.players).length} richtig. ${q.e}`; say('Auflösung! Gleich kommt die Rangliste.'); }
  else if (mine) {
    $('lInfo').textContent = (mine.ok ? `Richtig, +${mine.pts} Punkte! ` : mine.answered ? 'Leider falsch. ' : 'Keine Antwort abgegeben. ') + q.e;
    say(mine.ok ? pick(PRAISE) : pick(COMFORT), mine.ok ? 'happy' : 'sad'); sfx(mine.ok);
    if (mine.answered) recordAnswer(q.t, mine.ok);
    if (mine.ok) room.right++;
  }
  $('lInfo').classList.remove('hidden');
  $('lNext').textContent = 'Rangliste zeigen'; $('lNext').classList.toggle('hidden', !room.host);
  $('lNext').onclick = () => update(ref(db, `rooms/${room.code}/meta`), { status: 'board' });
}
function ranking(){ const sc = room.meta.scores || {}; return Object.entries(room.players).map(([uid, p]) => ({ uid, ...p, pts: sc[uid] || 0 })).sort((a, b) => b.pts - a.pts); }
function boardRows(el, list){
  el.innerHTML = '';
  list.forEach((p, i) => { const d = document.createElement('div'); if (p.uid === me.uid) d.className = 'me'; const a = document.createElement('span'); a.textContent = (i + 1) + '.'; const b = document.createElement('span'); b.textContent = p.avatar; const c = document.createElement('span'); c.textContent = p.nick; const e = document.createElement('span'); e.textContent = p.pts; d.append(a, b, c, e); el.appendChild(d); });
}
function liveBoard(){
  setMusicMode('menu');
  $('lAnswers').classList.add('hidden'); $('lInfo').classList.add('hidden'); $('lText').textContent = 'Zwischenstand';
  const list = ranking(); boardRows($('lBoard'), list); $('lBoard').classList.remove('hidden');
  const pos = list.findIndex(p => p.uid === me.uid);
  say(room.host ? `${list[0]?.nick || 'Niemand'} führt gerade!` : pos === 0 ? 'Du bist vorne! Halt durch!' : `Platz ${pos + 1}. Da geht noch was!`, 'happy');
  const lastQ = room.meta.qIndex + 1 >= room.meta.qIds.length;
  $('lNext').textContent = lastQ ? 'Siegerehrung' : 'Nächste Frage'; $('lNext').classList.toggle('hidden', !room.host);
  $('lNext').onclick = () => update(ref(db, `rooms/${room.code}/meta`), lastQ ? { status: 'end' } : { status: 'question', qIndex: room.meta.qIndex + 1 });
}
function liveFinal(){
  setMusicMode('menu'); show('final'); confetti();
  const list = ranking();
  $('podium').innerHTML = '';
  [1, 0, 2].forEach(i => { const p = list[i]; if (!p) return; const w = document.createElement('div'); w.className = 'p p' + (i + 1); const av = document.createElement('div'); av.className = 'av'; av.textContent = p.avatar; const n = document.createElement('div'); n.textContent = `${p.nick} · ${p.pts}`; const bar = document.createElement('div'); bar.className = 'bar'; bar.textContent = i + 1; w.append(av, n, bar); $('podium').appendChild(w); });
  boardRows($('finalRest'), list.slice(3));
  const pos = list.findIndex(p => p.uid === me.uid);
  say(room.host ? `Glückwunsch an ${list[0]?.nick}! Danke fürs Leiten.` : pos === 0 ? 'Du hast gewonnen! Legendär!' : `Platz ${pos + 1} von ${list.length}. Starke Runde!`, 'happy');
  if (!room.host) { const mine = list[pos]; recordGame({ date: Date.now(), mode: `Live, Platz ${pos + 1}`, right: room.right, total: room.meta.qIds.length, pts: mine?.pts || 0 }); }
}
$('finalHome').onclick = async () => { if (room?.host) await remove(ref(db, 'rooms/' + room.code)); clearSubs(); room = null; show('home'); };
