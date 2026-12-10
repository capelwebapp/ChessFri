import { Chess } from '../lib/chess.js';
import { Board } from './board.js';
import { engines } from './engine.js';
import { LESSONS } from './lessons-data.js';
import { MIDGAME, ENDGAME, COURSES } from './courses-data.js';
import { classifyMove, terminalEval, CLS } from './classify.js';
import { startFromPosition } from './play.js';
import { store, save, h, esc, uciToMove, uciToSan, moveSound, sound, sleep, sanEs } from './util.js';

const DATA = { fundamentos: LESSONS, mediojuego: MIDGAME, finales: ENDGAME };
const progKey = (course, id) => (course === 'fundamentos' ? id : `${course}:${id}`);
export function courseProgress(course) {
  const st = store();
  const ls = DATA[course];
  return { done: ls.filter((l) => st.lessons[progKey(course, l.id)]?.done).length, total: ls.length, next: ls.find((l) => !st.lessons[progKey(course, l.id)]?.done) };
}

export function renderCourse(view, course, param) {
  const lessons = DATA[course];
  const L = param && lessons.find((l) => l.id === param);
  if (L) return renderLesson(view, course, L);
  const st = store();
  const C = COURSES[course];
  const pr = courseProgress(course);
  view.innerHTML = '';
  const el = h(`<div>
    <div class="page-head"><img src="assets/img/${C.icon}.png" alt=""><div><h1>${esc(C.title)}</h1><div class="muted">${esc(C.desc)}</div></div></div>
    <div class="card coach" style="margin-bottom:16px"><img src="assets/img/${C.coach.img}.png" alt=""><div style="flex:1">
      <b>${esc(C.coach.name)}</b><div class="small muted">${pr.done ? `Llevas ${pr.done} de ${pr.total} lecciones. ` : ''}${pr.next ? `Te recomiendo seguir con «${esc(pr.next.title)}».` : '¡Has terminado el curso! Repasa cuando quieras.'}</div>
      <div class="pbar" style="margin-top:8px"><div style="width:${(pr.done / pr.total) * 100}%"></div></div></div></div>
    <div class="grid lessons" id="ls"></div></div>`);
  view.appendChild(el);
  for (const l of lessons) {
    const prog = st.lessons[progKey(course, l.id)] || { done: false, step: 0 };
    const c = h(`<div class="card lesson"><div class="top"><img src="assets/img/${l.icon || C.icon}.png" alt=""><div><div class="lvl">${esc(l.level)}</div><h3 style="margin:0">${prog.done ? '✔ ' : ''}${esc(l.title)}</h3></div></div>
      <div class="small muted">${esc(l.desc)}</div>
      <div class="dots" style="margin-top:4px">${l.steps.map((_, i) => `<i class="${prog.done || i < prog.step ? 'on' : ''}"></i>`).join('')}</div></div>`);
    c.onclick = () => (location.hash = `#/${course}/${l.id}`);
    el.querySelector('#ls').appendChild(c);
  }
}

// Problema de la base de datos elegido de forma estable para cada paso
function puzzleFor(step, seed) {
  const all = window.PUZZLES.filter((p) => step.themes.every((t) => p[4].split(' ').includes(t)) && p[3] >= (step.min || 0) && p[3] <= (step.max || 9999));
  if (!all.length) return null;
  let hsh = 0; for (const ch of seed) hsh = (hsh * 31 + ch.charCodeAt(0)) >>> 0;
  return all[hsh % all.length];
}

