import { Chess } from '../lib/chess.js';
import { Board } from './board.js';
import { OPENINGS100, OPENING_CATS } from './openings-data.js';
import { miniBoard } from './appearance.js';
import { renderMoves } from './common.js';
import { startFromPosition } from './play.js';
import { loadIntoAnalysis } from './analysis.js';
import { store, save, h, esc, uciToMove, moveSound, sound, sleep, sanEs } from './util.js';

const F = { cat: 'all', q: '', side: 'all' };

function lineOf(o) {
  const c = new Chess();
  c.loadPgn(o.moves);
  const hist = c.history({ verbose: true });
  return { hist, fen: c.fen() };
}
// Notación española para mostrar (C, A, T, D, R)
export { sanEs };

export function renderOpenings(view, param) {
  const o = param && OPENINGS100.find((x) => x.id === param);
  if (o) return renderOpening(view, o);
  const st = store();
  st.openings ||= {};
  view.innerHTML = '';
  const el = h(`<div>
    <div class="page-head"><img src="assets/img/books.png" alt=""><div><h1>Aperturas</h1><div class="muted">Las ${OPENINGS100.length} aperturas más famosas: idea, jugadas y práctica guiada.</div></div></div>
    <div class="card" style="margin-bottom:16px;display:flex;flex-direction:column;gap:10px">
      <input class="txt" id="q" placeholder="Buscar por nombre o código ECO (p. ej. «siciliana», «C50»)…">
      <div class="chips" id="cats"></div>
      <div class="chips" id="sides"></div>
    </div>
    <div class="grid openings" id="list"></div></div>`);
  view.appendChild(el);
  const $ = (s) => el.querySelector(s);
  const cats = { all: 'Todas', ...OPENING_CATS };
  $('#cats').innerHTML = Object.entries(cats).map(([k, v]) => `<button class="chip ${F.cat === k ? 'on' : ''}" data-k="${k}">${v}</button>`).join('');
  $('#sides').innerHTML = [['all', 'Ambos colores'], ['w', 'Para blancas'], ['b', 'Para negras'], ['done', 'Practicadas']].map(([k, v]) => `<button class="chip ${F.side === k ? 'on' : ''}" data-s="${k}">${v}</button>`).join('');
  const paint = () => {
    const q = F.q.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
    const list = OPENINGS100.filter((x) => (F.cat === 'all' || x.cat === F.cat)
      && (F.side === 'all' || (F.side === 'done' ? st.openings[x.id]?.ok : x.side === F.side))
      && (!q || (x.name + ' ' + x.eco).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').includes(q)));
    $('#list').innerHTML = list.map((x) => {
      const p = st.openings[x.id];
      return `<div class="card op" data-id="${x.id}">${miniBoard(lineOf(x).fen, x.side === 'b' ? 'black' : 'white')}
        <div class="nm">${esc(x.name)}</div>
        <div class="row" style="justify-content:space-between"><span class="eco">${x.eco} · ${x.side === 'w' ? 'Blancas' : 'Negras'}</span>${p?.ok ? `<span class="tag ok">✔ ${p.ok}</span>` : ''}</div></div>`;
    }).join('') || '<div class="muted">No hay resultados.</div>';
    $('#list').querySelectorAll('.op').forEach((c) => (c.onclick = () => (location.hash = `#/aperturas/${c.dataset.id}`)));
  };
  $('#q').value = F.q;
  $('#q').oninput = () => { F.q = $('#q').value; paint(); };
  $('#cats').querySelectorAll('.chip').forEach((c) => (c.onclick = () => { F.cat = c.dataset.k; $('#cats').querySelectorAll('.chip').forEach((x) => x.classList.toggle('on', x === c)); paint(); }));
  $('#sides').querySelectorAll('.chip').forEach((c) => (c.onclick = () => { F.side = c.dataset.s; $('#sides').querySelectorAll('.chip').forEach((x) => x.classList.toggle('on', x === c)); paint(); }));
  paint();
}

function renderOpening(view, o) {
  const st = store();
  st.openings ||= {};
  const { hist, fen: finalFen } = lineOf(o);
  const color = o.side === 'b' ? 'black' : 'white';
  view.innerHTML = '';
  const el = h(`<div class="layout">
    <div class="board-col"><div id="board"></div></div>
    <div class="side">
      <div><a href="#/aperturas" class="small muted">← Aperturas</a>
        <h1 style="margin-top:6px">${esc(o.name)}</h1>
        <div class="row"><span class="tag">${o.eco}</span><span class="tag">${esc(OPENING_CATS[o.cat])}</span><span class="tag">Juegan ${o.side === 'w' ? 'blancas' : 'negras'}</span></div></div>
      <div class="card ltext"><p style="margin-top:0">${esc(o.desc)}</p><ul style="margin:6px 0 0;padding-left:20px">${o.ideas.map((i) => `<li>${esc(i)}</li>`).join('')}</ul></div>
      <div class="status hidden" id="status"></div>
      <div class="moves" id="moves" style="max-height:180px"></div>
      <div class="navbar"><button class="btn" id="first">⏮</button><button class="btn" id="prev">◀</button><button class="btn" id="next">▶</button><button class="btn" id="last">⏭</button></div>
      <div class="row">
        <button class="btn primary" id="practice">Practicar la línea</button>
        <button class="btn" id="vsbot">Jugar contra un bot desde aquí</button>
        <button class="btn" id="analyze">Analizar</button>
      </div>
      <div class="small muted" id="prog"></div>
    </div></div>`);
  view.appendChild(el);
  const $ = (s) => el.querySelector(s);
  const board = new Board($('#board'), { orientation: color });
  let idx = hist.length - 1;
  let practice = null;
  const status = (t, k = '') => { const s = $('#status'); s.className = 'status ' + k + (t ? '' : ' hidden'); s.innerHTML = t || ''; };
  const prog = () => { const p = st.openings[o.id]; $('#prog').textContent = p ? `Practicada ${p.tries} ${p.tries === 1 ? 'vez' : 'veces'} · ${p.ok} sin errores` : 'Aún no la has practicado.'; };

  const show = () => {
    const c = new Chess();
    for (let i = 0; i <= idx; i++) c.move(hist[i].san);
    const m = hist[idx];
    board.set(c, { lastMove: m ? [m.from, m.to] : null });
    renderMoves($('#moves'), hist.map((x) => ({ san: x.san })), idx, (i) => { if (!practice) { idx = i; show(); } });
  };
  const go = (i) => { if (practice) return; idx = Math.max(-1, Math.min(hist.length - 1, i)); show(); };
  $('#first').onclick = () => go(-1); $('#prev').onclick = () => go(idx - 1);
  $('#next').onclick = () => go(idx + 1); $('#last').onclick = () => go(hist.length - 1);
  document.onkeydown = (e) => {
    if (!document.body.contains(el) || practice) return;
    if (e.key === 'ArrowLeft') { go(idx - 1); e.preventDefault(); }
    if (e.key === 'ArrowRight') { go(idx + 1); e.preventDefault(); }
  };

  // Modo práctica: tú juegas tu bando, la app responde con la línea
  const startPractice = async () => {
    practice = { chess: new Chess(), k: 0, errors: 0, token: Math.random() };
    const p = practice;
    idx = -1;
    $('#practice').textContent = 'Reiniciar práctica';
    status(`Juega las jugadas de las <b>${o.side === 'w' ? 'blancas' : 'negras'}</b>. Yo respondo con la línea.`);
    board.set(p.chess, {});
    renderMoves($('#moves'), [], -1, null);
    await autoReply(p);
  };
  const userSide = o.side;
  const autoReply = async (p) => {
    while (p.k < hist.length && hist[p.k].color !== userSide) {
      await sleep(450);
      if (practice !== p) return;
      const mv = p.chess.move(hist[p.k].san);
      moveSound(mv, p.chess);
      p.k++;
      board.set(p.chess, { lastMove: [mv.from, mv.to] });
      renderMoves($('#moves'), hist.slice(0, p.k).map((x) => ({ san: x.san })), p.k - 1, null);
    }
    if (p.k >= hist.length) return finish(p);
    board.set(p.chess, { movable: color, lastMove: p.k ? [hist[p.k - 1].from, hist[p.k - 1].to] : null });
  };
  const finish = (p) => {
    const rec = (st.openings[o.id] ||= { tries: 0, ok: 0 });
    rec.tries++; if (!p.errors) rec.ok++;
    save();
    sound('ok');
    status(p.errors ? `✔ Línea completada con ${p.errors} ${p.errors === 1 ? 'error' : 'errores'}. ¡Repite hasta hacerla perfecta!` : '✔ ¡Línea perfecta! Ya puedes jugarla contra un bot.', 'ok');
    practice = null; idx = hist.length - 1; prog();
    $('#practice').textContent = 'Practicar otra vez';
  };
  board.onMove = async (from, to, promo) => {
    const p = practice;
    if (!p) { show(); return; }
    const exp = hist[p.k];
    if (from === exp.from && to === exp.to) {
      const mv = p.chess.move(exp.san);
      moveSound(mv, p.chess);
      p.k++;
      board.set(p.chess, { lastMove: [mv.from, mv.to] });
      renderMoves($('#moves'), hist.slice(0, p.k).map((x) => ({ san: x.san })), p.k - 1, null);
      status('✔ Correcto', 'ok');
      await autoReply(p);
    } else {
      p.errors++;
      sound('bad');
      status(`✖ En esta línea se juega <b>${esc(sanEs(exp.san))}</b>. Inténtalo.`, 'bad');
      board.set(p.chess, { movable: color, lastMove: p.k ? [hist[p.k - 1].from, hist[p.k - 1].to] : null });
      board.arrows([{ orig: exp.from, dest: exp.to, brush: 'paleGreen' }]);
    }
  };
  $('#practice').onclick = startPractice;
  $('#vsbot').onclick = () => startFromPosition(finalFen, o.name, color);
  $('#analyze').onclick = () => loadIntoAnalysis(new Chess().fen(), hist.map((x) => x.from + x.to + (x.promotion || '')), o.name);
  show(); prog();
}
