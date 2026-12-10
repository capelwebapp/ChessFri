// Logros: se comprueban después de cada guardado y muestran un aviso al conseguirse.
import { BOTS } from './bots.js';
import { LESSONS } from './lessons-data.js';
import { MIDGAME, ENDGAME } from './courses-data.js';
import { store, save, saveHooks, streak, esc } from './util.js';

const wins = (st) => st.games.filter((g) => g.outcome === 'win');
const solved = (st) => st.puzzleHistory.filter((p) => p.ok).length;
const courseDone = (st, list, prefix) => list.every((l) => st.lessons[prefix ? `${prefix}:${l.id}` : l.id]?.done);

export const ACHIEVEMENTS = [
  { id: 'first-game', icon: 'chess_pawn', name: 'Primera partida', desc: 'Termina una partida contra un bot.', test: (st) => st.games.some((g) => g.botId !== 'friend') },
  { id: 'first-win', icon: 'trophy', name: 'Primera victoria', desc: 'Gana una partida a un bot.', test: (st) => wins(st).some((g) => g.botId !== 'friend') },
  { id: 'games-10', icon: 'crossed_swords', name: 'Aficionado', desc: 'Juega 10 partidas.', test: (st) => st.games.length >= 10 },
  { id: 'games-50', icon: 'castle', name: 'Habitual del club', desc: 'Juega 50 partidas.', test: (st) => st.games.length >= 50 },
  { id: 'clean-win', icon: 'sparkles', name: 'Sin red', desc: 'Gana sin deshacer ni pedir pistas.', test: (st) => wins(st).some((g) => g.rated) },
  { id: 'quick-mate', icon: 'bullseye', name: 'Mate fulminante', desc: 'Da jaque mate en menos de 20 jugadas.', test: (st) => wins(st).some((g) => g.why === 'por jaque mate' && g.plies <= 40) },
  { id: 'acc-90', icon: 'light_bulb', name: 'Precisión de maestro', desc: 'Termina una partida con más de 90 % de precisión.', test: (st) => st.games.some((g) => g.acc >= 90 && g.plies >= 20) },
  { id: 'brilliant', icon: 'sparkles', name: '¡Genial!', desc: 'Haz una jugada genial (!!) en una partida.', test: (st) => st.games.some((g) => g.counts?.brilliant) },
  { id: 'blitz-win', icon: 'alarm_clock', name: 'Relámpago', desc: 'Gana una partida con reloj de 3 minutos o menos.', test: (st) => wins(st).some((g) => g.tc && g.tc.base <= 180) },
  { id: 'elo-1000', icon: 'chart_increasing', name: 'ELO 1000', desc: 'Llega a 1000 de ELO contra bots.', test: (st) => (st.elo?.rating || 0) >= 1000 },
  { id: 'elo-1500', icon: 'chart_increasing', name: 'ELO 1500', desc: 'Llega a 1500 de ELO contra bots.', test: (st) => (st.elo?.rating || 0) >= 1500 },
  { id: 'half-zoo', icon: 'medal', name: 'Medio zoo', desc: 'Gana a 6 animales distintos.', test: (st) => BOTS.filter((b) => st.botWins[b.id]).length >= 6 },
  { id: 'full-zoo', icon: 'crown', name: 'Rey del zoo', desc: 'Gana a todos los animales.', test: (st) => BOTS.every((b) => st.botWins[b.id]) },
  { id: 'puz-10', icon: 'puzzle_piece', name: 'Resolutor', desc: 'Resuelve 10 problemas a la primera.', test: (st) => solved(st) >= 10 },
  { id: 'puz-100', icon: 'puzzle_piece', name: 'Cazador de tácticas', desc: 'Resuelve 100 problemas a la primera.', test: (st) => solved(st) >= 100 },
  { id: 'puz-500', icon: 'brain', name: 'Mente táctica', desc: 'Resuelve 500 problemas a la primera.', test: (st) => solved(st) >= 500 },
  { id: 'pr-1200', icon: 'medal', name: 'Problemas 1200', desc: 'Alcanza 1200 de puntuación en problemas.', test: (st) => st.puzzleRating >= 1200 },
  { id: 'pr-1600', icon: 'medal', name: 'Problemas 1600', desc: 'Alcanza 1600 de puntuación en problemas.', test: (st) => st.puzzleRating >= 1600 },
  { id: 'rush-15', icon: 'hourglass_done', name: 'Contrarreloj', desc: 'Resuelve 15 problemas en una contrarreloj.', test: (st) => st.puzzleRushBest >= 15 },
  { id: 'streak-3', icon: 'fire', name: 'En racha', desc: 'Practica 3 días seguidos.', test: () => streak() >= 3 },
  { id: 'streak-7', icon: 'fire', name: 'Semana perfecta', desc: 'Practica 7 días seguidos.', test: () => streak() >= 7 },
  { id: 'streak-30', icon: 'fire', name: 'Imparable', desc: 'Practica 30 días seguidos.', test: () => streak() >= 30 },
  { id: 'course-basics', icon: 'graduation_cap', name: 'Fundamentos', desc: 'Completa el curso de Fundamentos.', test: (st) => courseDone(st, LESSONS) },
  { id: 'course-mid', icon: 'brain', name: 'Estratega', desc: 'Completa el curso de Medio juego.', test: (st) => courseDone(st, MIDGAME, 'mediojuego') },
  { id: 'course-end', icon: 'crown', name: 'Técnico de finales', desc: 'Completa el curso de Finales.', test: (st) => courseDone(st, ENDGAME, 'finales') },
  { id: 'open-10', icon: 'books', name: 'Repertorio', desc: 'Practica 10 aperturas sin errores.', test: (st) => Object.values(st.openings || {}).filter((o) => o.ok).length >= 10 },
  { id: 'mist-10', icon: 'bullseye', name: 'Aprendo de mis errores', desc: 'Supera 10 de tus propios errores.', test: (st) => (st.mistakes || []).filter((m) => m.mastered).length >= 10 },
  { id: 'friend', icon: 'handshake', name: 'Buena compañía', desc: 'Juega una partida contra un amigo.', test: (st) => st.games.some((g) => g.botId === 'friend') },
];

function toast(a) {
  const el = document.createElement('div');
  el.className = 'toast';
  el.innerHTML = `<img src="assets/img/${a.icon}.png" alt=""><div><div class="t1">Logro conseguido</div><b>${esc(a.name)}</b><div class="small muted">${esc(a.desc)}</div></div>`;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 4200);
}

export function checkAchievements(st = store()) {
  st.ach ||= {};
  const fresh = [];
  for (const a of ACHIEVEMENTS) {
    if (st.ach[a.id]) continue;
    try { if (a.test(st)) { st.ach[a.id] = Date.now(); fresh.push(a); } } catch {}
  }
  if (fresh.length) {
    save();
    fresh.forEach((a, i) => setTimeout(() => toast(a), i * 1200));
  }
}
saveHooks.push(() => setTimeout(() => checkAchievements(), 0));