function renderLesson(view, course, L) {
  const st = store();
  const C = COURSES[course];
  const key = progKey(course, L.id);
  const prog = (st.lessons[key] ||= { done: false, step: 0 });
  let idx = prog.done ? 0 : Math.min(prog.step, L.steps.length - 1);
  view.innerHTML = '';
  const el = h(`<div class="layout">
    <div class="board-col"><div id="board"></div></div>
    <div class="side">
      <div><a href="#/${course}" class="small muted">← ${esc(C.title)}</a><h1 style="margin-top:6px">${esc(L.title)}</h1><div class="dots" id="dots"></div></div>
      <div class="card coach"><img src="assets/img/${C.coach.img}.png" alt=""><div class="ltext" id="text" style="flex:1"></div></div>
      <div class="status hidden" id="status"></div>
      <div class="row">
        <button class="btn" id="prev">◀ Anterior</button>
        <button class="btn" id="hint"><img src="assets/img/light_bulb.png" alt="">Pista</button>
        <button class="btn" id="retry">↺ Reintentar</button>
        <button class="btn primary" id="next">Siguiente ▶</button>
      </div>
      <button class="btn hidden" id="practice">♟ Jugar esta posición contra un bot</button>
    </div></div>`);
  view.appendChild(el);
  const $ = (s) => el.querySelector(s);
  const board = new Board($('#board'));
  let S = null;

  const status = (t, k = '') => { const s = $('#status'); s.className = 'status ' + k + (t ? '' : ' hidden'); s.innerHTML = t || ''; };

  const complete = (msg) => {
    S.done = true;
    sound('ok');
    prog.step = Math.max(prog.step, idx + 1);
    if (idx === L.steps.length - 1) prog.done = true;
    save();
    status(msg || (idx === L.steps.length - 1 ? '✔ ¡Lección completada!' : '✔ ¡Muy bien!'), 'ok');
    board.set(S.chess, { lastMove: S.lastMove });
    paintBtns();
  };

  const paintBtns = () => {
    const step = S.step;
    const skippable = (step.type === 'play' || step.type === 'puzzle' || step.type === 'best') && !S.done;
    $('#prev').disabled = idx === 0;
    $('#hint').classList.toggle('hidden', !['moves', 'best', 'puzzle'].includes(step.type) || S.done || (step.type === 'best' && !step.them));
    $('#retry').classList.toggle('hidden', step.type === 'info');
    $('#next').disabled = !(S.done || step.type === 'info' || skippable);
    $('#next').textContent = skippable ? 'Saltar ▶' : idx === L.steps.length - 1 ? 'Terminar ✔' : 'Siguiente ▶';
    $('#practice').classList.toggle('hidden', !step.practice);
    $('#dots').innerHTML = L.steps.map((_, i) => `<i class="${i < prog.step || prog.done ? 'on' : ''} ${i === idx ? 'cur' : ''}"></i>`).join('');
  };

  const show = async () => {
    const step = L.steps[idx];
    let fen = step.fen, text = step.text, puzzle = null;
    if (step.type === 'puzzle') {
      puzzle = puzzleFor(step, `${course}:${L.id}:${idx}`);
      if (!puzzle) { idx++; return show(); }
      fen = puzzle[1];
      text += `<div class="small muted" style="margin-top:6px">Problema real (base abierta de Lichess, puntuación ${puzzle[3]}).</div>`;
    }
    const chess = new Chess(fen);
    const S0 = { step, chess, k: 0, done: false, lastMove: null, token: Math.random(), puzzle };
    S = S0;
    let userColor = chess.turn() === 'w' ? 'white' : 'black';
    if (puzzle) userColor = userColor === 'white' ? 'black' : 'white';
    S.userColor = userColor;
    board.setOrientation(userColor);
    board.set(chess, { movable: step.type === 'info' || puzzle ? null : userColor });
    if (step.shapes) board.arrows(step.shapes);
    $('#text').innerHTML = text;
    status('');
    if (step.type === 'play') status(step.goal === 'hold' ? `Aguanta ${Math.ceil(step.plies / 2)} jugadas del motor sin perder.` : 'Juegas contra el motor. Tú mueves.');
    if (step.type === 'best') { S.before = engines.ana.analyse(fen, { depth: 14, multipv: 2 }); status('Piensa bien tu jugada: el motor la valorará.'); }
    paintBtns();
    if (puzzle) {
      await sleep(500);
      if (S !== S0) return;
      const mv = chess.move(uciToMove(puzzle[2].split(' ')[0]));
      moveSound(mv, chess);
      S.k = 1; S.moves = puzzle[2].split(' '); S.lastMove = [mv.from, mv.to];
      board.set(chess, { movable: userColor, lastMove: S.lastMove });
      status(`Juegan <b>${userColor === 'white' ? 'blancas' : 'negras'}</b>: encuentra la mejor jugada.`);
    }
  };

  const undoWrong = async (s, msg) => {
    sound('bad');
    status(msg, 'bad');
    board.set(s.chess, { lastMove: s.lastMove });
    await sleep(1100);
    if (S !== s) return;
    s.chess.undo(); s.lastMove = s.prevLast || null;
    board.set(s.chess, { movable: s.userColor, lastMove: s.lastMove });
  };

  board.onMove = async (from, to, promo) => {
    const s = S; const step = s.step;
    if (s.done || s.over || s.busy) return;
    let mv;
    s.prevLast = s.lastMove;
    try { mv = s.chess.move({ from, to, promotion: promo }); } catch { board.set(s.chess, { movable: s.userColor, lastMove: s.lastMove }); return; }
    const uci = mv.from + mv.to + (mv.promotion || '');
    moveSound(mv, s.chess);
    s.lastMove = [mv.from, mv.to];

    if (step.type === 'moves') {
      const ok = uci === step.solution[s.k] || (s.k === 0 && (step.accept || []).includes(uci));
      if (!ok) return undoWrong(s, `✖ ${esc(sanEs(mv.san))} no es lo que buscamos. Inténtalo otra vez.`);
      if (s.k === 0 && uci !== step.solution[0]) return complete();
      s.k++;
      if (s.k >= step.solution.length) return complete();
      board.set(s.chess, { lastMove: s.lastMove });
      status('✔ ¡Bien! Sigue…', 'ok');
      await sleep(500);
      if (S !== s) return;
      const rep = s.chess.move(uciToMove(step.solution[s.k]));
      moveSound(rep, s.chess);
      s.k++; s.lastMove = [rep.from, rep.to];
      board.set(s.chess, { movable: s.userColor, lastMove: s.lastMove });
      if (s.k >= step.solution.length) return complete();
      return;
    }
    if (step.type === 'mate' || step.type === 'check') {
      const ok = step.type === 'mate' ? s.chess.isCheckmate() : s.chess.inCheck();
      if (ok) return complete();
      return undoWrong(s, step.type === 'mate' ? `✖ ${esc(sanEs(mv.san))} no es mate. Prueba otra vez.` : `✖ ${esc(sanEs(mv.san))} no da jaque.`);
    }
    if (step.type === 'puzzle') {
      const exp = s.moves[s.k];
      const last = s.k === s.moves.length - 1;
      if (!(uci === exp || (last && s.chess.isCheckmate()))) return undoWrong(s, `✖ ${esc(sanEs(mv.san))} no es la solución. Inténtalo otra vez.`);
      s.k++;
      if (s.k >= s.moves.length) return complete('✔ ¡Problema resuelto!');
      board.set(s.chess, { lastMove: s.lastMove });
      status('✔ ¡Bien! Sigue…', 'ok');
      await sleep(400);
      if (S !== s) return;
      const rep = s.chess.move(uciToMove(s.moves[s.k]));
      moveSound(rep, s.chess);
      s.k++; s.lastMove = [rep.from, rep.to];
      board.set(s.chess, { movable: s.userColor, lastMove: s.lastMove });
      if (s.k >= s.moves.length) complete('✔ ¡Problema resuelto!');
      return;
    }
    if (step.type === 'best') {
      s.busy = true;
      board.set(s.chess, { lastMove: s.lastMove });
      status('Valorando tu jugada…');
      const before = await s.before;
      const t = terminalEval(s.chess);
      const after = t ? { lines: [t] } : await engines.ana.analyse(s.chess.fen(), { depth: 12 });
      s.busy = false;
      if (S !== s) return;
      const r = classifyMove({ fenBefore: step.fen, uci, before, afterEv: after.lines[0], fenAfter: s.chess.fen(), ply: 40 });
      const ok = ['brilliant', 'great', 'best', 'excellent', 'good', 'forced'].includes(r.cls);
      const bestSan = r.bestUci ? uciToSan(step.fen, r.bestUci) : '';
      if (ok) {
        const extra = step.them && step.them !== mv.san ? ` La idea temática era <b>${esc(sanEs(step.them))}</b>.` : '';
        return complete(`✔ <span class="t-${r.cls}">${CLS[r.cls].name}</span>: ${esc(sanEs(mv.san))}.${extra}${bestSan && bestSan !== mv.san && bestSan !== step.them ? ` El motor prefiere ${esc(sanEs(bestSan))}.` : ''}`);
      }
      return undoWrong(s, `✖ ${esc(sanEs(mv.san))} es <b>${CLS[r.cls].name.toLowerCase()}</b>. Piénsalo otra vez${step.them ? ' (usa la pista si te atascas)' : ''}.`);
    }
    if (step.type === 'play') {
      if (checkGoal(s)) return complete();
      if (s.chess.isGameOver()) return step.goal === 'hold' ? complete('✔ ¡Tablas conseguidas!') : failPlay(s);
      s.busy = true;
      board.set(s.chess, { lastMove: s.lastMove });
      const res = await engines.bot.analyse(s.chess.fen(), { depth: 12 });
      s.busy = false;
      if (S !== s) return;
      const rep = s.chess.move(uciToMove(res.bestmove));
      moveSound(rep, s.chess);
      s.lastMove = [rep.from, rep.to];
      s.engineMoves = (s.engineMoves || 0) + 1;
      if (step.goal === 'hold') {
        const lost = s.chess.isCheckmate() || s.chess.history({ verbose: true }).some((m) => m.promotion && m.color !== s.userColor[0]);
        if (lost) return failPlay(s, 'El rival ha conseguido coronar o dar mate.');
        if (s.chess.isDraw() || s.chess.isStalemate()) return complete('✔ ¡Tablas conseguidas!');
        if (s.engineMoves * 2 >= step.plies) return complete('✔ ¡Has aguantado! Defensa correcta.');
        status(`Aguanta… quedan ${Math.ceil((step.plies - s.engineMoves * 2) / 2)} jugadas.`);
      } else if (s.chess.isGameOver() || (step.goal === 'promote' && !hasPawn(s.chess, s.userColor))) return failPlay(s);
      board.set(s.chess, { movable: s.userColor, lastMove: s.lastMove });
    }
  };

  const hasPawn = (c, color) => c.board().flat().some((p) => p && p.type === 'p' && p.color === color[0]);
  const checkGoal = (s) => {
    const c = s.chess, g = s.step.goal;
    if (g === 'mate') return c.isCheckmate();
    if (g === 'promote') return c.history({ verbose: true }).some((m) => m.promotion && m.color === s.userColor[0]);
    if (g === 'capture-all') return !c.board().flat().some((p) => p && p.color !== s.userColor[0] && p.type !== 'k');
    return false;
  };
  const failPlay = (s, reason) => {
    s.over = true;
    sound('bad');
    const c = s.chess;
    const why = reason || (c.isStalemate() ? '¡Ahogado! Son tablas.' : c.isThreefoldRepetition() ? 'Triple repetición: tablas.' : c.isInsufficientMaterial() ? 'Material insuficiente: tablas.' : c.isDraw() ? 'Tablas.' : 'No se ha conseguido el objetivo.');
    status(`✖ ${why} Pulsa «Reintentar».`, 'bad');
    board.set(c, { lastMove: s.lastMove });
  };

  $('#hint').onclick = () => {
    const step = S.step;
    let m = null;
    if (step.type === 'moves') m = step.solution[S.k];
    if (step.type === 'puzzle' && S.moves) m = S.moves[S.k];
    if (step.type === 'best' && step.them) { try { const mv = new Chess(step.fen).move(step.them); m = mv.from + mv.to; } catch {} }
    if (m) board.arrows([{ orig: m.slice(0, 2), dest: step.type === 'puzzle' ? undefined : m.slice(2, 4), brush: 'paleBlue' }]);
  };
  $('#retry').onclick = () => show();
  $('#prev').onclick = () => { if (idx > 0) { idx--; show(); } };
  $('#practice').onclick = () => startFromPosition(S.step.fen, L.title);
  $('#next').onclick = () => {
    if (L.steps[idx].type === 'info') { prog.step = Math.max(prog.step, idx + 1); if (idx === L.steps.length - 1) prog.done = true; save(); }
    if (idx < L.steps.length - 1) { idx++; show(); } else location.hash = `#/${course}`;
  };
  show();
}
