// «Mis errores»: tras cada partida se guardan tus errores y blunders como problemas para repasar.
import { Chess } from '../lib/chess.js';
import { Board } from './board.js';
import { engines } from './engine.js';
import { classifyMove, terminalEval, gameAccuracy, CLS } from './classify.js';
import { miniBoard } from './appearance.js';
import { store, save, h, esc, uciToMove, uciToSan, pvToSan, moveSound, sound, sleep, sanEs } from './util.js';

export function phaseOf(fen) {
  const board = fen.split(' ')[0];
  const pieces = (board.match(/[nbrqNBRQ]/g) || []).length;
  const move = +fen.split(' ')[5] || 1;
  if (pieces <= 6) return 'final';
  return move <= 12 ? 'apertura' : 'medio';
}

// Clasifica las jugadas del usuario que falten y devuelve resumen + errores
export async function harvest(moves, userSide /* 'w' | 'b' | 'both' */) {
  const ana = new Map();
  const get = (fen) => {
    if (!ana.has(fen)) { const t = terminalEval(new Chess(fen)); ana.set(fen, t ? Promise.resolve({ lines: [t] }) : engines.ana.analyse(fen, { depth: 11, multipv: 2 })); }
    return ana.get(fen);
  };
  const counts = {}; const losses = []; const found = []; const phases = { apertura: 0, medio: 0, final: 0 };
  let prev = null;
  for (let i = 0; i < moves.length; i++) {
    const m = moves[i];
    const mover = m.fenBefore.split(' ')[1];
    const mine = userSide === 'both' || mover === userSide;
    if (!mine) { prev = { cls: m.cls || null, captured: m.captured, to: m.to }; continue; }
    let r;
    if (m.cls && m.best !== undefined) r = { cls: m.cls, loss: m.loss ?? 0, bestUci: m.best };
    else {
      const [b, a] = await Promise.all([get(m.fenBefore), get(m.fenAfter)]);
      r = classifyMove({ fenBefore: m.fenBefore, uci: m.uci, before: b, afterEv: a.lines[0], prev, fenAfter: m.fenAfter, ply: i });
      m.cls = r.cls; m.best = r.bestUci; m.loss = r.loss;
    }
    counts[r.cls] = (counts[r.cls] || 0) + 1;
    if (r.cls !== 'book' && r.cls !== 'forced') losses.push(r.loss || 0);
    if (['mistake', 'blunder', 'miss'].includes(r.cls) && r.bestUci) {
      phases[phaseOf(m.fenBefore)]++;
      found.push({ fen: m.fenBefore, played: m.uci, playedSan: m.san, best: r.bestUci, cls: r.cls });
    }
    prev = { cls: r.cls, captured: m.captured, to: m.to };
  }
  return { counts, acc: gameAccuracy(losses), mistakes: found, phases };
}

export function addMistakes(list, meta) {
  const st = store();
  st.mistakes ||= [];
  for (const m of list) {
    if (st.mistakes.some((x) => x.fen === m.fen)) continue;
    st.mistakes.push({ id: Math.random().toString(36).slice(2, 9), ...m, ...meta, date: Date.now(), solved: 0, tries: 0, mastered: false });
  }
  st.mistakes = st.mistakes.slice(-400);
  save();
}

const LABEL = { mistake: 'un error', blunder: 'un blunder', miss: 'una oportunidad perdida' };

