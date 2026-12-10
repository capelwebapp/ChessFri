// Bots por ELO.
//  - ELO ≥ 1350: Stockfish con su limitador oficial de fuerza (UCI_Elo).
//  - ELO < 1350: Stockfish a poca profundidad + elección "humana" entre sus mejores
//    jugadas (con más azar cuanto menor es el ELO) + algún despiste aleatorio.
import { Chess } from '../lib/chess.js';
import { engines } from './engine.js';
import { isBook } from './classify.js';
import { sleep } from './util.js';

// Cada bot es un animal con su personalidad. Las frases se usan en el chat de la partida.
export const BOTS = [
  { id: 'pio', scene: 'granja', name: 'Pío', animal: 'Pollito', img: 'baby_chick', elo: 250, color: '#f3d36b',
    desc: 'Acaba de salir del cascarón y todo le parece emocionante.',
    lines: { greet: ['¡Pío pío! ¿Jugamos? Todavía me lío con el caballo…', '¡Hola! Me han dicho que los peones van hacia delante. ¿Es verdad?'],
      userBlunder: ['¡Uy! ¿Eso se puede comer? ¡Ñam!', '¡Pío! Creo que te has dejado algo…'], userGreat: ['¡Hala! ¿Cómo has visto eso?', '¡Qué bonito! Quiero aprender a hacer eso.'],
      capture: ['¡Ñam ñam!', '¡Me lo como!'], check: ['¡Jaque! ¿Se dice así?', '¡Toma jaque!'], winning: ['¡Creo que voy ganando! ¡Pío!'], losing: ['Ay, ay, ay… esto se complica.'],
      win: ['¡He ganado! ¡Voy a contárselo a mamá gallina!'], lose: ['¡Bien jugado! La próxima vez practico más.'], draw: ['¿Tablas? ¡Pues un empate!'] } },
  { id: 'bolita', scene: 'madriguera', name: 'Bolita', animal: 'Hámster', img: 'hamster', elo: 400, color: '#f0b38a',
    desc: 'Mueve rapidísimo y a veces se olvida de defender.',
    lines: { greet: ['¡Hola! He comido pipas y estoy listísimo.', '¡Rápido, rápido, que me aburro!'],
      userBlunder: ['¡Para mi despensa!', '¡Gracias por el regalito!'], userGreat: ['¡Eh! ¡Eso no lo he visto venir!', 'Uf, qué jugada.'],
      capture: ['¡A la despensa!', '¡Esta me la guardo!'], check: ['¡Jaque, jaque, jaque!'], winning: ['¡Corre, corre, que gano!'], losing: ['Me estoy mareando con tanta pieza…'],
      win: ['¡Gané! Me voy a dar vueltas en mi rueda.'], lose: ['Vale, vale… ¡revancha ya!'], draw: ['Tablas. ¿Otra?'] } },
  { id: 'saltarin', scene: 'prado', name: 'Saltarín', animal: 'Conejo', img: 'rabbit_face', elo: 600, color: '#d9d4e8',
    desc: 'Le encanta atacar con los caballos, aunque salte sin mirar.',
    lines: { greet: ['¡Mis caballos y yo saltamos muy alto!', '¡Hola! Hoy toca atacar.'],
      userBlunder: ['¡Salto y lo atrapo!', '¡Zanahoria gratis!'], userGreat: ['¡Has saltado más que yo!', '¡Buen salto!'],
      capture: ['¡Brinco y capturo!', '¡Hop!'], check: ['¡Jaque con salto!'], winning: ['¡Mis caballos dominan el tablero!'], losing: ['Creo que he saltado demasiado…'],
      win: ['¡Victoria saltarina!'], lose: ['Me has dejado sin zanahorias. ¡Bien jugado!'], draw: ['Tablas: nadie salta más.'] } },
  { id: 'misi', scene: 'salon', name: 'Misi', animal: 'Gata', img: 'cat_face', elo: 800, color: '#f5b955',
    desc: 'Curiosa y algo presumida. Juega con tus piezas como con un ovillo.',
    lines: { greet: ['Miau. A ver qué sabes hacer.', 'Prrr… prepárate para jugar al gato y al ratón.'],
      userBlunder: ['Miau… qué descuido más tierno.', 'Esa pieza parecía un ratoncito. ¡Zas!'], userGreat: ['Hmm. No está mal… para ser humano.', '¡Miau! Me has sorprendido.'],
      capture: ['¡Zarpazo!', 'Atrapada.'], check: ['Jaque. Miau.'], winning: ['Esto es como jugar con un ovillo.'], losing: ['Se me están erizando los bigotes…'],
      win: ['Miau. Como era de esperar.'], lose: ['Bueno, hoy tenía sueño. Bien jugado.'], draw: ['Tablas. Me voy a dormir la siesta.'] } },
  { id: 'toby', scene: 'parque', name: 'Toby', animal: 'Perro', img: 'dog_face', elo: 1000, color: '#c99a6b',
    desc: 'Leal y entusiasta. Ha aprendido sus primeras tácticas.',
    lines: { greet: ['¡Guau! ¡Qué ganas de jugar contigo!', '¡Hola, amigo! ¿Me lanzas la pelota… digo, el peón?'],
      userBlunder: ['¡Guau! ¡Lo he olido desde lejos!', '¡Hueso gratis!'], userGreat: ['¡Guau, qué jugadón!', '¡Eres el mejor! Bueno, después de mí.'],
      capture: ['¡Te la traigo!', '¡Guau!'], check: ['¡Jaque! ¡Guau, guau!'], winning: ['¡Muevo la cola: voy ganando!'], losing: ['Grrr… esto no pinta bien.'],
      win: ['¡He ganado! ¿Me das una galleta?'], lose: ['¡Buena partida! ¿Jugamos otra?'], draw: ['¡Tablas! Somos un buen equipo.'] } },
  { id: 'rubi', scene: 'bosque', name: 'Rubí', animal: 'Zorra', img: 'fox', elo: 1200, color: '#e9875a',
    desc: 'Astuta. Le encanta tender trampas en la apertura.',
    lines: { greet: ['Hola… ¿te gustan las trampas? A mí sí.', 'Juguemos. Prometo no ser demasiado astuta.'],
      userBlunder: ['Caíste en mi trampa.', 'Je, je. Justo lo que esperaba.'], userGreat: ['Vaya, eres más listo de lo que pensaba.', 'Has esquivado mi trampa. Interesante.'],
      capture: ['Gracias.', 'Esto lo tenía planeado.'], check: ['Jaque. ¿Lo veías venir?'], winning: ['Todo va según mi plan.'], losing: ['Hmm… necesito un plan nuevo.'],
      win: ['La astucia siempre gana.'], lose: ['Bien jugado. Esta vez has sido tú el zorro.'], draw: ['Tablas. Ninguno cayó en la trampa.'] } },
  { id: 'bambu', scene: 'bambu', name: 'Bambú', animal: 'Panda', img: 'panda', elo: 1400, color: '#b8b8d8',
    desc: 'Tranquilo y sólido. Nunca tiene prisa.',
    lines: { greet: ['Hola. Tomemos un té y juguemos tranquilos.', 'Sin prisas. El ajedrez es como el bambú: crece despacio.'],
      userBlunder: ['Mmm… eso no ha sido muy zen.', 'Respira. Un error lo comete cualquiera.'], userGreat: ['Una jugada en armonía. Muy bien.', 'Precioso.'],
      capture: ['Mmm.', 'Paso a paso.'], check: ['Jaque, con calma.'], winning: ['La paciencia da sus frutos.'], losing: ['Mmm… tendré que comer más bambú.'],
      win: ['Gracias por la partida. Ha sido relajante.'], lose: ['Muy bien jugado. Has encontrado la armonía.'], draw: ['Tablas. El equilibrio perfecto.'] } },
  { id: 'pingo', scene: 'hielo', name: 'Pingo', animal: 'Pingüino', img: 'penguin', elo: 1600, color: '#8fb8de',
    desc: 'Elegante y frío como el hielo. Le encantan los finales.',
    lines: { greet: ['Buenas. Espero que te gusten los finales: yo los adoro.', 'Hace un frío perfecto para jugar al ajedrez.'],
      userBlunder: ['Eso ha resbalado como en el hielo.', 'Error frío, castigo frío.'], userGreat: ['Muy elegante.', 'Impecable, como un esmoquin.'],
      capture: ['Gracias.', 'Al agua.'], check: ['Jaque.'], winning: ['Simplificar y ganar el final. Clásico.'], losing: ['Esto se está derritiendo…'],
      win: ['Final técnico, victoria limpia.'], lose: ['Chapó. Has jugado mejor.'], draw: ['Tablas. Muy correcto.'] } },
  { id: 'buho', scene: 'noche', name: 'Doctora Búho', animal: 'Búho', img: 'owl', elo: 1800, color: '#a7825b',
    desc: 'Sabia y teórica. Se sabe todas las aperturas de memoria.',
    lines: { greet: ['Bienvenido. Estudiemos juntos esta partida.', 'Uhu. ¿Qué apertura elegirás hoy?'],
      userBlunder: ['Uhu… eso habrá que analizarlo después.', 'Un error instructivo.'], userGreat: ['¡Excelente! Digno de un libro de texto.', 'Muy profundo. Me impresionas.'],
      capture: ['Como dicen los libros.', 'Uhu.'], check: ['Jaque.'], winning: ['La teoría estaba de mi lado.'], losing: ['Interesante… esto no viene en mis libros.'],
      win: ['Buena partida. Revisa tus errores: así se aprende.'], lose: ['Magnífico. Has superado a la teoría.'], draw: ['Tablas teóricas.'] } },
  { id: 'lobo', scene: 'montana', name: 'Lobo Gris', animal: 'Lobo', img: 'wolf', elo: 2000, color: '#8c9399',
    desc: 'Agresivo. Ataca en manada con todas sus piezas.',
    lines: { greet: ['Auuu. Esta noche hay luna llena.', 'Mis piezas cazan en manada.'],
      userBlunder: ['Huelo la debilidad.', 'La manada no perdona.'], userGreat: ['Eres un rival digno.', 'Grrr… buena jugada.'],
      capture: ['Presa.', 'Auuu.'], check: ['Jaque. Te tengo rodeado.'], winning: ['La caza está terminando.'], losing: ['Un lobo herido es más peligroso…'],
      win: ['La manada ha ganado.'], lose: ['Has vencido a la manada. Respeto.'], draw: ['Tablas. Nos volveremos a ver.'] } },
  { id: 'tigresa', scene: 'selva', name: 'Tigresa', animal: 'Tigre', img: 'tiger_face', elo: 2200, color: '#e8964a',
    desc: 'Feroz y precisa. Calcula todas las variantes.',
    lines: { greet: ['Grrr. No esperes compasión.', 'Veamos de qué estás hecho.'],
      userBlunder: ['Un error. Con eso me basta.', 'Zarpazo.'], userGreat: ['Grrr… muy bien.', 'Esa sí que no la esperaba.'],
      capture: ['Mía.', 'Grrr.'], check: ['Jaque.'], winning: ['Ya huelo la victoria.'], losing: ['Ahora sí estoy enfadada.'],
      win: ['Demasiado fácil.'], lose: ['Me has vencido. Pocas lo consiguen.'], draw: ['Tablas. Te has defendido bien.'] } },
  { id: 'leon', scene: 'sabana', name: 'Rey León', animal: 'León', img: 'lion', elo: 2500, color: '#d9a441',
    desc: 'El rey del tablero. Nivel de gran maestro.',
    lines: { greet: ['Bienvenido a mi reino.', 'Pocos se atreven a desafiar al rey.'],
      userBlunder: ['El reino no perdona los errores.', 'Un descuido fatal.'], userGreat: ['Jugada de rey. Te felicito.', 'Majestuoso.'],
      capture: ['Por el reino.', 'Hmm.'], check: ['Jaque al rey… al tuyo.'], winning: ['El rey nunca se rinde, pero tú deberías.'], losing: ['Imposible…'],
      win: ['Larga vida al rey.'], lose: ['Hoy has sido tú el rey. Increíble.'], draw: ['Tablas. Gobernaremos juntos.'] } },
  { id: 'dragon', scene: 'volcan', name: 'Dragón Ancestral', animal: 'Dragón', img: 'dragon_face', elo: 3200, color: '#4f9e7a',
    desc: 'Stockfish sin límites. Nadie le ha ganado en mil años.',
    lines: { greet: ['Mil años esperando un rival…', 'Arrrgh. Que empiece la partida.'],
      userBlunder: ['Fuego.', 'Lo veía venir hace cuarenta jugadas.'], userGreat: ['Interesante, humano.', 'No está mal… para un mortal.'],
      capture: ['Fuego.', 'Arrrgh.'], check: ['Jaque.'], winning: ['El fuego lo consume todo.'], losing: ['…¿Cómo es posible?'],
      win: ['Otro más para mi colección.'], lose: ['¡¿QUÉ?! Has derrotado al Dragón. Leyenda.'], draw: ['Tablas contra un dragón. Hazañas así se cantan.'] } },
];
export const CUSTOM_BOT = { id: 'custom', scene: 'oceano', name: 'Octavio', animal: 'Pulpo', img: 'octopus', color: '#d77aa8', desc: 'Con ocho brazos puede jugar a cualquier nivel.',
  lines: { greet: ['¡Hola! Hoy juego al nivel que tú elijas.'], userBlunder: ['¡Te pillé con un tentáculo!'], userGreat: ['¡Ocho aplausos!'], capture: ['¡Atrapada!'], check: ['¡Jaque!'], winning: ['Mis tentáculos dominan.'], losing: ['Me estoy enredando…'], win: ['¡Gané!'], lose: ['¡Bien jugado!'], draw: ['Tablas.'] } };
