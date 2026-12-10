import { Chess } from '../lib/chess.js';
import { Board } from './board.js';
import { BOARDS, PIECES, APP_THEMES, ACCENTS, look, setLook, boardThumb, pieceUrl, toggleAfri } from './appearance.js';
import { store, save, h, esc, modal, ask } from './util.js';

const PREVIEW = 'r1bqk2r/pppp1ppp/2n2n2/2b1p3/2B1P3/3P1N2/PPP2PPP/RNBQK2R w KQkq - 1 5';

export function renderSettings(view) {
  const st = store();
  view.innerHTML = '';
  const el = h(`<div class="layout">
    <div class="board-col"><div id="board"></div></div>
    <div class="side" style="max-width:560px">
      <div class="page-head" style="margin:0"><img src="assets/img/artist_palette.png" alt=""><div><h1>Apariencia</h1><div class="muted">Elige tablero, piezas y colores. Se guarda automáticamente.</div></div></div>
      <div class="card"><label class="chk" style="font-size:17px"><input type="checkbox" id="afri"> <span style="color:#e8559a">♥</span> <b>Modo Afri</b></label>
        <div class="small muted" style="margin-top:4px">Pone toda la app en rosa: colores, tablero y botones. Al quitarlo vuelve tu configuración.</div></div>
      <div class="card"><h3>Tablero</h3><div class="grid themes" id="boards"></div></div>
      <div class="card"><h3>Piezas</h3><div class="grid themes" id="pieces"></div></div>
      <div class="card"><h3>Colores de la aplicación</h3><div class="grid themes apptheme" id="apps"></div>
        <div class="small muted" style="margin:12px 0 6px">Color de acento</div><div class="row" id="accents"></div></div>
      <div class="card"><h3>Tablero y partida</h3>
        <div style="display:flex;flex-direction:column;gap:10px">
          <label class="chk"><input type="checkbox" id="coords"> Mostrar coordenadas</label>
          <label class="chk"><input type="checkbox" id="dests"> Marcar las jugadas legales</label>
          <label class="chk"><input type="checkbox" id="lastMove"> Resaltar la última jugada</label>
          <label class="chk"><input type="checkbox" id="evalInGame"> Barra de evaluación en las partidas</label>
          <label class="chk"><input type="checkbox" id="chat"> Los bots hablan durante la partida</label>
          <label class="chk"><input type="checkbox" id="sound"> Sonido</label>
          <div class="row"><span>Velocidad de animación</span><select class="sel" id="anim"><option value="off">Sin animación</option><option value="fast">Rápida</option><option value="normal">Normal</option><option value="slow">Lenta</option></select></div>
        </div></div>
      <div class="card"><h3>Datos</h3><div class="small muted" style="margin-bottom:8px">Tu progreso se guarda en este navegador.</div>
        <div class="row"><button class="btn sm" id="export">Exportar progreso</button><button class="btn sm" id="import">Importar progreso</button><button class="btn sm" id="wipe">Borrar todo</button></div></div>
    </div></div>`);
  view.appendChild(el);
  const $ = (s) => el.querySelector(s);
  let board;
  const mountBoard = () => { $('#board').innerHTML = ''; $('#board').className = ''; board = new Board($('#board')); board.set(new Chess(PREVIEW), { movable: 'white', lastMove: ['f8', 'c5'] }); board.onMove = () => board.set(new Chess(PREVIEW), { movable: 'white', lastMove: ['f8', 'c5'] }); };

  const paint = () => {
    const L = look();
    $('#boards').innerHTML = Object.entries(BOARDS).map(([k, b]) => `<div class="theme ${L.board === k ? 'on' : ''}" data-b="${k}"><div class="sw"></div>${esc(b.name)}</div>`).join('');
    $('#pieces').innerHTML = Object.entries(PIECES).map(([k, n]) => `<div class="theme ${L.pieces === k ? 'on' : ''}" data-p="${k}"><div class="sw pcs"><i class="pc" style="background-image:url(${pieceUrl(k, 'white', 'knight')})"></i><i class="pc" style="background-image:url(${pieceUrl(k, 'black', 'queen')})"></i></div>${esc(n)}</div>`).join('');
    $('#apps').innerHTML = Object.entries(APP_THEMES).map(([k, t]) => `<div class="theme ${L.theme === k ? 'on' : ''}" data-t="${k}"><div class="sw"><i style="background:${t.side}"></i><i style="background:${t.bg}"></i><i style="background:${t.panel}"></i></div>${esc(t.name)}</div>`).join('');
    $('#accents').innerHTML = Object.entries(ACCENTS).map(([k, c]) => `<div class="accent-dot ${L.accent === k ? 'on' : ''}" data-a="${k}" title="${k}" style="background:${c}"></div>`).join('');
    el.querySelectorAll('[data-b]').forEach((x) => { x.querySelector('.sw').style.backgroundImage = boardThumb(x.dataset.b); });
    el.querySelectorAll('[data-b]').forEach((x) => (x.onclick = () => { setLook({ board: x.dataset.b }); paint(); }));
    el.querySelectorAll('[data-p]').forEach((x) => (x.onclick = () => { setLook({ pieces: x.dataset.p }); paint(); }));
    el.querySelectorAll('[data-t]').forEach((x) => (x.onclick = () => { setLook({ theme: x.dataset.t }); paint(); }));
    el.querySelectorAll('[data-a]').forEach((x) => (x.onclick = () => { setLook({ accent: x.dataset.a }); paint(); }));
  };
  const L = look();
  const bindL = (id, key, onTrue = true, rebuild = false) => {
    const i = $('#' + id);
    i.checked = key === 'coords' ? L.coords !== 'off' : !!L[key];
    i.onchange = () => { setLook({ [key]: key === 'coords' ? (i.checked ? 'inside' : 'off') : i.checked }); if (rebuild) mountBoard(); };
  };
  $('#afri').checked = !!L.afri;
  $('#afri').onchange = () => toggleAfri($('#afri').checked);
  bindL('coords', 'coords', true, true); bindL('dests', 'dests'); bindL('lastMove', 'lastMove'); bindL('evalInGame', 'evalInGame'); bindL('chat', 'chat');
  $('#sound').checked = st.settings.sound; $('#sound').onchange = () => { st.settings.sound = $('#sound').checked; save(); };
  $('#anim').value = L.anim; $('#anim').onchange = () => { setLook({ anim: $('#anim').value }); mountBoard(); };
  $('#export').onclick = () => {
    const txt = JSON.stringify(st);
    try { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: 'application/json' })); a.download = 'chessfri-progreso.json'; a.click(); } catch {}
    navigator.clipboard?.writeText(txt).then(() => ($('#export').textContent = 'Copiado al portapapeles')).catch(() => {});
  };
  $('#import').onclick = () => modal(`<h3>Importar progreso</h3><p class="small muted">Pega el contenido exportado.</p><textarea id="ta" rows="6"></textarea><div class="row" style="margin-top:10px"><button class="btn primary" id="ok">Importar</button></div>`, (box, close) => {
    box.querySelector('#ok').onclick = () => { try { Object.assign(st, JSON.parse(box.querySelector('#ta').value)); save(); close(); location.reload(); } catch { box.querySelector('#ta').style.outline = '2px solid var(--c-blunder)'; } };
  });
  $('#wipe').onclick = async () => { if (await ask('¿Borrar partidas, puntuaciones, lecciones y ajustes?', 'Borrar todo')) { localStorage.removeItem('escaque.v1'); location.reload(); } };
  mountBoard(); paint();
}
