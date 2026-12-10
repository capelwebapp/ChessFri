import { Chess } from '../lib/chess.js';
import { Board, EvalBar } from './board.js';
import { engines } from './engine.js';
import { classifyMove, terminalEval, CLS, CLS_ORDER, explain, openingOf, whiteWin, fmtEval, gameAccuracy, perfFromAccuracy } from './classify.js';
import { renderMoves, renderGraph } from './common.js';
import { store, h, esc, uciToMove, uciToSan, pvToSan, moveSound, modal, sanEs } from './util.js';

// Estado del tablero de análisis (se conserva al cambiar de pestaña)
let A = null;

function fromPgnOrFen(text) {
  const t = text.trim();
  const c = new Chess();
  if (/^[rnbqkpRNBQKP1-8\/]+ [wb] /.test(t)) { c.load(t); return { startFen: c.fen(), moves: [], headers: {} }; }
  c.loadPgn(t);
  const hist = c.history({ verbose: true });
  const headers = c.getHeaders ? c.getHeaders() : c.header();
  const start = new Chess(headers.FEN || undefined);
  const startFen = start.fen();
  const moves = hist.map((m) => ({ uci: m.from + m.to + (m.promotion || ''), san: m.san, fenBefore: m.before, fenAfter: m.after, captured: m.captured, to: m.to }));
  return { startFen, moves, headers };
}

function newState(src, meta = {}) {
  return { startFen: src.startFen, moves: src.moves, idx: src.moves.length ? src.moves.length - 1 : -1, headers: src.headers || {}, meta, review: null, main: null, engineOn: false, orientation: meta.userColor || 'white' };
}

// Abre una posición (y jugadas opcionales) en el tablero de análisis
export function loadIntoAnalysis(startFen, ucis = [], title = '') {
  const c = new Chess(startFen);
  const moves = [];
  for (const u of ucis) {
    const fenBefore = c.fen();
    const mv = c.move(uciToMove(u));
    moves.push({ uci: u, san: mv.san, fenBefore, fenAfter: c.fen(), captured: mv.captured, to: mv.to });
  }
  A = newState({ startFen, moves, headers: {} }, { title });
  A.orientation = startFen.split(' ')[1] === 'w' ? 'white' : 'black';
  A.idx = -1;
  location.hash = '#/analisis';
}

export function renderAnalysis(view, param) {
  if (param) {
    const g = store().games.find((x) => x.id === param);
    if (g && (!A || A.meta.gameId !== g.id)) {
      A = newState(fromPgnOrFen(g.pgn), { gameId: g.id, userColor: g.userColor, title: `vs ${g.bot} (${g.elo})`, autoReview: true });
      A.idx = -1;
    }
  }
  if (!A) A = newState({ startFen: new Chess().fen(), moves: [] });
  draw(view);
}

function posFen(i) { return i < 0 ? A.startFen : A.moves[i].fenAfter; }

