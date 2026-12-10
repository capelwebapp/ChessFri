import { engines } from './engine.js';
import { renderPlay } from './play.js';
import { renderAnalysis } from './analysis.js';
import { renderPuzzles, dailyPuzzle, openPuzzle } from './puzzles.js';
import { renderCourse, courseProgress } from './lessons.js';
import { renderOpenings } from './openings.js';
import { renderSettings } from './settings.js';
import { renderMistakes } from './mistakes.js';
import { renderStats, eloInfo } from './stats.js';
import { checkAchievements } from './achievements.js';
import { animalFace } from './scenes.js';
import { OPENINGS100 } from './openings-data.js';
import { LESSONS } from './lessons-data.js';
import { MIDGAME, ENDGAME, COURSES } from './courses-data.js';
import { BOTS, botImg } from './bots.js';
import { applyAppearance, miniBoard, toggleAfri } from './appearance.js';
import { store, h, esc, streak } from './util.js';
import { Chess } from '../lib/chess.js';

const view = document.getElementById('view');
applyAppearance();
document.querySelectorAll('.afri-toggle').forEach((b) => (b.onclick = () => { toggleAfri(); if ((location.hash || '').startsWith('#/apariencia')) route(); }));

function greeting() {
  const hr = new Date().getHours();
  return hr < 6 ? '¡Buenas noches!' : hr < 14 ? '¡Buenos días!' : hr < 21 ? '¡Buenas tardes!' : '¡Buenas noches!';
}