export function renderMistakes(view) {
  const st = store();
  st.mistakes ||= [];
  const pending = () => st.mistakes.filter((m) => !m.mastered);
  view.innerHTML = '';
  const el = h(`<div class="layout">
    <div class="board-col"><div id="board"></div></div>
    <div class="side">
      <div class="page-head" style="margin:0"><img src="assets/img/bullseye.png" alt=""><div><h1>Mis errores</h1><div class="muted small">Las posiciones donde te equivocaste en tus partidas. Supera cada una dos veces para darla por aprendida.</div></div></div>
      <div class="card row" style="justify-content:space-around;text-align:center">
        <div><div class="prating" id="nPend">0</div><div class="small muted">pendientes</div></div>
        <div><div class="prating" id="nDone" style="color:var(--accent)">0</div><div class="small muted">superados</div></div>
      </div>
      <div class="card ltext" id="text"></div>
      <div class="status hidden" id="status"></div>
      <div class="row">
        <button class="btn" id="hint"><img src="assets/img/light_bulb.png" alt="">Pista</button>
        <button class="btn" id="retry">↺ Reintentar</button>
        <button class="btn" id="sol">Ver solución</button>
        <button class="btn primary" id="next">Siguiente ▶</button>
      </div>
      <div><h3 style="margin-top:8px">Últimos errores</h3><div class="grid openings" id="recent" style="grid-template-columns:repeat(auto-fill,minmax(96px,1fr))"></div></div>
    </div></div>`);
  view.appendChild(el);
  const $ = (s) => el.querySelector(s);
  const board = new Board($('#board'));
  let cur = null;
  const status = (t, k = '') => { const s = $('#status'); s.className = 'status ' + k + (t ? '' : ' hidden'); s.innerHTML = t || ''; };
  const counts = () => { $('#nPend').textContent = pending().length; $('#nDone').textContent = st.mistakes.length - pending().length; };
  const recent = () => {
    $('#recent').innerHTML = st.mistakes.slice(-12).reverse().map((m) => `<div class="card op" data-id="${m.id}" style="padding:6px">${miniBoard(m.fen, m.fen.split(' ')[1] === 'w' ? 'white' : 'black')}<span class="tag ${m.mastered ? 'ok' : ''}">${m.mastered ? '✔' : CLS[m.cls]?.sym || '?'}</span></div>`).join('') || '<div class="muted small">Todavía no hay errores guardados. Juega contra los bots y aparecerán aquí.</div>';
    $('#recent').querySelectorAll('.op').forEach((c) => (c.onclick = () => load(st.mistakes.find((x) => x.id === c.dataset.id))));
  };

  const load = (m) => {
    counts(); recent();
    if (!m) {
      cur = null;
      board.set(new Chess(), {});
      $('#text').innerHTML = st.mistakes.length ? '¡No te quedan errores pendientes! Juega más partidas para encontrar nuevos.' : 'Cuando termines una partida contra un bot, la app analizará tus jugadas y guardará aquí tus errores y blunders.';
      ['#hint', '#retry', '#sol', '#next'].forEach((s) => $(s).classList.add('hidden'));
      status('');
      return;
    }
    ['#hint', '#sol', '#next'].forEach((s) => $(s).classList.remove('hidden'));
    $('#retry').classList.add('hidden');
    const chess = new Chess(m.fen);
    const color = chess.turn() === 'w' ? 'white' : 'black';
    cur = { m, chess, color, done: false, before: engines.ana.analyse(m.fen, { depth: 14, multipv: 2 }) };
    board.setOrientation(color);
    board.set(chess, { movable: color });
    board.arrows([{ orig: m.played.slice(0, 2), dest: m.played.slice(2, 4), brush: 'red' }]);
    $('#text').innerHTML = `${m.bot ? `En tu partida contra <b>${esc(m.bot)}</b> j` : 'J'}ugaste <b>${esc(sanEs(m.playedSan))}</b> (flecha roja), que fue ${LABEL[m.cls] || 'un error'}.<br>Juegan <b>${color === 'white' ? 'blancas' : 'negras'}</b>: encuentra una jugada mejor.`;
    status(m.solved ? `Superado ${m.solved} de 2 veces.` : '');
  };

  board.onMove = async (from, to, promo) => {
    const c = cur;
    if (!c || c.done) return;
    const fenBefore = c.chess.fen();
    let mv;
    try { mv = c.chess.move({ from, to, promotion: promo }); } catch { board.set(c.chess, { movable: c.color }); return; }
    moveSound(mv, c.chess);
    board.set(c.chess, { lastMove: [mv.from, mv.to] });
    status('Valorando…');
    const uci = mv.from + mv.to + (mv.promotion || '');
    const before = await c.before;
    const t = terminalEval(c.chess);
    const after = t ? { lines: [t] } : await engines.ana.analyse(c.chess.fen(), { depth: 12 });
    if (cur !== c) return;
    const r = classifyMove({ fenBefore, uci, before, afterEv: after.lines[0], fenAfter: c.chess.fen(), ply: 40 });
    c.m.tries++;
    const ok = ['brilliant', 'great', 'best', 'excellent', 'good'].includes(r.cls) && uci !== c.m.played;
    if (ok) {
      c.done = true;
      c.m.solved++;
      if (c.m.solved >= 2) c.m.mastered = true;
      save(); sound('ok');
      status(`✔ ${CLS[r.cls].name}: ${esc(sanEs(mv.san))}. ${c.m.mastered ? '¡Error superado definitivamente!' : 'Te lo volveré a preguntar otra vez.'}`, 'ok');
      counts(); recent();
    } else {
      save(); sound('bad');
      status(`✖ ${esc(sanEs(mv.san))} ${uci === c.m.played ? 'es la misma jugada de la partida' : 'tampoco es buena (' + CLS[r.cls].name.toLowerCase() + ')'}. Inténtalo otra vez.`, 'bad');
      await sleep(1100);
      if (cur !== c) return;
      c.chess.load(fenBefore);
      board.set(c.chess, { movable: c.color });
    }
  };
  $('#hint').onclick = () => { if (cur) board.arrows([{ orig: cur.m.best.slice(0, 2), brush: 'paleBlue' }]); };
  $('#sol').onclick = async () => {
    if (!cur) return;
    const before = await cur.before;
    const l = before.lines[0];
    board.arrows([{ orig: l.move.slice(0, 2), dest: l.move.slice(2, 4), brush: 'green' }]);
    status(`La mejor era <b>${esc(sanEs(uciToSan(cur.m.fen, l.move)))}</b>. Línea: ${esc(pvToSan(cur.m.fen, l.pv, 6))}`);
    cur.done = true;
  };
  $('#next').onclick = () => { const p = pending().filter((x) => x !== cur?.m); load(p[Math.floor(Math.random() * p.length)] || (cur && !cur.m.mastered ? cur.m : null)); };
  const p = pending();
  load(p[Math.floor(Math.random() * p.length)]);
}
