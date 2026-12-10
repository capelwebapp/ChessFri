import { Chess } from '../lib/chess.js';
import { Board, EvalBar, pieceIcons } from './board.js';
import { BOTS, CUSTOM_BOT, FRIEND, botMove, botImg } from './bots.js';
import { engines } from './engine.js';
import { classifyMove, terminalEval, CLS, explain, winFor } from './classify.js';
import { renderMoves } from './common.js';
import { narrate, reaction, openingName, openingSentence } from './chat.js';
import { look } from './appearance.js';
import { animalFace, react } from './scenes.js';
import { eloInfo, updateElo } from './stats.js';
import { harvest, addMistakes } from './mistakes.js';
import { store, save, h, esc, uciToMove, uciToSan, materialInfo, moveSound, modal, ask, sanEs } from './util.js';

let G = null; // partida en curso (se conserva al cambiar de pestaña)
const TIME_CONTROLS = { none: null, '10': { base: 600, inc: 0 }, '5': { base: 300, inc: 0 }, '3': { base: 180, inc: 0 }, '3+2': { base: 180, inc: 2 } };
const TC_LABEL = [['none', 'Sin reloj'], ['10', '10 min'], ['5', '5 min'], ['3', '3 min'], ['3+2', '3+2']];
const setup = { botId: 'saltarin', color: 'white', customElo: 1000, mode: 'bot', startFen: null, startLabel: '', tc: 'none' };

// Llamado desde Aperturas / Lecciones: empezar una partida desde una posición concreta
export function startFromPosition(fen, label = '', color = null) {
  setup.startFen = fen; setup.startLabel = label;
  setup.color = color || (fen.split(' ')[1] === 'w' ? 'white' : 'black');
  if (setup.mode === 'friend') setup.mode = 'bot';
  if (G && !G.over) G = null;
  location.hash = '#/jugar';
}

export function renderPlay(view) {
  if (G && !G.over) return renderGame(view);
  renderSetup(view);
}

const eloTxt = (b) => (b.elo == null ? '' : b.elo >= 3200 ? 'MÁX' : b.elo);

function currentBot() {
  if (setup.mode === 'friend') return FRIEND;
  if (setup.mode === 'custom') return { ...CUSTOM_BOT, elo: setup.customElo };
  return BOTS.find((b) => b.id === setup.botId) || BOTS[0];
}