export const FRIEND = { id: 'friend', scene: 'casa', name: 'Amigo', animal: 'Dos jugadores', img: 'handshake', color: '#f2b46b', elo: null,
  desc: 'Jugad los dos en este dispositivo. El tablero se gira solo en cada turno.', lines: { greet: ['¡Que gane el mejor!'] } };
export const botImg = (b) => `assets/img/${b.img}.png`;

function lerp(elo, table) {
  if (elo <= table[0][0]) return table[0].slice(1);
  for (let i = 1; i < table.length; i++) {
    if (elo <= table[i][0]) {
      const a = table[i - 1], b = table[i], t = (elo - a[0]) / (b[0] - a[0]);
      return a.slice(1).map((v, k) => v + (b[k + 1] - v) * t);
    }
  }
  return table[table.length - 1].slice(1);
}
// [elo, profundidad, prob. jugada aleatoria, temperatura (centipeones)]
const LOW = [[200, 1, 0.4, 380], [400, 2, 0.24, 260], [600, 3, 0.14, 170], [800, 4, 0.08, 110], [1000, 5, 0.045, 70], [1200, 6, 0.02, 45], [1350, 7, 0.008, 30]];

const pick = (a) => a[Math.floor(Math.random() * a.length)];
const scoreFor = (turn, l) => {
  const s = l.mate != null ? (l.mate > 0 ? 100000 - l.mate * 100 : -100000 - l.mate * 100) : l.cp;
  return turn === 'w' ? s : -s;
};