function renderHome() {
  const st = store();
  const g = st.games;
  const wins = g.filter((x) => x.outcome === 'win').length;
  const nextBot = BOTS.find((b) => !st.botWins[b.id]) || BOTS[BOTS.length - 1];
  const dp = dailyPuzzle();
  const dpTurn = new Chess(dp[1]); dpTurn.move({ from: dp[2].slice(0, 2), to: dp[2].slice(2, 4), promotion: dp[2][4] });
  // Próxima lección: el primer curso con algo pendiente
  let nl = null;
  for (const c of ['fundamentos', 'mediojuego', 'finales']) { const p = courseProgress(c); if (p.next) { nl = { course: c, lesson: p.next }; break; } }
  const nlFen = nl ? (nl.lesson.steps.find((s) => s.fen)?.fen || new Chess().fen()) : new Chess().fen();
  const last = g[0];
  const opDone = Object.values(st.openings || {}).filter((x) => x.ok).length;
  const lessonsTotal = LESSONS.length + MIDGAME.length + ENDGAME.length;
  const lessonsDone = ['fundamentos', 'mediojuego', 'finales'].reduce((a, c) => a + courseProgress(c).done, 0);
  const sk = streak();
  view.innerHTML = '';
  view.appendChild(h(`<div class="home">
    <div class="hero"><div><h1>${greeting()}</h1><div class="muted">¿Qué te apetece hoy: jugar, entrenar o estudiar?</div></div>
      <div class="streak" title="Días seguidos practicando"><img src="assets/img/fire.png" alt="">${sk} ${sk === 1 ? 'día' : 'días'}</div></div>
    <div class="dash">
      <div class="quick">
        <a class="btn primary big" href="#/jugar"><img src="${botImg(nextBot)}" alt="">Jugar contra bots</a>
        <a class="btn" href="#/errores"><img src="assets/img/bullseye.png" alt="">Mis errores</a>
        <a class="btn" href="#/problemas"><img src="assets/img/puzzle_piece.png" alt="">Problemas</a>
        <a class="btn" href="#/aperturas"><img src="assets/img/books.png" alt="">Aperturas</a>
        <a class="btn" href="#/mediojuego"><img src="assets/img/brain.png" alt="">Medio juego</a>
        <a class="btn" href="#/finales"><img src="assets/img/crown.png" alt="">Finales</a>
      </div>
      <div class="tile">${miniBoard(dpTurn.fen(), dpTurn.turn() === 'w' ? 'white' : 'black')}
        <div class="info"><img src="assets/img/puzzle_piece.png" alt=""><div><b>Problema del día</b><div class="small muted">Puntuación ${dp[3]} · tu nivel ${Math.round(st.puzzleRating)}</div></div></div>
        <button class="btn" id="daily">Resolver</button></div>
      <div class="tile">${miniBoard(nlFen)}
        <div class="info"><img src="assets/img/${nl ? COURSES[nl.course].icon : 'trophy'}.png" alt=""><div><b>${nl ? esc(nl.lesson.title) : '¡Todo completado!'}</b><div class="small muted">${nl ? esc(COURSES[nl.course].title) : 'Repasa cuando quieras'}</div></div></div>
        <a class="btn" href="${nl ? `#/${nl.course}/${nl.lesson.id}` : '#/fundamentos'}">Próxima lección</a></div>
      <div class="tile">${miniBoard(last?.finalFen || new Chess().fen(), last?.userColor || 'white')}
        <div class="info">${last ? `<img src="assets/img/${last.botImg || 'chess_pawn'}.png" alt=""><div><b>vs ${esc(last.bot)}</b><div class="small muted">${{ win: 'Victoria', loss: 'Derrota', draw: 'Tablas' }[last.outcome]} ${esc(last.why || '')}</div></div>` : `<img src="assets/img/scroll.png" alt=""><div><b>Sin partidas aún</b><div class="small muted">Juega tu primera partida</div></div>`}</div>
        <a class="btn" href="${last ? `#/analisis/${last.id}` : '#/jugar'}">${last ? 'Revisar partida' : 'Jugar'}</a></div>
    </div>
    <h2>Tu progreso</h2>
    <div class="grid stats">
      <div class="card stat"><img src="assets/img/chart_increasing.png" alt=""><div><div class="v">${eloInfo().rating}</div><div class="small muted">ELO contra bots</div></div></div>
      <div class="card stat"><img src="assets/img/puzzle_piece.png" alt=""><div><div class="v">${Math.round(st.puzzleRating)}</div><div class="small muted">Problemas · ${st.puzzleHistory.length} intentos</div></div></div>
      <a class="card stat" href="#/errores" style="text-decoration:none"><img src="assets/img/bullseye.png" alt=""><div><div class="v">${(st.mistakes || []).filter((m) => !m.mastered).length}</div><div class="small muted">Errores por repasar</div></div></a>
      <a class="card stat" href="#/estadisticas" style="text-decoration:none"><img src="assets/img/medal.png" alt=""><div><div class="v">${Object.keys(st.ach || {}).length}</div><div class="small muted">Logros</div></div></a>
      <div class="card stat"><img src="assets/img/crossed_swords.png" alt=""><div><div class="v">${g.length}</div><div class="small muted">Partidas · ${wins} victorias</div></div></div>
      <div class="card stat"><img src="${botImg(nextBot)}" alt=""><div><div class="v">${BOTS.filter((b) => st.botWins[b.id]).length}/${BOTS.length}</div><div class="small muted">Bots derrotados</div></div></div>
      <div class="card stat"><img src="assets/img/graduation_cap.png" alt=""><div><div class="v">${lessonsDone}/${lessonsTotal}</div><div class="small muted">Lecciones</div></div></div>
      <div class="card stat"><img src="assets/img/books.png" alt=""><div><div class="v">${opDone}/${OPENINGS100.length}</div><div class="small muted">Aperturas dominadas</div></div></div>
      <div class="card stat"><img src="assets/img/hourglass_done.png" alt=""><div><div class="v">${st.puzzleRushBest}</div><div class="small muted">Récord contrarreloj</div></div></div>
    </div>
    <p class="small muted" style="margin-top:26px">Motor: Stockfish 18 (GPLv3) · Problemas: base abierta de Lichess (CC0) · Aperturas: lichess-org/chess-openings (CC0) · Tableros y piezas: Lichess (licencias en assets/) · Ilustraciones: Microsoft Fluent Emoji (MIT) · Tablero: chessground · Reglas: chess.js</p>
  </div>`));
  view.querySelector('#daily').onclick = () => openPuzzle(dp);
}

function renderHistory() {
  const st = store();
  view.innerHTML = '';
  view.appendChild(h(`<div><div class="page-head"><img src="assets/img/scroll.png" alt=""><div><h1>Historial</h1><div class="muted">Tus partidas contra los bots. Pulsa «Revisar» para ver cada jugada clasificada.</div></div></div>
    ${st.games.length ? `<table class="hist"><tr><th>Rival</th><th>Resultado</th><th>Precisión</th><th>ELO</th><th>Apertura</th><th>Fecha</th><th></th></tr>
    ${st.games.map((g) => `<tr><td><img class="face" src="assets/img/${g.botImg || 'chess_pawn'}.png" alt="">${esc(g.bot)} <span class="muted small">(${g.elo >= 3200 ? 'MÁX' : g.elo})</span></td>
      <td style="color:${g.outcome === 'win' ? 'var(--accent)' : g.outcome === 'loss' ? 'var(--c-blunder)' : 'var(--muted)'}">${{ win: 'Victoria', loss: 'Derrota', draw: 'Tablas' }[g.outcome]} <span class="small muted">${esc(g.why || '')}</span></td>
      <td>${g.acc != null ? g.acc : '–'}</td><td>${g.eloDelta != null ? `<span class="delta ${g.eloDelta >= 0 ? 'up' : 'down'}">${g.eloDelta >= 0 ? '+' : ''}${g.eloDelta}</span>` : '<span class="muted small">—</span>'}</td><td class="small">${esc(g.opening || '')}</td>
      <td class="small muted">${new Date(g.date).toLocaleString('es-ES', { dateStyle: 'short', timeStyle: 'short' })}</td>
      <td><a class="btn sm" href="#/analisis/${g.id}">Revisar</a></td></tr>`).join('')}</table>`
    : '<div class="card muted">Aún no has jugado ninguna partida.</div>'}</div>`));
}

const ROUTES = {
  inicio: renderHome, jugar: renderPlay, problemas: renderPuzzles, analisis: renderAnalysis, historial: renderHistory,
  aperturas: renderOpenings, apariencia: renderSettings, errores: renderMistakes, estadisticas: renderStats,
  fundamentos: (v, p) => renderCourse(v, 'fundamentos', p), lecciones: (v, p) => renderCourse(v, 'fundamentos', p),
  mediojuego: (v, p) => renderCourse(v, 'mediojuego', p), finales: (v, p) => renderCourse(v, 'finales', p),
};

function route() {
  const [, name = 'inicio', param] = (location.hash || '#/inicio').split('/');
  const fn = ROUTES[name] || renderHome;
  document.querySelectorAll('#nav a.item').forEach((a) => a.classList.toggle('active', a.dataset.route === name || (name === 'lecciones' && a.dataset.route === 'fundamentos')));
  document.onkeydown = null;
  document.getElementById('modal').classList.add('hidden');
  view.scrollTop = 0;
  window.scrollTo(0, 0);
  try { fn(view, param && decodeURIComponent(param)); } catch (e) { console.error(e); view.innerHTML = `<div class="card">Error: ${esc(e.message)}</div>`; }
}
window.addEventListener('hashchange', route);
route();
setTimeout(() => checkAchievements(), 1500);

// Funciona sin conexión e instalable en el móvil (solo en https; dentro de Claude se ignora)
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  try { navigator.serviceWorker.register('sw.js').catch(() => {}); } catch {}
}

const es = document.getElementById('engineStatus');
Promise.all([engines.bot.ready, engines.ana.ready])
  .then(() => { es.classList.add('ok'); es.lastElementChild.textContent = 'Stockfish 18 listo'; })
  .catch((e) => { es.lastElementChild.textContent = 'Motor no disponible'; console.error(e); });
