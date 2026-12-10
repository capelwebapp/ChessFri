// Conversación de los bots: narran su jugada y reaccionan a las tuyas.
import { OPENINGS100 } from './openings-data.js';
import { Chess } from '../lib/chess.js';
import { epd, openingOf } from './classify.js';
import { sanEs } from './util.js';

const NAME = { p: 'peón', n: 'caballo', b: 'alfil', r: 'torre', q: 'dama', k: 'rey' };
const pick = (a) => (a && a.length ? a[Math.floor(Math.random() * a.length)] : '');

// Índice de nombres en español de las 100 aperturas (posición → nombre)
let ES = null;
export function spanishOpening(fen) {
  if (!ES) {
    ES = new Map();
    for (const o of OPENINGS100) {
      const c = new Chess();
      try { c.loadPgn(o.moves); ES.set(epd(c.fen()), o); } catch {}
    }
  }
  return ES.get(epd(fen)) || null;
}
export function openingName(fen, onlySpanish = false) {
  const es = spanishOpening(fen);
  if (es) return es.name;
  if (onlySpanish) return null;
  const o = openingOf(fen);
  return o ? o[1] : null;
}
export function openingSentence(fen) {
  const es = spanishOpening(fen);
  if (es) return `Esto es ${/^(Gambito|Ataque|Sistema|Contragambito|Contraataque)/.test(es.name) ? 'el' : 'la'} ${es.name}.`;
  return null;
}

// Texto que acompaña a la jugada del bot, al estilo «e5. Lucho por el centro.»
export function narrate(mv, chess, ply, newOpening) {
  const san = sanEs(mv.san);
  let why = '';
  if (mv.san.startsWith('O-O-O')) why = 'Enroque largo: mi rey a salvo y la torre al centro.';
  else if (mv.san.startsWith('O-O')) why = 'Enroco para proteger a mi rey.';
  else if (mv.promotion) why = '¡Corono!';
  else if (chess.isCheckmate()) why = '¡Jaque mate!';
  else if (mv.captured) why = `Capturo tu ${NAME[mv.captured]}.`;
  else if (chess.inCheck()) why = '¡Jaque!';
  else if (ply < 16 && (mv.piece === 'n' || mv.piece === 'b') && /[18]/.test(mv.from[1])) why = `Desarrollo mi ${NAME[mv.piece]}.`;
  else if (ply < 12 && mv.piece === 'p' && /[de]/.test(mv.to[0])) why = 'Lucho por el centro.';
  else if (ply < 20 && mv.piece === 'q') why = 'Saco la dama.';
  else if (mv.piece === 'p' && /[27]/.test(mv.to[1])) why = 'Mi peón está a punto de coronar.';
  else if (mv.piece === 'r' && ply > 20) why = 'Activo mi torre.';
  else if (mv.piece === 'k' && ply > 40) why = 'En el final, el rey también ataca.';
  let txt = why ? `${san}. ${why}` : `${san}.`;
  if (newOpening) txt += ` ${newOpening}`;
  return txt;
}

export function reaction(bot, kind) { return pick(bot.lines?.[kind]); }