export async function botMove(fen, elo, { history = 0 } = {}) {
  const t0 = performance.now();
  const chess = new Chess(fen);
  const turn = chess.turn();
  const legal = chess.moves({ verbose: true });
  const toUci = (m) => m.from + m.to + (m.promotion || '');
  let move;

  // 1) Aperturas variadas: en las primeras jugadas elige entre jugadas de teoría razonables
  if (history < 10 && elo >= 500) {
    const res = await engines.bot.analyse(fen, { depth: 10, multipv: Math.min(5, legal.length) });
    const bestS = scoreFor(turn, res.lines[0]);
    const margin = elo >= 1800 ? 25 : elo >= 1200 ? 40 : 70;
    const ok = res.lines.filter((l) => {
      if (bestS - scoreFor(turn, l) > margin) return false;
      const c = new Chess(fen); c.move({ from: l.move.slice(0, 2), to: l.move.slice(2, 4), promotion: l.move[4] });
      return isBook(c.fen());
    });
    if (ok.length && Math.random() < 0.85) move = pick(ok).move;
  }

  if (!move) {
    if (elo >= 1350) {
      const strong = elo >= 3000;
      const res = await engines.bot.analyse(fen, { movetime: strong ? 1500 : Math.round(250 + elo / 4), elo: strong ? null : Math.min(elo, 3190) });
      move = res.bestmove;
    } else {
      const [depth, pRandom, temp] = lerp(elo, LOW);
      const res = await engines.bot.analyse(fen, { depth: Math.round(depth), multipv: Math.min(8, legal.length) });
      const lines = res.lines;
      const mateIn1 = lines.find((l) => l.mate != null && scoreFor(turn, l) > 0 && Math.abs(l.mate) === 1);
      if (mateIn1 && elo >= 500 && Math.random() < 0.9) move = mateIn1.move;
      else if (Math.random() < pRandom) {
        // Despiste: jugada al azar, con preferencia por capturas y jugadas "naturales"
        const weighted = legal.flatMap((m) => (m.captured || m.san.includes('+') ? [m, m] : [m]));
        move = toUci(pick(weighted));
      } else {
        const best = scoreFor(turn, lines[0]);
        const ws = lines.map((l) => Math.exp(-Math.min(3000, best - scoreFor(turn, l)) / temp));
        let r = Math.random() * ws.reduce((a, b) => a + b, 0);
        for (let i = 0; i < lines.length; i++) { r -= ws[i]; if (r <= 0) { move = lines[i].move; break; } }
        move ||= lines[0].move;
      }
    }
  }
  // Pausa mínima para que no responda "instantáneamente"
  const minThink = 450 + Math.random() * 600;
  const dt = performance.now() - t0;
  if (dt < minThink) await sleep(minThink - dt);
  return move || toUci(pick(legal));
}
