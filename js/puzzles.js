import { Chess } from '../lib/chess.js';
import { Board } from './board.js';
import { loadIntoAnalysis } from './analysis.js';
import { store, save, h, esc, uciToMove, moveSound, sound, THEMES_ES, sleep, ask, sanEs } from './util.js';

const FEATURED = ['mateIn1', 'mateIn2', 'mateIn3', 'hangingPiece', 'fork', 'pin', 'skewer', 'discoveredAttack', 'doubleCheck', 'sacrifice', 'deflection', 'attraction', 'backRankMate', 'smotheredMate', 'promotion', 'trappedPiece', 'quietMove', 'defensiveMove', 'zugzwang', 'opening', 'endgame', 'pawnEndgame', 'rookEndgame', 'advancedPawn'];

let P = { mode: 'rated', theme: 'mateIn1', cur: null, rush: null, pending: null };

// Problema del día: estable para cada fecha
export function dailyPuzzle() {
  const d = new Date(); const key = `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
  let hsh = 0; for (const ch of key) hsh = (hsh * 131 + ch.charCodeAt(0)) >>> 0;
  const pool = window.PUZZLES.filter((p) => p[3] >= 900 && p[3] <= 1500);
  return pool[hsh % pool.length];
}
export function openPuzzle(p) { P.pending = p; P.mode = 'rated'; location.hash = '#/problemas'; }

function pickPuzzle(target, theme) {
  const all = window.PUZZLES;
  const st = store();
  const seen = new Set(st.puzzleHistory.slice(-400).map((x) => x.id));
  let pool = theme ? all.filter((p) => p[4].split(' ').includes(theme)) : all;
  if (!pool.length) pool = all;
  for (let w = 60; w < 3000; w *= 1.6) {
    const c = pool.filter((p) => Math.abs(p[3] - target) <= w && !seen.has(p[0]));
    if (c.length >= 5 || w > 1500) {
      const list = c.length ? c : pool;
      return list[Math.floor(Math.random() * list.length)];
    }
  }
  return pool[Math.floor(Math.random() * pool.length)];
}

export function renderPuzzles(view) {
  const st = store();
  view.innerHTML = '';
  const el = h(`<div class="layout">
    <div class="board-col"><div id="board"></div></div>
    <div class="side">
      <div class="page-head" style="margin:0"><img src="assets/img/puzzle_piece.png" alt=""><div><h1>Problemas</h1><div class="muted small">${window.PUZZLES.length.toLocaleString('es-ES')} posiciones reales con puntuación.</div></div></div>
      <div class="card">
        <div class="seg" id="mode"><button data-m="rated">Clasificado</button><button data-m="theme">Por tema</button><button data-m="rush">Contrarreloj</button></div>
        <div id="head" style="margin-top:12px"></div>
      </div>
      <div class="card hidden" id="themes"><div class="small muted" style="margin-bottom:8px">Elige un tema</div><div class="chips" id="chips"></div></div>
      <div class="status" id="status">Cargando…</div>
      <div class="row" id="btns">
        <button class="btn" id="hint">💡 Pista</button>
        <button class="btn" id="retry">↶ Reintentar</button>
        <button class="btn" id="sol">Ver solución</button>
        <button class="btn primary" id="next">Siguiente ▶</button>
        <button class="btn" id="ana">Analizar</button>
      </div>
      <div class="card small muted" id="info"></div>
    </div></div>`);
  view.appendChild(el);
  const $ = (s) => el.querySelector(s);
  const board = new Board($('#board'));
  let rushTimer = null;

  const paintMode = () => {
    $('#mode').querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.m === P.mode));
    $('#themes').classList.toggle('hidden', P.mode !== 'theme');
    if (P.mode === 'theme') {
      $('#chips').innerHTML = FEATURED.map((t) => `<span class="chip ${t === P.theme ? 'on' : ''}" data-t="${t}">${THEMES_ES[t] || t}</span>`).join('');
      $('#chips').querySelectorAll('.chip').forEach((c) => (c.onclick = () => { P.theme = c.dataset.t; paintMode(); next(); }));
    }
  };
  const paintHead = (delta) => {
    if (P.mode === 'rush') {
      const r = P.rush;
      if (!r) { $('#head').innerHTML = `<b>Contrarreloj</b><div class="small muted">3 minutos, 3 fallos. Cada problema es algo más difícil. Récord: <b>${st.puzzleRushBest}</b></div><button class="btn primary" id="startRush" style="margin-top:8px">Empezar</button>`; $('#startRush').onclick = startRush; return; }
      const left = Math.max(0, Math.ceil((r.end - Date.now()) / 1000));
      $('#head').innerHTML = `<div class="row" style="justify-content:space-between"><div class="prating">${r.score}</div><div style="font-size:26px;font-weight:800">${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}</div>
        <div class="strikes">${[0, 1, 2].map((i) => `<span class="${i < r.strikes ? 'x' : ''}">✖</span>`).join('')}</div></div>`;
      return;
    }
    const d = delta ? `<span class="delta ${delta > 0 ? 'up' : 'down'}">${delta > 0 ? '+' : ''}${delta}</span>` : '';
    $('#head').innerHTML = `<div class="small muted">Tu puntuación de problemas</div><div class="row"><span class="prating">${Math.round(st.puzzleRating)}</span>${d}</div>
      <div class="small muted">${st.puzzleHistory.length} resueltos · ${st.puzzleHistory.filter((x) => x.ok).length} a la primera</div>`;
  };

  const status = (txt, kind = '') => { $('#status').className = 'status ' + kind; $('#status').innerHTML = txt; };

  const load = async (p) => {
    const chess = new Chess(p[1]);
    const moves = p[2].split(' ');
    P.cur = { p, chess, moves, k: 0, failed: false, done: false, rated: false, userColor: null, hinted: false };
    const cur = P.cur;
    board.setOrientation(chess.turn() === 'w' ? 'black' : 'white');
    board.set(chess, {});
    $('#info').innerHTML = P.mode === 'rush' ? '' : '<span class="muted">Puntuación y temas se muestran al terminar.</span>';
    status('…');
    await sleep(500);
    if (P.cur !== cur) return;
    const mv = chess.move(uciToMove(moves[0]));
    moveSound(mv, chess);
    cur.k = 1;
    cur.userColor = chess.turn() === 'w' ? 'white' : 'black';
    board.set(chess, { movable: cur.userColor, lastMove: [mv.from, mv.to] });
    status(`Juegan <b>${cur.userColor === 'white' ? 'blancas' : 'negras'}</b>: encuentra la mejor jugada.`);
    paintButtons();
  };

  const paintButtons = () => {
    const c = P.cur;
    const rush = P.mode === 'rush';
    $('#hint').classList.toggle('hidden', rush || !c || c.done);
    $('#retry').classList.toggle('hidden', rush || !c || !c.failed || c.done);
    $('#sol').classList.toggle('hidden', rush || !c || c.done);
    $('#next').classList.toggle('hidden', rush || !c || (!c.done && !c.failed));
    $('#ana').classList.toggle('hidden', rush || !c || !c.done);
  };

  const finishRating = (ok) => {
    const c = P.cur;
    if (c.rated) return 0;
    c.rated = true;
    st.puzzleHistory.push({ id: c.p[0], ok, r: c.p[3], t: Date.now() });
    if (st.puzzleHistory.length > 3000) st.puzzleHistory = st.puzzleHistory.slice(-3000);
    let delta = 0;
    if (P.mode === 'rated') {
      const K = st.puzzleHistory.length < 30 ? 40 : 20;
      const E = 1 / (1 + Math.pow(10, (c.p[3] - st.puzzleRating) / 400));
      delta = Math.round(K * ((ok ? 1 : 0) - E));
      st.puzzleRating = Math.max(100, st.puzzleRating + delta);
      st.puzzleRatingHistory ||= [];
      st.puzzleRatingHistory.push({ t: Date.now(), r: Math.round(st.puzzleRating) });
      st.puzzleRatingHistory = st.puzzleRatingHistory.slice(-500);
    }
    save();
    return delta;
  };

  const showInfo = () => {
    const p = P.cur.p;
    const th = p[4].split(' ').filter((t) => !['short', 'long', 'veryLong', 'oneMove', 'crushing', 'advantage', 'master', 'masterVsMaster', 'superGM', 'middlegame'].includes(t));
    $('#info').innerHTML = `Problema <b>${p[3]}</b> · ${th.map((t) => esc(THEMES_ES[t] || t)).join(', ')}<br><span class="small">Fuente: base de datos abierta de Lichess (CC0), problema ${esc(p[0])}</span>`;
  };

  const solved = () => {
    const c = P.cur;
    c.done = true;
    board.set(c.chess, { lastMove: c.lastMove });
    if (P.mode === 'rush') { P.rush.score++; sound('ok'); paintHead(); setTimeout(() => rushNext(), 350); return; }
    const delta = c.failed ? 0 : finishRating(true);
    sound('ok');
    status(c.failed || c.hinted ? '✔ Resuelto (con ayuda).' : '✔ ¡Correcto! Problema resuelto.', 'ok');
    paintHead(delta);
    showInfo(); paintButtons();
  };

  board.onMove = async (from, to, promo) => {
    const c = P.cur;
    if (!c || c.done) return;
    const fenBefore = c.chess.fen();
    let mv;
    try { mv = c.chess.move({ from, to, promotion: promo || 'q' }); } catch { board.set(c.chess, { movable: c.userColor }); return; }
    const uci = mv.from + mv.to + (mv.promotion || '');
    const expected = c.moves[c.k];
    const lastStep = c.k === c.moves.length - 1;
    const correct = uci === expected || (lastStep && c.chess.isCheckmate());
    moveSound(mv, c.chess);
    if (!correct) {
      c.failed = true;
      sound('bad');
      board.set(c.chess, { lastMove: [mv.from, mv.to] });
      if (P.mode === 'rush') {
        P.rush.strikes++; paintHead();
        status('✖ Incorrecto', 'bad');
        if (P.rush.strikes >= 3) return endRush();
        setTimeout(() => rushNext(), 700); return;
      }
      const delta = finishRating(false);
      paintHead(delta);
      status(`✖ ${esc(sanEs(mv.san))} no es la solución. Puedes reintentar o ver la solución.`, 'bad');
      c.wrongFen = fenBefore;
      paintButtons();
      return;
    }
    c.k++;
    c.lastMove = [mv.from, mv.to];
    if (c.k >= c.moves.length) return solved();
    board.set(c.chess, { lastMove: c.lastMove });
    status('✔ ¡Bien! Sigue…', 'ok');
    await sleep(350);
    if (P.cur !== c) return;
    const rep = c.chess.move(uciToMove(c.moves[c.k]));
    moveSound(rep, c.chess);
    c.k++;
    c.lastMove = [rep.from, rep.to];
    board.set(c.chess, { movable: c.userColor, lastMove: c.lastMove });
    if (c.k >= c.moves.length) return solved();
  };

  $('#retry').onclick = () => {
    const c = P.cur;
    if (!c.wrongFen) return;
    c.chess.load(c.wrongFen);
    c.wrongFen = null;
    board.set(c.chess, { movable: c.userColor, lastMove: c.lastMove });
    status('Inténtalo otra vez.');
    $('#retry').classList.add('hidden');
  };
  $('#hint').onclick = () => {
    const c = P.cur;
    if (!c || c.done) return;
    c.hinted = true;
    if (!c.failed) { c.failed = true; const d = finishRating(false); paintHead(d); }
    const m = c.moves[c.k];
    board.arrows([{ orig: m.slice(0, 2), brush: 'blue' }]);
    status('Pista: mueve la pieza marcada. (Con pista el problema cuenta como fallado.)');
    paintButtons();
  };
  $('#sol').onclick = async () => {
    const c = P.cur;
    if (!c || c.done) return;
    if (!c.failed) { c.failed = true; const d = finishRating(false); paintHead(d); }
    if (c.wrongFen) { c.chess.load(c.wrongFen); c.wrongFen = null; }
    c.done = true;
    paintButtons();
    while (c.k < c.moves.length) {
      const mv = c.chess.move(uciToMove(c.moves[c.k]));
      c.k++; c.lastMove = [mv.from, mv.to];
      board.set(c.chess, { lastMove: c.lastMove });
      board.arrows([{ orig: mv.from, dest: mv.to, brush: 'green' }]);
      moveSound(mv, c.chess);
      await sleep(700);
      if (P.cur !== c) return;
    }
    status('Esta era la solución.', '');
    showInfo(); paintButtons();
  };
  $('#next').onclick = () => next();
  $('#ana').onclick = () => { const c = P.cur; loadIntoAnalysis(c.p[1], c.moves, `Problema ${c.p[0]}`); };

  const next = () => {
    if (P.mode === 'rush') return;
    const target = P.mode === 'rated' ? st.puzzleRating : st.puzzleRating;
    load(pickPuzzle(target + (Math.random() * 100 - 50), P.mode === 'theme' ? P.theme : null));
  };

  const startRush = () => {
    P.rush = { score: 0, strikes: 0, end: Date.now() + 180000, level: 450 };
    clearInterval(rushTimer);
    rushTimer = setInterval(() => {
      if (!document.body.contains(el)) return clearInterval(rushTimer);
      if (!P.rush) return clearInterval(rushTimer);
      paintHead();
      if (Date.now() >= P.rush.end) endRush();
    }, 500);
    rushNext();
  };
  const rushNext = () => {
    const r = P.rush; if (!r) return;
    const lvl = 450 + r.score * 70 + r.strikes * 0;
    load(pickPuzzle(lvl, null));
    paintHead();
  };
  const endRush = () => {
    clearInterval(rushTimer);
    const r = P.rush; P.rush = null;
    const best = r.score > st.puzzleRushBest;
    if (best) { st.puzzleRushBest = r.score; save(); }
    if (P.cur) P.cur.done = true;
    board.set(P.cur ? P.cur.chess : new Chess(), {});
    status(`Fin de la contrarreloj: <b>${r.score}</b> problemas resueltos.${best ? ' ¡Nuevo récord!' : ''}`, 'ok');
    paintHead(); paintButtons();
  };

  $('#mode').querySelectorAll('button').forEach((b) => (b.onclick = async () => {
    if (P.rush && !(await ask('¿Abandonar la contrarreloj?', 'Abandonar'))) return;
    clearInterval(rushTimer); P.rush = null;
    P.mode = b.dataset.m; paintMode(); paintHead();
    if (P.mode === 'rush') { P.cur = null; board.set(new Chess(), {}); status('Pulsa «Empezar» cuando estés listo.'); paintButtons(); }
    else next();
  }));

  paintMode(); paintHead();
  if (P.mode === 'rush') { P.rush = null; P.mode = 'rated'; paintMode(); paintHead(); }
  if (P.pending) { const p = P.pending; P.pending = null; load(p); } else next();
}

window.__escaquePuzzle = () => P;
