// Clasificación de jugadas y precisión.
// Idea: convertir la evaluación del motor en "probabilidad de ganar" (0-100 %) y medir
// cuánta probabilidad pierde cada jugada respecto a la mejor posible.
import { Chess } from '../lib/chess.js';

export const CLS = {
  brilliant:  { sym: '!!', name: 'Genial',               desc: 'Un sacrificio que además es la mejor jugada.' },
  great:      { sym: '!',  name: 'Muy buena',            desc: 'La única jugada buena de la posición.' },
  best:       { sym: '★',  name: 'Mejor',                desc: 'La jugada que elige el motor.' },
  excellent:  { sym: '✓',  name: 'Excelente',            desc: 'Casi tan buena como la mejor.' },
  good:       { sym: '✓',  name: 'Buena',                desc: 'Correcta, aunque había algo mejor.' },
  book:       { sym: '📖', name: 'Teoría',               desc: 'Jugada conocida de apertura.' },
  forced:     { sym: '□',  name: 'Forzada',              desc: 'Era la única jugada legal.' },
  inaccuracy: { sym: '?!', name: 'Imprecisión',          desc: 'Empeora algo tu posición.' },
  mistake:    { sym: '?',  name: 'Error',                desc: 'Empeora bastante tu posición.' },
  miss:       { sym: '✗',  name: 'Oportunidad perdida',  desc: 'El rival se equivocó y no lo aprovechaste.' },
  blunder:    { sym: '??', name: 'Blunder',              desc: 'Error grave: cambia el resultado de la partida.' },
};
export const CLS_ORDER = ['brilliant', 'great', 'best', 'excellent', 'good', 'book', 'inaccuracy', 'mistake', 'miss', 'blunder'];

const VAL = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };

// Probabilidad de ganar para las BLANCAS (fórmula de Lichess)
export function whiteWin(ev) {
  if (!ev) return 50;
  if (ev.mate != null) return ev.mate > 0 ? 100 : ev.mate < 0 ? 0 : (ev.winner === 'w' ? 100 : 0);
  return 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * ev.cp)) - 1);
}
export const winFor = (color, ev) => (color === 'w' ? whiteWin(ev) : 100 - whiteWin(ev));

export function epd(fen) { return fen.split(' ').slice(0, 4).join(' '); }
export function openingOf(fen) {
  const v = window.OPENINGS && window.OPENINGS[epd(fen)];
  return v || null;
}
export function isBook(fen) { return !!window.OPENINGS && epd(fen) in window.OPENINGS; }

export function fmtEval(ev) {
  if (!ev) return '';
  if (ev.mate != null) return ev.mate === 0 ? '#' : (ev.mate > 0 ? '+' : '-') + 'M' + Math.abs(ev.mate);
  const v = ev.cp / 100;
  return (v > 0 ? '+' : '') + v.toFixed(2);
}

// Evaluación "estática" de posiciones terminadas (el motor no las analiza)
export function terminalEval(chess) {
  if (chess.isCheckmate()) return { mate: 0, cp: null, winner: chess.turn() === 'w' ? 'b' : 'w', pv: [], move: null };
  if (chess.isDraw() || chess.isStalemate()) return { cp: 0, mate: null, pv: [], move: null };
  return null;
}

// ¿La jugada deja material colgando (pieza de valor ≥3) a propósito?
export function isSacrifice(fenBefore, uci) {
  const c = new Chess(fenBefore);
  let mv;
  try { mv = c.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] }); } catch { return false; }
  const gained = (mv.captured ? VAL[mv.captured] : 0) + (mv.promotion ? VAL[mv.promotion] - 1 : 0);
  if (c.isCheckmate()) return false;
  for (const m of c.moves({ verbose: true })) {
    if (!m.captured) continue;
    const victim = VAL[m.captured];
    if (victim < 3) continue;
    const c2 = new Chess(c.fen());
    c2.move(m);
    const canRecapture = c2.moves({ verbose: true }).some((x) => x.to === m.to);
    const net = canRecapture ? victim - VAL[m.piece] : victim;
    if (net >= 2 && victim - gained >= 2) return true;
  }
  return false;
}