function renderSetup(view) {
  const st = store();
  const e = eloInfo();
  view.innerHTML = '';
  const el = h(`<div>
    <div class="page-head"><img src="assets/img/crossed_swords.png" alt=""><div style="flex:1"><h1>Jugar</h1><div class="muted">Elige un animal (cada uno juega a un nivel distinto) o juega con un amigo en este dispositivo.</div></div>
      <div class="card" style="padding:10px 16px;text-align:right"><div class="small muted">Tu ELO contra bots</div><div style="font-size:26px;font-weight:900">${e.rating}${e.games < 10 ? '<span class="small muted"> ?</span>' : ''}</div></div></div>
    <div class="layout" style="align-items:stretch">
      <div style="flex:1;min-width:0"><div class="grid bots" id="bots"></div></div>
      <div class="side" style="max-width:390px">
        <div class="card" id="detail"></div>
        <div class="card hidden" id="startpos"></div>
        <div class="card">
          <div class="small muted" style="margin-bottom:6px">Juegas con</div>
          <div class="seg" id="color"><button data-c="white">Blancas</button><button data-c="random">Al azar</button><button data-c="black">Negras</button></div>
          <div class="small muted" style="margin:12px 0 6px">Reloj</div>
          <div class="seg" id="tc">${TC_LABEL.map(([k, v]) => `<button data-t="${k}">${v}</button>`).join('')}</div>
          <div style="margin-top:14px;display:flex;flex-direction:column;gap:10px">
            <label class="chk"><input type="checkbox" id="live"> Valorar mis jugadas en vivo</label>
            <label class="chk"><input type="checkbox" id="coach"> Modo entrenador: avisarme antes de un blunder</label>
            <label class="chk"><input type="checkbox" id="assist"> Permitir pistas, deshacer y rehacer</label>
            <label class="chk"><input type="checkbox" id="chat"> El rival habla durante la partida</label>
            <label class="chk"><input type="checkbox" id="evalbar"> Mostrar barra de evaluación</label>
          </div>
          <div class="small muted" style="margin-top:10px">La partida cuenta para tu ELO si no usas pistas, deshacer ni el modo entrenador.</div>
        </div>
        <button class="btn primary big wide" id="go">Jugar</button>
      </div>
    </div></div>`);
  view.appendChild(el);
  const $ = (s) => el.querySelector(s);
  const paint = () => {
    const botsEl = $('#bots');
    botsEl.innerHTML = '';
    for (const b of [...BOTS, CUSTOM_BOT, FRIEND]) {
      const mode = b.id === 'custom' ? 'custom' : b.id === 'friend' ? 'friend' : 'bot';
      const sel = setup.mode === mode && (mode !== 'bot' || setup.botId === b.id);
      const wins = st.botWins[b.id] || 0;
      const c = h(`<div class="bot ${sel ? 'sel' : ''}">${animalFace(b, 'md')}<div class="pname"><b>${esc(b.name)}</b></div>
        <div class="elo">${mode === 'custom' ? 'Elige ELO' : mode === 'friend' ? '2 jugadores' : eloTxt(b)}</div>${wins ? `<div class="won">✔ ganado ${wins}×</div>` : ''}</div>`);
      c.onclick = () => { setup.mode = mode; if (mode === 'bot') setup.botId = b.id; paint(); };
      botsEl.appendChild(c);
    }
    const b = currentBot();
    $('#detail').innerHTML = `<div class="botdetail">${animalFace(b, 'lg', 'detailFace')}<div><h2 style="margin:0">${esc(b.name)}</h2>
      <div class="muted small">${esc(b.animal)}${b.elo && b.id !== 'custom' ? ' · ELO ' + eloTxt(b) : ''}</div><div class="small" style="margin-top:6px">${esc(b.desc)}</div></div></div>
      ${b.id === 'custom' ? `<div class="row" style="margin-top:12px"><input type="range" id="elo" min="200" max="3200" step="50" style="flex:1"><b id="eloV" style="width:48px;text-align:right"></b></div>` : ''}
      <div class="bubble" style="margin-top:12px">${esc(b.lines.greet[0])}</div>`;
    react($('#detailFace'), 'happy');
    const elo = $('#elo');
    if (elo) { elo.value = setup.customElo; $('#eloV').textContent = elo.value; elo.oninput = () => { setup.customElo = +elo.value; $('#eloV').textContent = elo.value; }; }
  };
  paint();
  const sp = $('#startpos');
  if (setup.startFen) {
    sp.classList.remove('hidden');
    sp.innerHTML = `<div class="small muted">Posición inicial personalizada</div><b>${esc(setup.startLabel || 'Posición elegida')}</b>
      <div class="row" style="margin-top:8px"><button class="btn sm" id="clearpos">Quitar y empezar desde el principio</button></div>`;
    $('#clearpos').onclick = () => { setup.startFen = null; setup.startLabel = ''; sp.classList.add('hidden'); };
  }
  const segs = (id, key, attr) => {
    const seg = $(id);
    const p = () => seg.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x.dataset[attr] === setup[key]));
    seg.querySelectorAll('button').forEach((x) => (x.onclick = () => { setup[key] = x.dataset[attr]; p(); }));
    p();
  };
  segs('#color', 'color', 'c'); segs('#tc', 'tc', 't');
  const s = st.settings, L = look();
  const bind = (id, get, set) => { const i = $(id); i.checked = get(); i.onchange = () => { set(i.checked); save(); }; };
  bind('#live', () => s.live, (v) => (s.live = v));
  bind('#coach', () => !!s.coach, (v) => (s.coach = v));
  bind('#assist', () => s.assist, (v) => (s.assist = v));
  bind('#chat', () => L.chat, (v) => (L.chat = v));
  bind('#evalbar', () => L.evalInGame, (v) => (L.evalInGame = v));
  $('#go').onclick = () => { newGame(); renderGame(view); };
}

function newGame() {
  const bot = currentBot();
  const friend = bot.id === 'friend';
  const color = setup.color === 'random' ? (Math.random() < 0.5 ? 'white' : 'black') : setup.color;
  const startFen = setup.startFen || new Chess().fen();
  const tc = TIME_CONTROLS[setup.tc];
  const s = store().settings;
  G = {
    chess: new Chess(startFen), startFen, startLabel: setup.startLabel, bot, friend, userColor: friend ? 'white' : color, moves: [], redo: [], view: null,
    token: Math.random(), over: false, live: s.live, assist: s.assist, coach: !friend && !!s.coach,
    ana: new Map(), feedback: null, chat: [], mood: null, hintsUsed: 0, undos: 0, coachUsed: 0, opening: null,
    tc, tcKey: setup.tc, clock: tc ? { w: tc.base * 1000, b: tc.base * 1000, running: null, last: 0 } : null,
  };
  say(reaction(bot, 'greet'));
}

