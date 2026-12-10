import { Chess } from '../lib/chess.js';

// --- Guardado local (localStorage del navegador) ---
const KEY = 'escaque.v1';
const DEFAULTS = { puzzleRating: 600, puzzleHistory: [], puzzleRushBest: 0, games: [], lessons: {}, botWins: {}, settings: { live: true, assist: true, sound: true } };
let state;
export function store() {
  if (!state) {
    try { state = { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { state = { ...DEFAULTS }; }
    state.settings = { ...DEFAULTS.settings, ...(state.settings || {}) };
  }
  return state;
}
export function todayKey(d = new Date()) { return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }
export function save() {
  const st = store();
  st.days ||= [];
  const t = todayKey();
  if (st.days[st.days.length - 1] !== t) { st.days.push(t); st.days = st.days.slice(-400); }
  try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { console.warn(e); }
  if (!saving) { saving = true; try { for (const f of saveHooks) f(st); } finally { saving = false; } }
}
// Funciones que se ejecutan tras cada guardado (p. ej. comprobar logros)
export const saveHooks = [];
let saving = false;
// Racha: días seguidos con actividad (hasta hoy o ayer)
export function streak() {
  const days = new Set(store().days || []);
  const d = new Date(); let n = 0;
  if (!days.has(todayKey(d))) d.setDate(d.getDate() - 1);
  while (days.has(todayKey(d))) { n++; d.setDate(d.getDate() - 1); }
  return n;
}

// --- Utilidades de ajedrez ---
// Notación española: C (caballo), A (alfil), T (torre), D (dama), R (rey)
export function sanEs(san) { return san ? san.replace(/[NBRQK]/g, (c) => ({ N: 'C', B: 'A', R: 'T', Q: 'D', K: 'R' }[c])) : san; }
export function uciToMove(uci) { return { from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] }; }
export function uciToSan(fen, uci) {
  try { const c = new Chess(fen); return c.move(uciToMove(uci)).san; } catch { return uci; }
}
export function pvToSan(fen, pv, max = 8) {
  const c = new Chess(fen); const out = [];
  for (const u of pv.slice(0, max)) {
    try {
      const n = c.moveNumber(), w = c.turn() === 'w';
      const san = c.move(uciToMove(u)).san;
      out.push((w ? n + '. ' : (out.length === 0 ? n + '... ' : '')) + sanEs(san));
    } catch { break; }
  }
  return out.join(' ');
}
export const moveUci = (m) => m.from + m.to + (m.promotion || '');

const VAL = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
// Piezas capturadas por cada bando y diferencia de material
export function materialInfo(chess, startFen = null) {
  let start = { p: 8, n: 2, b: 2, r: 2, q: 1 };
  let startBy = null;
  if (startFen) {
    startBy = { w: { p: 0, n: 0, b: 0, r: 0, q: 0 }, b: { p: 0, n: 0, b: 0, r: 0, q: 0 } };
    for (const ch of startFen.split(' ')[0]) { const t = ch.toLowerCase(); if ('pnbrq'.includes(t)) startBy[ch === t ? 'b' : 'w'][t]++; }
  }
  const cnt = { w: { p: 0, n: 0, b: 0, r: 0, q: 0 }, b: { p: 0, n: 0, b: 0, r: 0, q: 0 } };
  for (const row of chess.board()) for (const sq of row) if (sq && sq.type !== 'k') cnt[sq.color][sq.type]++;
  const lost = { w: [], b: [] };
  let score = 0;
  for (const col of ['w', 'b']) for (const t of 'pnbrq') {
    const missing = Math.max(0, (startBy ? startBy[col][t] : start[t]) - cnt[col][t]);
    for (let i = 0; i < missing; i++) lost[col].push(t);
    score += (col === 'w' ? 1 : -1) * cnt[col][t] * VAL[t];
  }
  return { capturedByWhite: lost.b, capturedByBlack: lost.w, diff: score };
}

// --- Sonidos sintetizados (sin archivos) ---
let actx;
export function sound(kind = 'move') {
  if (!store().settings.sound) return;
  try {
    actx ||= new (window.AudioContext || window.webkitAudioContext)();
    const t = actx.currentTime;
    const o = actx.createOscillator(), g = actx.createGain();
    const cfg = { move: [520, 0.06, 'triangle'], capture: [300, 0.09, 'square'], check: [760, 0.12, 'sawtooth'], end: [440, 0.35, 'sine'], ok: [880, 0.15, 'sine'], bad: [180, 0.2, 'square'] }[kind];
    o.type = cfg[2]; o.frequency.setValueAtTime(cfg[0], t);
    if (kind === 'ok') o.frequency.linearRampToValueAtTime(1320, t + cfg[1]);
    g.gain.setValueAtTime(0.12, t); g.gain.exponentialRampToValueAtTime(0.001, t + cfg[1]);
    o.connect(g).connect(actx.destination); o.start(t); o.stop(t + cfg[1] + 0.02);
  } catch {}
}
export function moveSound(mv, chess) {
  if (chess.isGameOver()) sound('end');
  else if (chess.inCheck()) sound('check');
  else if (mv.captured) sound('capture');
  else sound('move');
}

export function h(html) { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; }
export function esc(s) { return String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export function modal(html, onMount) {
  const m = document.getElementById('modal'), box = document.getElementById('modalBox');
  box.innerHTML = html; m.classList.remove('hidden');
  const close = () => m.classList.add('hidden');
  m.onclick = (e) => { if (e.target === m) close(); };
  onMount && onMount(box, close);
  return close;
}

// Confirmación propia (confirm() no funciona dentro de páginas incrustadas)
export function ask(msg, okText = 'Sí') {
  return new Promise((res) => {
    modal(`<p style="margin-top:0;font-weight:700">${esc(msg)}</p><div class="row"><button class="btn primary" id="aOk">${esc(okText)}</button><button class="btn" id="aNo">Cancelar</button></div>`, (box, close) => {
      box.querySelector('#aOk').onclick = () => { close(); res(true); };
      box.querySelector('#aNo').onclick = () => { close(); res(false); };
    });
  });
}

export const THEMES_ES = {
  mateIn1: 'Mate en 1', mateIn2: 'Mate en 2', mateIn3: 'Mate en 3', mateIn4: 'Mate en 4', mate: 'Mate', fork: 'Horquilla', pin: 'Clavada', skewer: 'Enfilada',
  hangingPiece: 'Pieza colgada', discoveredAttack: 'Ataque descubierto', doubleCheck: 'Jaque doble', sacrifice: 'Sacrificio', deflection: 'Desviación',
  attraction: 'Atracción', promotion: 'Coronación', backRankMate: 'Mate del pasillo', smotheredMate: 'Mate de la coz', endgame: 'Final',
  pawnEndgame: 'Final de peones', rookEndgame: 'Final de torres', bishopEndgame: 'Final de alfiles', knightEndgame: 'Final de caballos', queenEndgame: 'Final de damas',
  zugzwang: 'Zugzwang', defensiveMove: 'Jugada defensiva', quietMove: 'Jugada tranquila', opening: 'Apertura', middlegame: 'Medio juego',
  trappedPiece: 'Pieza atrapada', clearance: 'Despeje', intermezzo: 'Jugada intermedia', xRayAttack: 'Rayos X', kingsideAttack: 'Ataque al flanco de rey',
  queensideAttack: 'Ataque al flanco de dama', advancedPawn: 'Peón avanzado', exposedKing: 'Rey expuesto', capturingDefender: 'Eliminar al defensor',
  interference: 'Interferencia', enPassant: 'Captura al paso', underPromotion: 'Subpromoción', castling: 'Enroque', attackingF2F7: 'Ataque a f2/f7',
  short: 'Corto', long: 'Largo', veryLong: 'Muy largo', oneMove: 'Una jugada', crushing: 'Aplastante', advantage: 'Ventaja', equality: 'Igualdad',
  master: 'De maestros', masterVsMaster: 'Maestro vs maestro', superGM: 'Súper GM', hookMate: 'Mate del gancho', arabianMate: 'Mate árabe',
  anastasiaMate: 'Mate de Anastasia', bodenMate: 'Mate de Boden', doubleBishopMate: 'Mate de dos alfiles', dovetailMate: 'Mate de la cola de paloma',
  vukovicMate: 'Mate de Vukovic', cornerMate: 'Mate en la esquina', killBoxMate: 'Mate de la caja', blindSwineMate: 'Mate de los cerdos ciegos',
  balestraMate: 'Mate de Balestra', triangleMate: 'Mate del triángulo', morphysMate: 'Mate de Morphy', operaMate: 'Mate de la ópera', pillsburysMate: 'Mate de Pillsbury',
  epauletteMate: 'Mate de las charreteras', swallowstailMate: 'Mate cola de golondrina',
};
