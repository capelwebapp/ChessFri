// Lecciones originales. Tipos de paso:
//  info:  solo texto + posición (con flechas opcionales)
//  moves: hay que jugar solution[0]; el rival responde solution[1]; etc. (accept = alternativas a la 1ª)
//  mate:  cualquier jugada que dé jaque mate
//  check: cualquier jugada que dé jaque
//  play:  jugar contra el motor hasta cumplir goal ('mate' | 'promote' | 'capture-all')
const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

export const LESSONS = [
  {
    id: 'tablero', icon: 'chess_pawn', level: 'Principiante', title: 'El tablero y las piezas', desc: 'Casillas, coordenadas, piezas y su valor.',
    steps: [
      { type: 'info', fen: START, text: 'El tablero tiene <b>64 casillas</b>. Las columnas van de la <b>a</b> a la <b>h</b> y las filas del <b>1</b> al <b>8</b>. Cada casilla tiene nombre: la marcada es <b>e4</b> (columna e, fila 4).<br><br>Truco: la casilla de la esquina inferior derecha siempre es clara.', shapes: [{ orig: 'e4', brush: 'green' }] },
      { type: 'info', fen: START, text: 'Cada bando tiene 16 piezas: 8 <b>peones</b>, 2 <b>caballos</b>, 2 <b>alfiles</b>, 2 <b>torres</b>, 1 <b>dama</b> y 1 <b>rey</b>.<br><br>Valor aproximado: peón = 1, caballo = 3, alfil = 3, torre = 5, dama = 9. El rey no tiene precio: si le dan jaque mate, se acaba la partida.' },
      { type: 'info', fen: START, text: 'La dama empieza en la casilla de <b>su color</b>: la dama blanca en d1 (clara) y la negra en d8 (oscura). El rey se coloca a su lado.', shapes: [{ orig: 'd1', brush: 'yellow' }, { orig: 'd8', brush: 'yellow' }] },
      { type: 'moves', fen: START, text: 'Las <b>blancas</b> siempre empiezan. Mueve el peón del rey dos casillas: de <b>e2 a e4</b>.', solution: ['e2e4'] },
    ],
  },
  {
    id: 'movimientos', icon: 'castle', level: 'Principiante', title: 'Cómo se mueve cada pieza', desc: 'Torre, alfil, dama, caballo, peón y rey.',
    steps: [
      { type: 'moves', fen: '4k3/8/8/8/3R2p1/8/8/4K3 w - - 0 1', text: 'La <b>torre</b> se mueve en línea recta, horizontal o vertical, tantas casillas como quiera. Captura el peón negro.', solution: ['d4g4'] },
      { type: 'moves', fen: '4k3/8/1p6/8/3B4/8/8/4K3 w - - 0 1', text: 'El <b>alfil</b> se mueve en diagonal. Nunca cambia de color de casilla. Captura el peón.', solution: ['d4b6'] },
      { type: 'moves', fen: '4k3/r7/8/8/3Q4/8/8/4K3 w - - 0 1', text: 'La <b>dama</b> combina torre y alfil: rectas y diagonales. Es la pieza más fuerte. Captura la torre.', solution: ['d4a7'] },
      { type: 'moves', fen: '4k3/8/8/2p5/8/3N4/8/4K3 w - - 0 1', text: 'El <b>caballo</b> salta en forma de «L»: dos casillas en una dirección y una hacia un lado. Es la única pieza que puede saltar por encima de otras. Captura el peón.', solution: ['d3c5'] },
      { type: 'moves', fen: '4k3/8/8/8/3p4/4P3/8/4K3 w - - 0 1', text: 'El <b>peón</b> avanza recto una casilla (dos en su primer movimiento), pero <b>captura en diagonal</b>. Captura el peón negro.', solution: ['e3d4'] },
      { type: 'moves', fen: '4k3/8/8/8/8/8/3n4/4K3 w - - 0 1', text: 'El <b>rey</b> se mueve una casilla en cualquier dirección. Nunca puede ir a una casilla atacada. Captura el caballo, que está sin defender.', solution: ['e1d2'] },
    ],
  },
  {
    id: 'jaque', icon: 'crown', level: 'Principiante', title: 'Jaque, jaque mate y ahogado', desc: 'Cómo se gana (y cómo se empata sin querer).',
    steps: [
      { type: 'check', fen: '4k3/8/8/8/8/8/8/R3K3 w - - 0 1', text: 'Dar <b>jaque</b> es atacar al rey. Da jaque al rey negro con la torre.' },
      { type: 'info', fen: '4k3/8/8/8/8/8/8/R3K3 w - - 0 1', text: 'Cuando te dan jaque tienes tres formas de salir:<br>1. <b>Mover el rey</b> a una casilla segura.<br>2. <b>Tapar</b> el jaque poniendo una pieza en medio.<br>3. <b>Capturar</b> la pieza que da jaque.<br><br>Si no hay ninguna forma, es <b>jaque mate</b> y la partida termina.' },
      { type: 'mate', fen: '6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1', text: 'El rey negro está encerrado por sus propios peones. Da <b>jaque mate</b> en una jugada.' },
      { type: 'mate', fen: '7k/8/6K1/8/8/8/8/5Q2 w - - 0 1', text: 'Tu rey cubre g7 y h7. Da jaque mate con la dama.' },
      { type: 'info', fen: '7k/5Q2/6K1/8/8/8/8/8 b - - 0 1', text: 'Cuidado con el <b>ahogado</b>: aquí juegan las negras, su rey <b>no está en jaque</b> pero no tiene ninguna jugada legal. Eso es <b>tablas</b> (empate), aunque las blancas tengan una dama de más.<br><br>Cuando vayas ganando, comprueba siempre que el rival tenga alguna jugada.' },
    ],
  },
  {
    id: 'especiales', icon: 'sparkles', level: 'Principiante', title: 'Reglas especiales', desc: 'Enroque, coronación y captura al paso.',
    steps: [
      { type: 'moves', fen: 'r3k2r/pppq1ppp/2npbn2/2b1p3/2B1P3/2NPBN2/PPPQ1PPP/R3K2R w KQkq - 0 1', text: 'El <b>enroque</b> mueve el rey dos casillas hacia una torre y la torre salta al otro lado. Protege al rey y activa la torre.<br><br>Solo se puede si ni el rey ni esa torre se han movido, no hay piezas en medio, y el rey no está en jaque ni pasa por casillas atacadas.<br><br>Haz el <b>enroque corto</b>: arrastra el rey de e1 a g1.', solution: ['e1g1'] },
      { type: 'moves', fen: 'r3k2r/pppq1ppp/2npbn2/2b1p3/2B1P3/2NPBN2/PPPQ1PPP/R3K2R w KQkq - 0 1', text: 'Ahora el <b>enroque largo</b>: el rey va de e1 a c1 y la torre de a1 a d1.', solution: ['e1c1'] },
      { type: 'moves', fen: '8/4P2k/8/8/8/8/8/4K3 w - - 0 1', text: 'Cuando un peón llega a la última fila <b>corona</b>: se convierte en dama, torre, alfil o caballo. Casi siempre se elige dama. Corona el peón.', solution: ['e7e8q'] },
      { type: 'moves', fen: '4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 1', text: 'Las negras acaban de jugar su peón de d7 a d5, saltando junto a tu peón de e5. Puedes capturarlo <b>al paso</b>, como si hubiera avanzado solo una casilla: tu peón va a d6. Solo se puede justo en la jugada siguiente.', solution: ['e5d6'] },
    ],
  },
  {
    id: 'valor', icon: 'scroll', level: 'Principiante', title: 'El valor de las piezas', desc: 'Qué capturar y qué no.',
    steps: [
      { type: 'moves', fen: '4k3/8/2q5/8/8/2R2p2/8/4K3 w - - 0 1', text: 'Tu torre puede capturar un peón (1) o la dama (9). Elige bien.', solution: ['c3c6'] },
      { type: 'moves', fen: '4k3/8/4p3/3n3p/8/8/8/3QK3 w - - 0 1', text: 'El caballo de d5 está <b>defendido</b> por el peón de e6: si tu dama lo captura, el peón captura tu dama y pierdes 9 por 3.<br><br>Hay una captura mejor y segura, que además da jaque.', solution: ['d1h5'] },
      { type: 'info', fen: '4k3/8/4p3/3n3p/8/8/8/3QK3 w - - 0 1', text: 'Antes de capturar, pregúntate siempre: <b>¿está defendida esa pieza?</b> y <b>¿qué pierdo si me la devuelven?</b> Contar ataques y defensas es la base para no cometer blunders.' },
    ],
  },
  {
    id: 'mates', icon: 'bullseye', level: 'Básico', title: 'Mates en una jugada', desc: 'Pasillo, coz y mate con la dama.',
    steps: [
      { type: 'mate', fen: '3r2k1/5ppp/8/8/8/8/5PPP/6K1 b - - 0 1', text: '<b>Mate del pasillo</b>: el rey blanco no tiene escapatoria porque sus peones le cierran el paso. Juegan negras: da mate.' },
      { type: 'mate', fen: 'k7/8/1K6/8/8/8/8/7Q w - - 0 1', text: 'El rey blanco controla a7, b7 y b8. Da mate con la dama.' },
      { type: 'mate', fen: '6rk/6pp/8/6N1/8/8/8/6K1 w - - 0 1', text: '<b>Mate de la coz</b>: el rey negro está rodeado por sus propias piezas. Un caballo puede darle mate.' },
    ],
  },
  {
    id: 'horquilla', icon: 'crossed_swords', level: 'Táctica', title: 'La horquilla', desc: 'Atacar dos piezas a la vez.',
    steps: [
      { type: 'moves', fen: 'r3k3/8/8/3N4/8/8/8/4K3 w - - 0 1', text: 'Una <b>horquilla</b> es atacar dos piezas a la vez. El caballo es el rey de las horquillas. Da jaque al rey atacando también la torre.', solution: ['d5c7', 'e8d7', 'c7a8'] },
      { type: 'moves', fen: '4k3/8/8/2n1b3/8/2PP4/8/4K3 w - - 0 1', text: 'Los peones también hacen horquillas. Ataca el caballo y el alfil a la vez (tu peón quedará defendido).', solution: ['d3d4'] },
      { type: 'moves', fen: 'r5k1/6pp/8/8/8/8/8/3QK3 w - - 0 1', text: 'La dama ataca en ocho direcciones. Busca un jaque que también ataque la torre de a8.', solution: ['d1d5', 'g8h8', 'd5a8'] },
    ],
  },
  {
    id: 'clavada', icon: 'magnifying_glass_tilted_left', level: 'Táctica', title: 'Clavada y enfilada', desc: 'Piezas que no se pueden mover.',
    steps: [
      { type: 'moves', fen: '4k3/8/2n5/8/8/8/8/4KB2 w - - 0 1', text: 'Una <b>clavada</b> inmoviliza una pieza porque detrás está otra más valiosa. Clava el caballo contra el rey negro.', solution: ['f1b5'] },
      { type: 'info', fen: '4k3/8/2n5/1B6/8/8/8/4K3 b - - 0 1', text: 'El caballo ya no puede moverse: dejaría a su rey en jaque, y eso es ilegal. Una pieza clavada es una pieza que no defiende nada.' },
      { type: 'moves', fen: '6q1/8/4k3/8/8/8/8/4KB2 w - - 0 1', text: 'La <b>enfilada</b> es al revés: atacas una pieza valiosa y, cuando se aparta, capturas la de detrás. Da jaque al rey para ganar la dama.', solution: ['f1c4', 'e6e5', 'c4g8'] },
    ],
  },
  {
    id: 'descubierto', icon: 'light_bulb', level: 'Táctica', title: 'Ataque descubierto', desc: 'Una pieza se aparta y otra ataca.',
    steps: [
      { type: 'moves', fen: '4k3/8/8/2q5/4N3/8/8/4R2K w - - 0 1', text: 'Tu torre apunta al rey negro, pero tu caballo está en medio. Si el caballo se mueve, la torre da jaque <b>descubierto</b>... y el caballo puede capturar lo que quiera mientras tanto.', solution: ['e4c5'] },
      { type: 'mate', fen: '1r4k1/5ppp/8/8/8/8/1Q3PPP/1R4K1 w - - 0 1', text: 'La torre de b8 es la única defensa de la última fila negra, y la atacas dos veces (dama y torre). Elimínala dando mate.' },
    ],
  },
  {
    id: 'apertura', icon: 'open_book', level: 'Básico', title: 'Principios de apertura', desc: 'Centro, desarrollo y seguridad del rey.',
    steps: [
      { type: 'info', fen: START, text: 'Tres ideas para las primeras jugadas:<br>1. <b>Controla el centro</b> (e4, d4, e5, d5).<br>2. <b>Desarrolla</b> caballos y alfiles antes de mover dos veces la misma pieza.<br>3. <b>Enroca pronto</b> para poner el rey a salvo.<br><br>Y evita sacar la dama demasiado pronto: el rival la ataca ganando tiempo.', shapes: [{ orig: 'e4', brush: 'green' }, { orig: 'd4', brush: 'green' }, { orig: 'e5', brush: 'green' }, { orig: 'd5', brush: 'green' }] },
      { type: 'moves', fen: START, text: 'Ocupa el centro con el peón de rey.', solution: ['e2e4'], accept: ['d2d4'] },
      { type: 'moves', fen: 'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq e6 0 2', text: 'Las negras responden e5. Desarrolla el caballo de rey atacando su peón.', solution: ['g1f3'] },
      { type: 'moves', fen: 'r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3', text: 'Las negras defienden con el caballo. Desarrolla el alfil de rey a una casilla activa (c4 apunta a f7, el punto débil de las negras).', solution: ['f1c4'], accept: ['f1b5'] },
      { type: 'moves', fen: 'r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4', text: 'Ya puedes enrocar. ¡Pon tu rey a salvo!', solution: ['e1g1'] },
    ],
  },
  {
    id: 'valoraciones', icon: 'trophy', level: 'Guía', title: 'Entender las valoraciones', desc: 'Qué significan genial, blunder, imprecisión…',
    steps: [
      { type: 'info', fen: START, text: 'Tras cada partida puedes pedir una <b>revisión</b>. El motor calcula tu <b>probabilidad de ganar</b> antes y después de cada jugada:<br><br><span class="t-best">★ Mejor</span>: la jugada del motor.<br><span class="t-excellent">✓ Excelente</span>: pierde menos de un 2 %.<br><span class="t-good">✓ Buena</span>: pierde menos de un 5 %.<br><span class="t-inaccuracy">?! Imprecisión</span>: 5–10 %.<br><span class="t-mistake">? Error</span>: 10–20 %.<br><span class="t-blunder">?? Blunder</span>: más de un 20 %.' },
      { type: 'info', fen: START, text: '<span class="t-brilliant">!! Genial</span>: entregas material (una pieza queda colgando) y aun así es la mejor jugada.<br><span class="t-great">! Muy buena</span>: era la única jugada que mantenía la posición.<br><span class="t-miss">✗ Oportunidad perdida</span>: el rival se equivocó y no lo castigaste.<br><span class="t-book">📖 Teoría</span>: jugada conocida de apertura.<br><br>La <b>precisión</b> (0–100) resume lo cerca que jugaste de la perfección.' },
    ],
  },
];