function say(text) {
  if (!text || !G) return;
  G.chat.unshift(text);
  G.chat = G.chat.slice(0, 3);
}

function analysisOf(fen, depth = 12) {
  if (!G.ana.has(fen)) {
    const t = terminalEval(new Chess(fen));
    G.ana.set(fen, t ? Promise.resolve({ lines: [t] }) : engines.ana.analyse(fen, { depth, multipv: 2 }));
  }
  return G.ana.get(fen);
}

const fmtClock = (ms) => {
  ms = Math.max(0, ms);
  const s = Math.ceil(ms / 1000);
  if (ms < 10000) return `0:${(ms / 1000).toFixed(1).padStart(4, '0')}`;
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

function renderGame(view) {
  const g = G;
  const L = look();
  view.innerHTML = '';
  window.scrollTo(0, 0);
  const el = h(`<div class="layout">
    <div class="board-col">
      <div class="player" id="pTop"></div>
      <div class="board-row"><div id="evalbar" class="${L.evalInGame ? '' : 'hidden'}"></div><div id="board"></div></div>
      <div class="player" id="pBot"></div>
    </div>
    <div class="side">
      <div class="card">
        <div class="botcard">${animalFace(g.bot, 'md', 'botface')}<div class="bubbles" id="bubbles"></div></div>
        <div class="opening-line"><span id="opening"></span><span id="status"></span></div>
      </div>
      <div class="card feedback hidden" id="fb"></div>
      <div class="moves" id="moves"></div>
      <div class="navbar">
        <button class="btn" id="first" title="Inicio">⏮</button><button class="btn" id="prev" title="Atrás (←)">◀</button>
        <button class="btn" id="next" title="Adelante (→)">▶</button><button class="btn" id="last" title="Posición actual">⏭</button>
      </div>
      <div class="row">
        <button class="btn" id="hint"><img src="assets/img/light_bulb.png" alt="">Pista</button>
        <button class="btn" id="undo">↶ Deshacer</button>
        <button class="btn" id="redo">↷ Rehacer</button>
        <button class="btn icon" id="flip" title="Girar tablero">⇅</button>
        <button class="btn" id="resign">🏳 ${g.friend ? 'Abandonar' : 'Rendirse'}</button>
        <button class="btn" id="new">Nueva</button>
      </div>
      <div class="small muted" id="ratedInfo"></div>
    </div></div>`);
  view.appendChild(el);
  const $ = (s) => el.querySelector(s);
  const board = new Board($('#board'), { orientation: g.friend ? (g.chess.turn() === 'w' ? 'white' : 'black') : g.userColor });
  const bar = L.evalInGame ? new EvalBar($('#evalbar')) : null;
  if (bar) new ResizeObserver(() => ($('#evalbar').style.height = $('#board').offsetHeight + 'px')).observe($('#board'));
  if (!g.assist) ['#hint', '#undo', '#redo'].forEach((s) => $(s).classList.add('hidden'));
  const face = () => $('#botface');
  // Pequeños gestos del animal mientras espera
  const idle = setInterval(() => { if (!document.body.contains(el)) return clearInterval(idle); const f = face(); if (f && !f.classList.contains('thinking') && Math.random() < 0.5) { f.classList.add('tilt'); setTimeout(() => f.classList.remove('tilt'), 1700); } }, 6000);

  const turnColor = () => (g.chess.turn() === 'w' ? 'white' : 'black');
  const userTurnNow = () => !g.over && (g.friend || turnColor() === g.userColor);
  const viewIdx = () => (g.view == null ? g.moves.length - 1 : g.view);
  const viewChess = () => { const i = viewIdx(); return new Chess(i < 0 ? g.startFen : g.moves[i].fenAfter); };
  const rated = () => !g.friend && !g.startLabel && g.startFen === new Chess().fen() && !g.hintsUsed && !g.undos && !g.coachUsed && !g.coach;

  // ---------- reloj ----------
  const clockMs = (side) => {
    const c = g.clock;
    if (!c) return 0;
    return c[side] - (c.running === side && !g.over ? Date.now() - c.last : 0);
  };
  const clockSwitch = (moverSide) => {
    const c = g.clock;
    if (!c || g.over) return;
    const now = Date.now();
    if (c.running === moverSide) { c[moverSide] -= now - c.last; c[moverSide] += g.tc.inc * 1000; }
    c.running = g.chess.turn();
    c.last = now;
  };
  const paintClocks = () => {
    if (!g.clock) return;
    el.querySelectorAll('.clock').forEach((ce) => {
      const side = ce.dataset.side;
      const ms = clockMs(side);
      ce.textContent = fmtClock(ms);
      ce.classList.toggle('run', g.clock.running === side && !g.over);
      ce.classList.toggle('low', ms < 20000 && g.clock.running === side && !g.over);
    });
    if (!g.over && g.clock.running && clockMs(g.clock.running) <= 0) { g.clock[g.clock.running] = 0; g.token = Math.random(); endGame({ timeout: g.clock.running }); }
  };
  const clockTimer = g.clock ? setInterval(() => { if (!document.body.contains(el)) return clearInterval(clockTimer); paintClocks(); }, 100) : null;

  const players = () => {
    const c = viewChess();
    const mi = materialInfo(c, g.startFen);
    const pbar = (color) => {
      const isUser = !g.friend && color === g.userColor;
      const caps = color === 'white' ? mi.capturedByWhite : mi.capturedByBlack;
      const adv = color === 'white' ? mi.diff : -mi.diff;
      const name = g.friend ? (color === 'white' ? 'Blancas' : 'Negras') : isUser ? 'Tú' : esc(g.bot.name) + ` <span class="muted small">(${eloTxt(g.bot)})</span>`;
      const av = isUser || g.friend ? `<div class="avatar" style="background:${color === 'white' ? '#f2efe8' : '#3a3835'}"><img src="assets/img/chess_pawn.png" alt=""></div>` : animalFace(g.bot, 'sm');
      return `<div class="pl">${av}<div><div class="pname">${name}</div>
        <div class="captured">${pieceIcons(caps, color === 'white' ? 'black' : 'white')}${adv > 0 ? `<span class="mat">+${adv}</span>` : ''}</div></div></div>
        ${g.clock ? `<div class="clock" data-side="${color[0]}"></div>` : ''}`;
    };
    const top = board.orientation === 'white' ? 'black' : 'white';
    $('#pTop').innerHTML = pbar(top);
    $('#pBot').innerHTML = pbar(top === 'white' ? 'black' : 'white');
    paintClocks();
  };

  const paintChat = () => {
    $('#bubbles').innerHTML = (L.chat ? g.chat : g.chat.slice(-1)).slice(0, 2).map((t, i) => `<div class="bubble ${i ? 'old' : ''}">${esc(t)}</div>`).join('') || '<div class="bubble">…</div>';
  };

  const refresh = () => {
    const i = viewIdx();
    const live = g.view == null;
    const c = viewChess();
    const m = g.moves[i];
    const userTurn = live && userTurnNow();
    if (g.friend && live && !g.over && L.autoFlip !== false) board.setOrientation(turnColor());
    board.set(c, { movable: userTurn ? turnColor() : null, lastMove: m ? [m.uci.slice(0, 2), m.uci.slice(2, 4)] : null });
    if (m && m.cls && g.live && m.user) board.showBadge(m.uci.slice(2, 4), m.cls);
    renderMoves($('#moves'), g.moves.map((x) => ({ san: x.san, cls: g.live && x.user ? x.cls : null })), i, (k) => { g.view = k === g.moves.length - 1 ? null : k; refresh(); }, g.startFen.split(' ')[1], +g.startFen.split(' ')[5] || 1);
    players();
    $('#opening').textContent = g.opening || g.startLabel || 'Posición inicial';
    $('#status').textContent = g.over ? g.resultText : !live ? 'Viendo jugada anterior' : g.friend ? `Juegan ${turnColor() === 'white' ? 'blancas' : 'negras'}` : userTurn ? 'Te toca' : 'Pensando…';
    $('#undo').disabled = g.over || !g.moves.some((x) => x.user);
    $('#redo').disabled = g.over || !g.redo.length || !userTurnNow();
    $('#hint').disabled = !userTurn;
    $('#prev').disabled = i < 0; $('#first').disabled = i < 0;
    $('#next').disabled = live; $('#last').disabled = live;
    $('#ratedInfo').textContent = g.friend ? 'Partida entre amigos (no cuenta para el ELO).' : rated() ? 'Partida puntuada: cuenta para tu ELO.' : 'Partida no puntuada (pistas, deshacer, entrenador o posición personalizada).';
    if (userTurn && (g.live || bar || g.coach)) analysisOf(g.chess.fen());
    if (bar) {
      const fen = c.fen();
      analysisOf(fen).then((a) => { if (viewChess().fen() === fen) bar.set(a.lines[0], board.orientation); });
    }
    paintChat();
    showFeedback();
  };

  const showFeedback = () => {
    const fb = $('#fb');
    const f = g.feedback;
    if (!g.live || !f || g.view != null) { fb.classList.add('hidden'); return; }
    fb.classList.remove('hidden');
    if (f.pending) { fb.innerHTML = `<div class="muted small">Valorando ${esc(f.san)}…</div>`; return; }
    fb.innerHTML = `<span class="cls-icon c-${f.cls}">${CLS[f.cls].sym}</span>
      <div><div class="ftitle t-${f.cls}">${CLS[f.cls].name}</div><div class="small">${esc(f.text)}</div></div>`;
  };

  const play = (uci, byUser, redoRec = null) => {
    const fenBefore = g.chess.fen();
    const mover = g.chess.turn();
    let mv;
    try { mv = g.chess.move(uciToMove(uci)); } catch { return null; }
    const rec = redoRec || { uci: mv.from + mv.to + (mv.promotion || ''), san: mv.san, fenBefore, fenAfter: g.chess.fen(), user: byUser, captured: mv.captured, to: mv.to };
    g.moves.push(rec);
    moveSound(mv, g.chess);
    if (!redoRec) clockSwitch(mover);
    const es = openingName(g.chess.fen(), true);
    let newOpening = null;
    if (es && es !== g.opening) { newOpening = openingSentence(g.chess.fen()); g.opening = es; g.openingEs = true; }
    else if (!es && !g.openingEs) { const en = openingName(g.chess.fen()); if (en) g.opening = en; }
    if (!byUser && !redoRec) {
      let line = narrate(mv, g.chess, g.moves.length, newOpening);
      if (mv.captured && Math.random() < 0.35) line = reaction(g.bot, 'capture') + ' ' + line;
      say(line);
      react(face(), mv.captured || g.chess.inCheck() ? 'happy' : 'idle', mv.captured ? '😋' : g.chess.inCheck() ? '❗' : '');
    }
    if (byUser && g.live && !rec.cls) { g.feedback = { pending: true, san: sanEs(mv.san) }; evaluateLive(rec); }
    refresh();
    if (g.chess.isGameOver()) endGame({});
    return rec;
  };

  const evaluateLive = async (rec) => {
    const token = g.token;
    const idx = g.moves.indexOf(rec);
    const [before, after] = await Promise.all([analysisOf(rec.fenBefore), analysisOf(rec.fenAfter)]);
    if (token !== g.token || !g.moves.includes(rec)) return;
    const prevRec = g.moves[idx - 1];
    let prev = null;
    if (prevRec) {
      const [pb, pa] = await Promise.all([analysisOf(prevRec.fenBefore), analysisOf(prevRec.fenAfter)]);
      prev = { ...classifyMove({ fenBefore: prevRec.fenBefore, uci: prevRec.uci, before: pb, afterEv: pa.lines[0], fenAfter: prevRec.fenAfter, ply: idx - 1 }), captured: prevRec.captured, to: prevRec.to };
    }
    const r = classifyMove({ fenBefore: rec.fenBefore, uci: rec.uci, before, afterEv: after.lines[0], prev, fenAfter: rec.fenAfter, ply: idx });
    rec.cls = r.cls; rec.best = r.bestUci; rec.loss = r.loss;
    const bestSan = r.bestUci ? uciToSan(rec.fenBefore, r.bestUci) : null;
    g.feedback = { cls: r.cls, text: explain(r, sanEs(rec.san), sanEs(bestSan)), san: rec.san };
    if (!g.friend) {
      if (r.cls === 'blunder') { if (L.chat) say(reaction(g.bot, 'userBlunder')); react(face(), 'happy', '😆'); }
      else if (r.cls === 'brilliant' || r.cls === 'great') { if (L.chat && (r.cls === 'brilliant' || Math.random() < 0.7)) say(reaction(g.bot, 'userGreat')); react(face(), 'shocked', r.cls === 'brilliant' ? '😲' : '❗'); }
      const botWin = winFor(g.userColor === 'white' ? 'b' : 'w', after.lines[0]);
      const mood = botWin > 85 ? 'winning' : botWin < 15 ? 'losing' : null;
      if (mood && mood !== g.mood) { g.mood = mood; if (L.chat) say(reaction(g.bot, mood)); }
      face()?.classList.toggle('sad', g.mood === 'losing');
    }
    if (g.moves.includes(rec)) refresh();
  };

  const botTurn = async () => {
    if (g.over || g.friend) return;
    const token = g.token;
    refresh();
    react(face(), 'thinking');
    const uci = await botMove(g.chess.fen(), g.bot.elo, { history: g.moves.length });
    if (token !== g.token || G !== g || g.over) return;
    react(face(), 'idle');
    if (g.mood === 'losing') face()?.classList.add('sad');
    play(uci, false);
  };

  // Modo entrenador: comprueba la jugada antes de hacerla
  const coachCheck = async (uci) => {
    const fen = g.chess.fen();
    const c = new Chess(fen);
    try { c.move(uciToMove(uci)); } catch { return true; }
    const [before, after] = await Promise.all([analysisOf(fen), analysisOf(c.fen(), 10)]);
    const r = classifyMove({ fenBefore: fen, uci, before, afterEv: after.lines[0], fenAfter: c.fen(), ply: g.moves.length });
    if (r.cls !== 'blunder') return true;
    const reply = after.lines[0]?.move ? sanEs(uciToSan(c.fen(), after.lines[0].move)) : null;
    react(face(), 'shocked', '✋');
    // Aviso en el panel lateral (el tablero sigue visible)
    board.set(g.chess, { lastMove: g.moves.length ? [g.moves[g.moves.length - 1].uci.slice(0, 2), g.moves[g.moves.length - 1].uci.slice(2, 4)] : null });
    const shapes = [{ orig: uci.slice(0, 2), dest: uci.slice(2, 4), brush: 'red' }];
    if (after.lines[0]?.move) shapes.push({ orig: after.lines[0].move.slice(0, 2), dest: after.lines[0].move.slice(2, 4), brush: 'yellow' });
    board.arrows(shapes);
    const fb = $('#fb');
    fb.classList.remove('hidden');
    fb.innerHTML = `<span class="cls-icon c-blunder">✋</span><div style="flex:1"><div class="ftitle t-blunder">¡Cuidado!</div>
      <div class="small"><b>${esc(sanEs(c.history().slice(-1)[0] || ''))}</b> (flecha roja) sería un blunder.${reply ? ` Mira qué pasa si el rival responde <b>${esc(reply)}</b> (flecha amarilla).` : ''}</div>
      <div class="small muted" style="margin-top:4px">Antes de mover: ¿qué piezas quedan sin defender? ¿qué jaques o capturas tiene el rival?</div>
      <div class="row" style="margin-top:8px"><button class="btn primary sm" id="think">Pensar otra vez</button><button class="btn sm" id="anyway">Jugarla igualmente</button></div></div>`;
    if (L.chat) { say('¡Uy! Piénsalo un poco más…'); paintChat(); }
    return new Promise((res) => {
      fb.querySelector('#think').onclick = () => { g.coachUsed++; g.feedback = null; res(false); };
      fb.querySelector('#anyway').onclick = () => { res(true); };
    });
  };

  board.onMove = async (from, to, promo) => {
    if (g.view != null) { refresh(); return; }
    const uci = from + to + (promo || '');
    if (g.coach) {
      $('#status').textContent = 'El entrenador está mirando…';
      const ok = await coachCheck(uci);
      if (!ok || g.over) { refresh(); return; }
    }
    g.redo = [];
    const rec = play(uci, true);
    if (!rec) { refresh(); return; }
    if (!g.over) botTurn();
  };

  const endGame = ({ resign = false, timeout = null }) => {
    if (g.over) return;
    if (g.clock && g.clock.running) { g.clock[g.clock.running] = clockMs(g.clock.running); }
    g.over = true;
    clearInterval(clockTimer);
    const c = g.chess;
    let result, why;
    const sideOf = (col) => (col === 'white' ? 'w' : 'b');
    if (resign) { const loser = g.friend ? sideOf(turnColor()) : sideOf(g.userColor); result = loser === 'w' ? '0-1' : '1-0'; why = 'por abandono'; }
    else if (timeout) { result = timeout === 'w' ? '0-1' : '1-0'; why = 'por tiempo'; }
    else if (c.isCheckmate()) { result = c.turn() === 'w' ? '0-1' : '1-0'; why = 'por jaque mate'; }
    else if (c.isStalemate()) { result = '1/2-1/2'; why = 'por rey ahogado'; }
    else if (c.isThreefoldRepetition()) { result = '1/2-1/2'; why = 'por triple repetición'; }
    else if (c.isInsufficientMaterial()) { result = '1/2-1/2'; why = 'por material insuficiente'; }
    else { result = '1/2-1/2'; why = 'por la regla de las 50 jugadas'; }
    let outcome, botLine = '';
    if (g.friend) {
      outcome = result === '1/2-1/2' ? 'draw' : 'win';
      g.resultText = result === '1/2-1/2' ? `Tablas ${why}.` : `Ganan las ${result === '1-0' ? 'blancas' : 'negras'} ${why}.`;
    } else {
      const userWin = (result === '1-0' && g.userColor === 'white') || (result === '0-1' && g.userColor === 'black');
      outcome = result === '1/2-1/2' ? 'draw' : userWin ? 'win' : 'loss';
      g.resultText = { win: '¡Has ganado', loss: 'Has perdido', draw: 'Tablas' }[outcome] + ' ' + why + '.';
      botLine = reaction(g.bot, { win: 'lose', loss: 'win', draw: 'draw' }[outcome]);
      say(botLine);
      react(face(), outcome === 'loss' ? 'dance' : outcome === 'win' ? 'sad' : 'idle', outcome === 'win' ? '💦' : outcome === 'loss' ? '🎉' : '🤝');
    }
    const st = store();
    if (!g.friend && outcome === 'win' && g.bot.id !== 'custom') st.botWins[g.bot.id] = (st.botWins[g.bot.id] || 0) + 1;
    const isRated = rated();
    const eloRes = isRated ? updateElo(g.bot.elo, outcome === 'win' ? 1 : outcome === 'draw' ? 0.5 : 0) : null;
    const pgnChess = new Chess(g.startFen);
    const botName = g.friend ? 'Amigo' : `${g.bot.name} (${eloTxt(g.bot)})`;
    pgnChess.header('Event', g.friend ? 'Partida entre amigos' : 'Partida local', 'Date', new Date().toISOString().slice(0, 10).replace(/-/g, '.'),
      'White', g.friend ? 'Blancas' : g.userColor === 'white' ? 'Tú' : botName, 'Black', g.friend ? 'Negras' : g.userColor === 'black' ? 'Tú' : botName, 'Result', result);
    if (g.startFen !== new Chess().fen()) pgnChess.header('SetUp', '1', 'FEN', g.startFen);
    for (const m of g.moves) pgnChess.move(uciToMove(m.uci));
    const rec = { id: Date.now().toString(36), date: Date.now(), pgn: pgnChess.pgn(), result, outcome, why, bot: g.bot.name, botId: g.bot.id, botImg: g.bot.img,
      elo: g.bot.elo, userColor: g.userColor, opening: g.opening || g.startLabel || '', plies: g.moves.length, finalFen: g.chess.fen(),
      rated: isRated, eloDelta: eloRes?.delta ?? null, tc: g.tc, friend: g.friend };
    st.games.unshift(rec); st.games = st.games.slice(0, 200); save();
    g.view = null;
    refresh();
    // Análisis en segundo plano: precisión de la partida y errores para «Mis errores»
    let endText = null;
    const analyseGame = async () => {
      try {
        const res = await harvest(g.moves, g.friend ? 'both' : sideOf(g.userColor));
        Object.assign(rec, { acc: res.acc != null ? Math.round(res.acc * 10) / 10 : null, counts: res.counts, phases: res.phases, mistakesFound: res.mistakes.length });
        if (!g.friend) addMistakes(res.mistakes, { bot: g.bot.name, gameId: rec.id });
        save();
        endText = `Precisión: <b>${rec.acc ?? '–'}</b>${g.friend ? '' : ` · ${res.mistakes.length} ${res.mistakes.length === 1 ? 'error guardado' : 'errores guardados'} en «Mis errores»`}`;
        const span = document.getElementById('endAnalysis');
        if (span) span.innerHTML = endText;
      } catch (e) { console.warn(e); }
    };
    analyseGame();
    const eloLine = g.friend ? '' : isRated ? `<div style="text-align:center;margin-top:6px">ELO: ${eloRes.before} → <b>${eloRes.after}</b> <span class="${eloRes.delta >= 0 ? 'delta up' : 'delta down'}">(${eloRes.delta >= 0 ? '+' : ''}${eloRes.delta})</span></div>` : '<div class="small muted" style="text-align:center;margin-top:6px">Partida no puntuada</div>';
    setTimeout(() => modal(`<div style="display:flex;justify-content:center">${animalFace(g.bot, 'lg', 'endFace')}</div>
      <h2 style="margin:10px 0 4px;text-align:center">${esc(g.resultText)}</h2>
      ${botLine ? `<div class="bubble" style="margin:10px 0;text-align:center">${esc(botLine)}</div>` : ''}${eloLine}
      <div class="small muted" style="text-align:center;margin:8px 0 14px" id="endAnalysis">${endText || 'Analizando la partida…'}</div>
      <div class="row" style="justify-content:center"><button class="btn primary" id="rv">Revisar partida</button><button class="btn" id="rm">Revancha</button><button class="btn" id="nw">Otro rival</button></div>`,
    (box, close) => {
      if (!g.friend) react(box.querySelector('#endFace'), outcome === 'loss' ? 'dance' : outcome === 'win' ? 'sad' : 'happy', outcome === 'win' ? '💦' : outcome === 'loss' ? '🎉' : '🤝');
      box.querySelector('#rv').onclick = () => { close(); location.hash = `#/analisis/${rec.id}`; };
      box.querySelector('#rm').onclick = () => { close(); setup.color = g.userColor === 'white' ? 'black' : 'white'; setup.startFen = g.startFen === new Chess().fen() ? null : g.startFen; newGame(); renderGame(view); };
      box.querySelector('#nw').onclick = () => { close(); G = null; renderSetup(view); };
    }), 700);
  };

  const go = (i) => { const n = g.moves.length - 1; i = Math.max(-1, Math.min(n, i)); g.view = i === n ? null : i; refresh(); };
  $('#first').onclick = () => go(-1);
  $('#prev').onclick = () => go(viewIdx() - 1);
  $('#next').onclick = () => go(viewIdx() + 1);
  $('#last').onclick = () => go(g.moves.length - 1);
  document.onkeydown = (e) => {
    if (!document.body.contains(el) || /INPUT|TEXTAREA/.test(e.target.tagName)) return;
    if (e.key === 'ArrowLeft') { go(viewIdx() - 1); e.preventDefault(); }
    if (e.key === 'ArrowRight') { go(viewIdx() + 1); e.preventDefault(); }
  };
  $('#flip').onclick = () => { board.flip(); L.autoFlip = g.friend ? false : L.autoFlip; refresh(); };
  $('#resign').onclick = async () => { if (g.over) return; if (await ask(g.friend ? `¿Abandonan las ${turnColor() === 'white' ? 'blancas' : 'negras'}?` : '¿Seguro que quieres rendirte?', g.friend ? 'Abandonar' : 'Rendirme')) { g.token = Math.random(); endGame({ resign: true }); } };
  $('#new').onclick = async () => { if (!g.over && g.moves.length && !(await ask('¿Abandonar esta partida?', 'Abandonar'))) return; g.token = Math.random(); clearInterval(clockTimer); G = null; renderSetup(view); };

  // Deshacer: quita jugadas hasta que vuelva a tocarte (se guardan para «Rehacer»)
  $('#undo').onclick = () => {
    g.token = Math.random();
    engines.bot.stop();
    react(face(), 'idle');
    const batch = [];
    while (g.moves.length) {
      const m = g.moves.pop(); g.chess.undo(); batch.unshift(m);
      if (m.user && (g.friend || true)) break;
    }
    if (!batch.some((m) => m.user)) { batch.forEach((m) => { g.chess.move(uciToMove(m.uci)); g.moves.push(m); }); return; }
    g.redo.push(batch);
    g.undos++; g.feedback = null; g.view = null;
    if (g.clock) { g.clock.running = g.chess.turn(); g.clock.last = Date.now(); }
    refresh();
  };
  $('#redo').onclick = () => {
    const batch = g.redo.pop();
    if (!batch) return;
    g.token = Math.random();
    g.view = null;
    for (const m of batch) play(m.uci, m.user, m);
    const last = batch[batch.length - 1];
    g.feedback = last.cls ? { cls: last.cls, text: 'Jugada rehecha.', san: last.san } : null;
    if (g.clock) { g.clock.running = g.chess.turn(); g.clock.last = Date.now(); }
    refresh();
    if (!g.over && !userTurnNow()) botTurn();
  };
  $('#hint').onclick = async () => {
    $('#hint').disabled = true;
    const fen = g.chess.fen();
    const res = await analysisOf(fen);
    if (g.chess.fen() !== fen) return;
    g.hintsUsed++;
    const m = res.lines[0].move;
    board.arrows([{ orig: m.slice(0, 2), dest: m.slice(2, 4), brush: 'paleBlue' }]);
    $('#hint').disabled = false;
    refresh();
    board.arrows([{ orig: m.slice(0, 2), dest: m.slice(2, 4), brush: 'paleBlue' }]);
  };

  // El reloj empieza con la primera jugada
  if (g.clock && !g.clock.running && g.moves.length) { g.clock.running = g.chess.turn(); g.clock.last = Date.now(); }
  if (g.clock && !g.clock.running && !g.moves.length) { g.clock.running = g.chess.turn(); g.clock.last = Date.now(); }
  refresh();
  if (!userTurnNow() && !g.over) { g.token = Math.random(); botTurn(); }
}

// Acceso de depuración desde la consola del navegador
window.__escaque = { get game() { return G; } };