function draw(view) {
  view.innerHTML = '';
  const el = h(`<div class="layout">
    <div class="board-col"><div class="board-row"><div id="evalbar"></div><div id="board"></div></div></div>
    <div class="side">
      <div class="card">
        <div class="row" style="justify-content:space-between"><b id="title">Tablero de análisis</b>
          <label class="chk small"><input type="checkbox" id="eng"> Motor</label></div>
        <div class="small muted" id="opening"></div>
        <div class="lines" id="lines"></div>
      </div>
      <div class="card hidden" id="variant"><div class="row" style="justify-content:space-between"><span class="small">Estás explorando una variante.</span><button class="btn sm" id="back">Volver a la partida</button></div></div>
      <div class="card" id="reviewBox"></div>
      <div class="card feedback hidden" id="fb"></div>
      <svg class="graph hidden" id="graph"></svg>
      <div class="moves" id="moves"></div>
      <div class="row">
        <button class="btn" id="first">⏮</button><button class="btn" id="prev">◀</button><button class="btn" id="next">▶</button><button class="btn" id="last">⏭</button>
        <button class="btn" id="flip">⇅</button>
        <button class="btn" id="load">Cargar PGN/FEN</button>
        <button class="btn" id="copy">Copiar PGN</button>
        <button class="btn" id="reset">Nuevo tablero</button>
      </div>
    </div></div>`);
  view.appendChild(el);
  const $ = (s) => el.querySelector(s);
  const board = new Board($('#board'), { orientation: A.orientation });
  const bar = new EvalBar($('#evalbar'));
  $('#evalbar').style.height = getComputedStyle($('#board')).height;
  new ResizeObserver(() => ($('#evalbar').style.height = $('#board').offsetHeight + 'px')).observe($('#board'));
  if (A.meta.title) $('#title').textContent = A.meta.title;
  $('#eng').checked = A.engineOn;
  let engTok = 0;

  const chessAt = (i) => new Chess(posFen(i));

  const startEngine = () => {
    const tok = ++engTok;
    engines.ana.stop();
    if (!A.engineOn || A.reviewing) { $('#lines').innerHTML = ''; return; }
    const fen = posFen(A.idx);
    const c = new Chess(fen);
    const t = terminalEval(c);
    if (t) { $('#lines').innerHTML = `<div class="muted">${c.isCheckmate() ? 'Jaque mate' : 'Tablas'}</div>`; bar.set(t, board.orientation); return; }
    $('#lines').innerHTML = '<div class="muted">Calculando…</div>';
    engines.ana.analyse(fen, {
      depth: 20, multipv: 3,
      onUpdate: (lines) => {
        if (tok !== engTok) return;
        bar.set(lines[0], board.orientation);
        $('#lines').innerHTML = lines.map((l) => `<div><b>${fmtEval(l)}</b> ${esc(pvToSan(fen, l.pv, 10))}</div>`).join('') + `<div class="muted small">profundidad ${lines[0].depth}</div>`;
        board.arrows(lines.slice(0, 1).map((l) => ({ orig: l.move.slice(0, 2), dest: l.move.slice(2, 4), brush: 'paleBlue' })).concat(reviewArrows()));
      },
    });
  };

  const reviewArrows = () => {
    const r = A.review;
    if (!r || A.idx < 0 || !r.cls[A.idx]) return [];
    const res = r.cls[A.idx];
    if (['inaccuracy', 'mistake', 'miss', 'blunder', 'good'].includes(res.cls) && res.bestUci) {
      return [{ orig: res.bestUci.slice(0, 2), dest: res.bestUci.slice(2, 4), brush: 'green' }];
    }
    return [];
  };

  const refresh = () => {
    const c = chessAt(A.idx);
    const m = A.moves[A.idx];
    board.set(c, { movable: c.isGameOver() ? null : (c.turn() === 'w' ? 'white' : 'black'), lastMove: m ? [m.uci.slice(0, 2), m.uci.slice(2, 4)] : null });
    const r = A.review;
    renderMoves($('#moves'), A.moves.map((mv, i) => ({ san: mv.san, cls: r?.cls[i]?.cls })), A.idx, (i) => go(i), A.startFen.split(' ')[1], +A.startFen.split(' ')[5] || 1);
    // apertura
    let op = null;
    for (let i = A.idx; i >= -1 && !op; i--) { const o = openingOf(posFen(i)); if (o) op = o; }
    $('#opening').textContent = op ? `${op[0]} · ${op[1]}` : '';
    // feedback de revisión
    const fb = $('#fb');
    if (r && A.idx >= 0 && r.cls[A.idx]) {
      const res = r.cls[A.idx];
      const bestSan = res.bestUci ? uciToSan(m.fenBefore, res.bestUci) : null;
      board.showBadge(m.uci.slice(2, 4), res.cls);
      const ev = r.ana[A.idx + 1]?.lines[0];
      fb.classList.remove('hidden');
      fb.innerHTML = `<span class="cls-icon c-${res.cls}">${CLS[res.cls].sym}</span>
        <div style="flex:1"><div class="row" style="justify-content:space-between"><span class="ftitle t-${res.cls}">${CLS[res.cls].name}</span><b class="small">${fmtEval(ev)}</b></div>
        <div class="small">${esc(explain(res, sanEs(m.san), sanEs(bestSan)))}</div>
        ${['inaccuracy', 'mistake', 'miss', 'blunder', 'good', 'excellent'].includes(res.cls) && res.bestPv?.length ? `<div class="small muted" style="margin-top:4px">Línea buena: ${esc(pvToSan(m.fenBefore, res.bestPv, 6))}</div>` : ''}</div>`;
      bar.set(ev, board.orientation);
      board.arrows(reviewArrows());
      renderGraph($('#graph'), r.wins, A.idx + 1, r.marks, (i) => go(i - 1));
    } else {
      fb.classList.add('hidden');
      if (r && r.ana[A.idx + 1]) bar.set(r.ana[A.idx + 1].lines[0], board.orientation);
      if (r) renderGraph($('#graph'), r.wins, A.idx + 1, r.marks, (i) => go(i - 1));
    }
    $('#variant').classList.toggle('hidden', !A.main);
    startEngine();
  };

  const go = (i) => { A.idx = Math.max(-1, Math.min(A.moves.length - 1, i)); refresh(); };

  board.onMove = (from, to, promo) => {
    const fen = posFen(A.idx);
    const c = new Chess(fen);
    let mv;
    try { mv = c.move({ from, to, promotion: promo }); } catch { refresh(); return; }
    const uci = mv.from + mv.to + (mv.promotion || '');
    moveSound(mv, c);
    const next = A.moves[A.idx + 1];
    if (next && next.uci === uci) { go(A.idx + 1); return; }
    // nueva variante: guarda la partida original si estaba revisada
    if (next && A.review && !A.main) A.main = { moves: A.moves, review: A.review, idx: A.idx };
    const keep = A.moves.slice(0, A.idx + 1);
    A.moves = [...keep, { uci, san: mv.san, fenBefore: fen, fenAfter: c.fen(), captured: mv.captured, to: mv.to }];
    if (A.review) {
      A.review = { ...A.review, cls: A.review.cls.slice(0, A.idx + 1), ana: A.review.ana.slice(0, A.idx + 2), wins: A.review.wins.slice(0, A.idx + 2), marks: A.review.marks.filter((k) => k.i <= A.idx + 1) };
    }
    A.idx++;
    refresh();
  };

  // ----- Revisión completa de la partida -----
  const reviewBox = $('#reviewBox');
  const paintReviewBox = () => {
    const r = A.review;
    if (A.reviewing) return;
    if (!A.moves.length) { reviewBox.innerHTML = '<div class="small muted">Mueve piezas, carga un PGN o revisa una partida desde el Historial.</div>'; return; }
    if (!r || r.cls.length < A.moves.length) {
      reviewBox.innerHTML = `<div class="row" style="justify-content:space-between"><div><b>Revisión de partida</b><div class="small muted">Clasifica cada jugada: genial, mejor, imprecisión, blunder…</div></div>
        <div class="row"><select id="depth" class="btn sm"><option value="11">Rápida</option><option value="14" selected>Normal</option><option value="17">Profunda</option></select><button class="btn primary" id="runReview">Revisar</button></div></div>`;
      reviewBox.querySelector('#runReview').onclick = () => runReview(+reviewBox.querySelector('#depth').value);
      $('#graph').classList.add('hidden');
      return;
    }
    $('#graph').classList.remove('hidden');
    const side = (col) => {
      const cnt = {}; const losses = [];
      r.cls.forEach((c, i) => { const mover = A.moves[i].fenBefore.split(' ')[1]; if (mover === col) { cnt[c.cls] = (cnt[c.cls] || 0) + 1; if (c.cls !== 'book' && c.cls !== 'forced') losses.push(c.loss); } });
      const acc = gameAccuracy(losses);
      return { cnt, acc, perf: perfFromAccuracy(acc) };
    };
    const w = side('w'), b = side('b');
    const hd = Object.fromEntries(Object.entries(A.headers || {}).filter(([, v]) => v && v !== '?'));
    reviewBox.innerHTML = `<div class="row" style="justify-content:space-around;text-align:center">
        <div><div class="small muted">${esc(hd.White || 'Blancas')}</div><div class="acc">${w.acc != null ? w.acc.toFixed(1) : '–'}</div><div class="small muted">precisión</div></div>
        <div><div class="small muted">${esc(hd.Black || 'Negras')}</div><div class="acc">${b.acc != null ? b.acc.toFixed(1) : '–'}</div><div class="small muted">precisión</div></div></div>
      <table class="summary" style="width:100%;margin-top:8px">${CLS_ORDER.filter((k) => w.cnt[k] || b.cnt[k]).map((k) => `<tr><td><span class="cls-icon c-${k}" style="width:18px;height:18px;font-size:9px">${CLS[k].sym}</span> <span class="t-${k}">${CLS[k].name}</span></td><td>${w.cnt[k] || 0}</td><td>${b.cnt[k] || 0}</td></tr>`).join('')}
      <tr><td class="small muted">Rendimiento aprox.</td><td class="small"><b>${w.perf ?? '–'}</b></td><td class="small"><b>${b.perf ?? '–'}</b></td></tr></table>
      <div class="small muted" style="margin-top:6px">Pulsa una jugada o usa ← → para recorrer la revisión.</div>`;
  };

  const runReview = async (depth = 14) => {
    A.reviewing = true; engTok++; engines.ana.stop();
    const n = A.moves.length;
    reviewBox.innerHTML = `<b>Revisando partida…</b><div class="progress" style="margin-top:8px"><div id="pg"></div></div><div class="small muted" id="pgt" style="margin-top:4px"></div>`;
    const moves = A.moves;
    const ana = [];
    for (let i = -1; i < n; i++) {
      if (A.moves !== moves) return; // se cambió de partida
      const fen = i < 0 ? A.startFen : moves[i].fenAfter;
      const t = terminalEval(new Chess(fen));
      ana.push(t ? { lines: [t] } : await engines.ana.analyse(fen, { depth, multipv: 2 }));
      const p = ((i + 2) / (n + 1)) * 100;
      const pg = reviewBox.querySelector('#pg'); if (pg) pg.style.width = p + '%';
      const pt = reviewBox.querySelector('#pgt'); if (pt) pt.textContent = `Posición ${i + 2} de ${n + 1}`;
    }
    const cls = [];
    for (let i = 0; i < n; i++) {
      const m = moves[i];
      const prev = i > 0 ? { ...cls[i - 1], captured: moves[i - 1].captured, to: moves[i - 1].to } : null;
      cls.push(classifyMove({ fenBefore: m.fenBefore, uci: m.uci, before: ana[i], afterEv: ana[i + 1].lines[0], prev, fenAfter: m.fenAfter, ply: i }));
    }
    const wins = ana.map((a) => whiteWin(a.lines[0]));
    const marks = cls.map((c, i) => ({ i: i + 1, cls: c.cls })).filter((k) => ['brilliant', 'great', 'mistake', 'miss', 'blunder'].includes(k.cls));
    A.review = { ana, cls, wins, marks };
    A.reviewing = false;
    paintReviewBox();
    go(A.idx < 0 ? 0 : A.idx);
  };

  $('#first').onclick = () => go(-1);
  $('#prev').onclick = () => go(A.idx - 1);
  $('#next').onclick = () => go(A.idx + 1);
  $('#last').onclick = () => go(A.moves.length - 1);
  $('#flip').onclick = () => { board.flip(); A.orientation = board.orientation; refresh(); };
  $('#eng').onchange = () => { A.engineOn = $('#eng').checked; if (!A.engineOn) { engTok++; engines.ana.stop(); board.arrows(reviewArrows()); } startEngine(); };
  $('#back').onclick = () => { Object.assign(A, { moves: A.main.moves, review: A.main.review, idx: A.main.idx, main: null }); paintReviewBox(); refresh(); };
  $('#reset').onclick = () => { A = newState({ startFen: new Chess().fen(), moves: [] }); draw(view); };
  $('#copy').onclick = () => {
    const c = new Chess(A.startFen);
    for (const [k, v] of Object.entries(A.headers || {})) if (v) c.header(k, v);
    for (const m of A.moves) c.move(uciToMove(m.uci));
    navigator.clipboard?.writeText(c.pgn());
    $('#copy').textContent = '¡Copiado!'; setTimeout(() => ($('#copy').textContent = 'Copiar PGN'), 1200);
  };
  $('#load').onclick = () => modal(`<h3>Cargar partida o posición</h3><p class="small muted">Pega un PGN completo o una posición FEN.</p><textarea id="ta" rows="8"></textarea>
      <div class="row" style="margin-top:10px"><button class="btn primary" id="ok">Cargar</button><span class="small" id="err" style="color:var(--c-blunder)"></span></div>`,
  (box, close) => {
    box.querySelector('#ok').onclick = () => {
      try {
        const src = fromPgnOrFen(box.querySelector('#ta').value);
        A = newState(src, { title: src.headers.White && src.headers.White !== '?' ? `${src.headers.White} – ${src.headers.Black}` : '' });
        A.idx = -1; close(); draw(view);
      } catch (e) { box.querySelector('#err').textContent = 'No se ha podido leer: revisa el texto.'; }
    };
  });

  view.onkeydown = null;
  document.onkeydown = (e) => {
    if (!document.body.contains(el) || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'INPUT') return;
    if (e.key === 'ArrowLeft') { go(A.idx - 1); e.preventDefault(); }
    if (e.key === 'ArrowRight') { go(A.idx + 1); e.preventDefault(); }
    if (e.key === 'Home') go(-1);
    if (e.key === 'End') go(A.moves.length - 1);
  };

  paintReviewBox();
  refresh();
  if (A.meta.autoReview && !A.review) { A.meta.autoReview = false; runReview(14); }
}