/*
 Clasifica una jugada.
  fenBefore: posición antes de mover
  uci: jugada hecha (e2e4)
  before: análisis de fenBefore (lines con multipv 2)
  afterEv: mejor línea en la posición resultante
  prev: {uci, cls} de la jugada anterior del rival (para "oportunidad perdida")
 Devuelve {cls, loss, wpBefore, wpAfter, bestUci}
*/
export function classifyMove({ fenBefore, uci, before, afterEv, prev, fenAfter, ply }) {
  const mover = fenBefore.split(' ')[1];
  const c = new Chess(fenBefore);
  const legal = c.moves({ verbose: true });
  const best = before.lines[0];
  const wpBefore = winFor(mover, best);
  const wpAfter = winFor(mover, afterEv);
  const loss = Math.max(0, wpBefore - wpAfter);
  const bestUci = best?.move || null;
  const isBest = bestUci && bestUci.slice(0, 4) === uci.slice(0, 4) && (bestUci[4] || 'q') === (uci[4] || 'q');
  const out = (cls) => ({ cls, loss, wpBefore, wpAfter, bestUci, bestPv: best?.pv || [] });

  if (legal.length === 1) return out('forced');
  if (ply < 30 && fenAfter && isBook(fenAfter) && loss < 6) return out('book');

  if (loss <= 2 || isBest) {
    const matingAttack = afterEv && afterEv.mate != null && (mover === 'w' ? afterEv.mate > 0 : afterEv.mate < 0);
    if (wpAfter >= 45 && (wpBefore <= 96 || matingAttack) && isSacrifice(fenBefore, uci)) return out('brilliant');
    const second = before.lines[1];
    if (second && (isBest || loss <= 1)) {
      const wpSecond = winFor(mover, second);
      const isRecapture = prev && prev.captured && prev.to === uci.slice(2, 4);
      if (wpBefore - wpSecond >= 18 && wpBefore <= 97 && !isRecapture) return out('great');
    }
  }
  if (isBest || loss <= 0.3) return out('best');
  if (loss <= 2) return out('excellent');
  if (loss <= 5) return out('good');
  const prevBad = prev && (prev.cls === 'mistake' || prev.cls === 'blunder');
  if (loss > 20) return out('blunder');
  if (prevBad && loss >= 5) return out('miss');
  if (loss <= 10) return out('inaccuracy');
  return out('mistake');
}

// Precisión por jugada (fórmula de Lichess) y media de la partida
export function moveAccuracy(loss) {
  return Math.max(0, Math.min(100, 103.1668 * Math.exp(-0.04354 * loss) - 3.1669));
}
export function gameAccuracy(losses) {
  if (!losses.length) return null;
  const acc = losses.map(moveAccuracy);
  const mean = acc.reduce((a, b) => a + b, 0) / acc.length;
  const harm = acc.length / acc.reduce((a, b) => a + 1 / Math.max(b, 5), 0);
  return (mean + harm) / 2;
}
// Rendimiento orientativo a partir de la precisión (aproximación propia, no oficial)
export function perfFromAccuracy(acc) {
  if (acc == null) return null;
  const pts = [[30, 250], [50, 500], [60, 700], [70, 1000], [78, 1300], [84, 1600], [88, 1900], [92, 2200], [95, 2500], [98, 2900]];
  if (acc <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) {
    if (acc <= pts[i][0]) {
      const [a0, e0] = pts[i - 1], [a1, e1] = pts[i];
      return Math.round((e0 + (e1 - e0) * (acc - a0) / (a1 - a0)) / 50) * 50;
    }
  }
  return 3000;
}

export function explain(r, san, bestSan) {
  const { cls } = r;
  const base = {
    brilliant: `${san} es una jugada genial: entregas material y aun así es lo mejor.`,
    great: `${san} es la única jugada que mantiene la posición. ¡Bien visto!`,
    best: `${san} es la mejor jugada.`,
    excellent: `${san} es excelente.`,
    good: `${san} es una buena jugada.`,
    book: `${san} es teoría de aperturas.`,
    forced: `${san} era la única jugada legal.`,
    inaccuracy: `${san} es una imprecisión.`,
    mistake: `${san} es un error.`,
    miss: `${san} deja escapar la oportunidad que te dio el rival.`,
    blunder: `${san} es un blunder.`,
  }[cls];
  const showBest = ['good', 'inaccuracy', 'mistake', 'miss', 'blunder', 'excellent'].includes(cls) && bestSan && bestSan !== san;
  return base + (showBest ? ` La mejor era ${bestSan}.` : '');
}
