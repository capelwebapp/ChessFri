// Cursos de Medio juego y Finales.
// Tipos nuevos además de los de lessons-data.js:
//  best:   el motor valora tu jugada; vale cualquier jugada buena (them = jugada temática para la pista)
//  puzzle: problema real de la base de Lichess elegido por temas y puntuación
//  play goal 'hold': aguanta N jugadas del motor sin perder (plies)
//  practice: true → botón para jugar la posición contra un bot

export const MIDGAME = [
  {
    id: 'pensar', level: 'Medio juego', icon: 'brain', title: 'Cómo pensar en el medio juego', desc: 'Una rutina de preguntas para cada jugada.',
    steps: [
      { type: 'info', fen: 'r1bq1rk1/pp3ppp/2n1pb2/3n4/3P4/2NB1N2/PP3PPP/R1BQR1K1 w - - 6 11', text: 'Cuando se acaba la teoría empieza el medio juego. Antes de cada jugada, repasa esta lista:<br><br>1. <b>¿Qué quiere el rival?</b> Mira su última jugada: ¿qué amenaza?<br>2. <b>Jaques, capturas y amenazas</b>: las jugadas forzadas, primero las tuyas.<br>3. <b>Piezas sin defender</b>: las tuyas y las suyas.<br>4. <b>Tu peor pieza</b>: si no hay táctica, mejora la pieza que menos trabaja.<br>5. <b>El plan</b>: lo marca la estructura de peones.' },
      { type: 'puzzle', themes: ['hangingPiece', 'middlegame'], max: 1100, text: 'Paso 3 de la lista: hay una pieza sin defender. Encuéntrala.' },
      { type: 'puzzle', themes: ['fork', 'middlegame'], max: 1300, text: 'Paso 2: busca un jaque o una captura que ataque dos cosas a la vez.' },
      { type: 'puzzle', themes: ['defensiveMove', 'middlegame'], max: 1500, text: 'Paso 1: antes de atacar, mira qué amenaza el rival. Aquí toca <b>defender</b> con precisión.' },
    ],
  },
  {
    id: 'puestos', level: 'Medio juego', icon: 'castle', title: 'Puestos avanzados', desc: 'Casillas fuertes para tus caballos.',
    steps: [
      { type: 'info', fen: 'r1bqkb1r/5p1p/p1np1p2/1p2p3/4P3/N1N5/PPP2PPP/R2QKB1R w KQkq - 0 10', text: 'Un <b>puesto avanzado</b> es una casilla en campo rival que <b>ningún peón enemigo puede atacar</b>. Un caballo ahí es una pieza monstruosa: no se puede echar y controla todo a su alrededor.<br><br>Aquí, tras …e5 y …d6, la casilla <b>d5</b> ya no puede ser atacada por peones negros.', shapes: [{ orig: 'd5', brush: 'green' }] },
      { type: 'best', them: 'Nd5', fen: 'r1bqkb1r/5p1p/p1np1p2/1p2p3/4P3/N1N5/PPP2PPP/R2QKB1R w KQkq - 0 10', text: 'Ocupa el puesto avanzado.', practice: true },
      { type: 'info', fen: 'r1bqkb1r/5p1p/p1np1p2/1p1Np3/4P3/N7/PPP2PPP/R2QKB1R b KQkq - 1 10', text: 'El caballo en d5 domina el tablero. Si las negras lo cambian por un alfil, otra pieza blanca ocupará la casilla. <b>Regla</b>: los caballos necesitan puntos de apoyo; los alfiles, diagonales abiertas.' },
    ],
  },
  {
    id: 'columnas', level: 'Medio juego', icon: 'crossed_swords', title: 'Columnas abiertas y séptima fila', desc: 'Dónde colocar las torres.',
    steps: [
      { type: 'info', fen: 'r4rk1/pp1bqppp/2n1pn2/8/2B5/2N1PN2/PP2QPPP/R4RK1 w - - 0 13', text: 'Las torres necesitan <b>columnas abiertas</b> (sin peones) para entrar en juego. La columna <b>d</b> está abierta: quien la controle primero tendrá ventaja.' },
      { type: 'best', them: 'Rfd1', fen: 'r4rk1/pp1bqppp/2n1pn2/8/2B5/2N1PN2/PP2QPPP/R4RK1 w - - 0 13', text: 'Coloca una torre en la columna abierta (o haz otra jugada útil de desarrollo).', practice: true },
      { type: 'best', them: 'Rd7', fen: '6k1/pp3pp1/7p/8/8/8/PP3PPP/3R2K1 w - - 0 1', text: 'Una torre en la <b>séptima fila</b> ataca los peones rivales desde atrás y encierra al rey. Llévala allí.' },
      { type: 'puzzle', themes: ['rookEndgame'], min: 900, max: 1300, text: 'Practica la actividad de torre en esta posición real.' },
    ],
  },
  {
    id: 'estructuras', level: 'Medio juego', icon: 'mountain', title: 'Estructuras de peones', desc: 'Peón aislado, peones pasados y planes.',
    steps: [
      { type: 'info', fen: 'r1bq1rk1/pp3ppp/2n1pb2/3n4/3P4/2NB1N2/PP3PPP/R1BQR1K1 w - - 6 11', text: 'El blanco tiene un <b>peón aislado</b> en d4 (sin peones vecinos en las columnas c y e).<br><br>• Es <b>débil</b> en el final: nadie lo defiende con peones.<br>• Pero da <b>actividad</b> en el medio juego: casillas e5 y c5 para los caballos y columnas semiabiertas.<br><br>Con peón aislado: <b>ataca</b> antes de que lleguen los finales.', shapes: [{ orig: 'd4', brush: 'yellow' }] },
      { type: 'best', them: 'Be4', fen: 'r1bq1rk1/pp3ppp/2n1pb2/3n4/3P4/2NB1N2/PP3PPP/R1BQR1K1 w - - 6 11', text: 'Activa tus piezas. Idea típica: el alfil a e4 presiona d5 y prepara una batería contra h7.', practice: true },
      { type: 'info', fen: '6k1/5pp1/1P5p/8/8/8/r4PPP/1R4K1 w - - 0 1', text: 'Un <b>peón pasado</b> no tiene peones rivales delante ni en columnas vecinas. «Los peones pasados deben empujarse» (Nimzowitsch): cada paso obliga al rival a vigilarlo.' },
      { type: 'best', them: 'b7', fen: '6k1/5pp1/1P5p/8/8/8/r4PPP/1R4K1 w - - 0 1', text: 'Empuja tu peón pasado: tu torre lo apoya desde atrás.' },
      { type: 'puzzle', themes: ['advancedPawn'], max: 1400, text: 'Un peón muy avanzado decide esta posición.' },
    ],
  },
  {
    id: 'ataque', level: 'Medio juego', icon: 'fire', title: 'Ataque al rey', desc: 'Sacrificios clásicos y avalanchas de peones.',
    steps: [
      { type: 'info', fen: 'r1b2rk1/ppqn1ppp/2n1p3/2bpP3/8/2PB1N2/PP1N1PPP/R1BQ1RK1 w - - 1 11', text: 'El <b>regalo griego</b> es el sacrificio de alfil en h7. Funciona cuando: el alfil apunta a h7, un caballo puede ir a g5, la dama puede llegar a h5, y no hay caballo negro en f6 para defender.<br><br>Aquí se cumplen todas las condiciones.' },
      { type: 'best', them: 'Bxh7+', fen: 'r1b2rk1/ppqn1ppp/2n1p3/2bpP3/8/2PB1N2/PP1N1PPP/R1BQ1RK1 w - - 1 11', text: 'Juega el regalo griego.' },
      { type: 'info', fen: '2rq1rk1/pp1bppbp/3p1np1/4n3/3NP3/1BN1BP2/PPPQ2PP/2KR3R w - - 9 12', text: 'Con <b>enroques opuestos</b> (blancas largo, negras corto), los dos bandos lanzan sus peones contra el rey rival. Gana quien llega primero. Los peones de h y g abren columnas contra el enroque negro.' },
      { type: 'best', them: 'h4', fen: '2rq1rk1/pp1bppbp/3p1np1/4n3/3NP3/1BN1BP2/PPPQ2PP/2KR3R w - - 9 12', text: 'Empieza la avalancha de peones (o asegura antes tu rey).', practice: true },
      { type: 'puzzle', themes: ['kingsideAttack'], max: 1500, text: 'Remata el ataque al rey.' },
    ],
  },
  {
    id: 'profilaxis', level: 'Medio juego', icon: 'light_bulb', title: 'Profilaxis y cambios', desc: 'Prevenir antes que curar, y cuándo cambiar piezas.',
    steps: [
      { type: 'info', fen: 'r2q1rk1/pp2ppbp/3pbnp1/8/3BP3/2N2P2/PPPQ2PP/2KR1B1R w - - 1 11', text: '<b>Profilaxis</b> es impedir los planes del rival antes de que ocurran. Pregúntate: «si fuera su turno, ¿qué haría?».<br><br>Aquí las negras quieren abrir la columna c y la diagonal del alfil de g7 contra tu rey en c1.' },
      { type: 'best', them: 'Kb1', fen: 'r2q1rk1/pp2ppbp/3pbnp1/8/3BP3/2N2P2/PPPQ2PP/2KR1B1R w - - 1 11', text: 'Haz una jugada profiláctica que ponga tu rey a salvo.' },
      { type: 'info', fen: '3q2k1/5pp1/7p/8/8/2N5/5PPP/3Q2K1 w - - 0 1', text: '<b>¿Cuándo cambiar piezas?</b><br>• Con ventaja de material: cambia piezas (no peones). Cada cambio acerca un final ganado.<br>• Si vas perdiendo o atacas: evita los cambios.<br>• Cambia tus piezas malas por las buenas del rival.' },
      { type: 'best', them: 'Qxd8+', fen: '3q2k1/5pp1/7p/8/8/2N5/5PPP/3Q2K1 w - - 0 1', text: 'Tienes un caballo de más. Simplifica la posición.' },
    ],
  },
  {
    id: 'tacticas', level: 'Medio juego', icon: 'bullseye', title: 'Tácticas del medio juego', desc: 'Desviación, atracción, eliminar al defensor…',
    steps: [
      { type: 'info', fen: 'r1bq1rk1/pp3ppp/2n1pb2/3n4/3P4/2NB1N2/PP3PPP/R1BQR1K1 w - - 6 11', text: 'Las tácticas deciden la mayoría de partidas hasta 2000 de ELO. Patrones clave:<br>• <b>Desviación</b>: obligar a una pieza a abandonar su tarea defensiva.<br>• <b>Atracción</b>: llevar una pieza rival a una casilla mala.<br>• <b>Eliminar al defensor</b>: capturar la pieza que protege algo.<br>• <b>Ataque descubierto</b>: mover una pieza para que otra ataque.' },
      { type: 'puzzle', themes: ['deflection', 'middlegame'], max: 1500, text: '<b>Desviación</b>: aparta al defensor.' },
      { type: 'puzzle', themes: ['capturingDefender'], max: 1700, text: '<b>Eliminar al defensor</b>: captura la pieza clave.' },
      { type: 'puzzle', themes: ['attraction', 'middlegame'], max: 1600, text: '<b>Atracción</b>: lleva al rey o a una pieza a una casilla fatal.' },
      { type: 'puzzle', themes: ['discoveredAttack', 'middlegame'], max: 1400, text: '<b>Ataque descubierto</b>.' },
      { type: 'puzzle', themes: ['pin', 'middlegame'], max: 1500, text: '<b>Clavada</b>: aprovecha la pieza que no se puede mover.' },
    ],
  },
];

export const ENDGAME = [
  {
    id: 'reypeon', level: 'Finales', icon: 'chess_pawn', title: 'Rey y peón contra rey', desc: 'Oposición y casillas clave.',
    steps: [
      { type: 'info', fen: '8/8/4k3/8/4K3/8/8/8 w - - 0 1', text: 'Los reyes están en <b>oposición</b>: enfrentados con una casilla en medio. Quien <b>no</b> tiene que mover «tiene la oposición»: el otro rey debe ceder el paso.<br><br>En los finales de peón, ganar la oposición decide si el peón corona.' },
      { type: 'info', fen: '8/8/4k3/8/3K4/3P4/8/8 w - - 0 1', text: '<b>Casillas clave</b>: si tu rey llega a una de las casillas marcadas (dos filas delante del peón), el peón corona siempre, juegue lo que juegue el rival.', shapes: [{ orig: 'c5', brush: 'green' }, { orig: 'd5', brush: 'green' }, { orig: 'e5', brush: 'green' }] },
      { type: 'best', them: 'Kc5', fen: '8/8/4k3/8/3K4/3P4/8/8 w - - 0 1', text: 'Lleva tu rey hacia una casilla clave. ¡Ojo! Solo algunas jugadas ganan; las demás son tablas.' },
      { type: 'play', goal: 'promote', fen: '4k3/8/4K3/4P3/8/8/8/8 w - - 0 1', text: 'Con el rey en la sexta fila delante del peón, gana siempre. Corona el peón. Pista: no empujes el peón antes de tiempo, usa el rey.' },
      { type: 'best', them: 'Kf7', fen: '8/4k3/8/4PK2/8/8/8/8 b - - 0 1', text: 'Ahora defiendes con negras. Solo hay una jugada que hace tablas: <b>toma la oposición</b>.' },
      { type: 'play', goal: 'hold', plies: 24, fen: '8/4k3/8/4PK2/8/8/8/8 b - - 0 1', text: 'Ahora aguanta las tablas contra el motor desde la misma posición: mantén tu rey delante del peón y toma la oposición cada vez.' },
    ],
  },
  {
    id: 'cuadrado', level: 'Finales', icon: 'hourglass_done', title: 'La regla del cuadrado', desc: '¿Alcanza el rey al peón?',
    steps: [
      { type: 'info', fen: '8/8/8/8/p7/8/8/4K2k w - - 0 1', text: '<b>Regla del cuadrado</b>: imagina un cuadrado desde el peón hasta su casilla de coronación (aquí a4–d4–d1–a1). Si tu rey puede entrar en ese cuadrado en su turno, alcanza al peón.', shapes: [{ orig: 'a4', dest: 'd4', brush: 'paleGreen' }, { orig: 'd4', dest: 'd1', brush: 'paleGreen' }] },
      { type: 'play', goal: 'capture-all', fen: '8/8/8/8/p7/8/8/4K2k w - - 0 1', text: 'Alcanza y captura el peón negro antes de que corone.' },
      { type: 'puzzle', themes: ['pawnEndgame'], max: 1300, text: 'Aplica lo aprendido en este final de peones real.' },
    ],
  },
  {
    id: 'torres', level: 'Finales', icon: 'castle', title: 'Finales de torres', desc: 'Lucena y Philidor: las dos posiciones que hay que saber.',
    steps: [
      { type: 'info', fen: '1K6/1P1k4/8/8/8/8/r7/2R5 w - - 0 1', text: 'Los finales de torres son los más frecuentes. La <b>posición de Lucena</b> se gana «construyendo un puente»: la torre se coloca en la cuarta fila para tapar los jaques laterales cuando el rey salga de delante del peón.' },
      { type: 'play', goal: 'promote', fen: '1K6/1P1k4/8/8/8/8/r7/2R5 w - - 0 1', text: 'Gana la posición de Lucena: primero aleja al rey negro con un jaque (Td1+), luego torre a la 4ª fila (Td4) y saca tu rey.' },
      { type: 'info', fen: '3k4/7R/1r6/3PK3/8/8/8/8 b - - 0 1', text: 'Defensa de <b>Philidor</b>: con el rey delante del peón, la torre defensora se queda en la <b>sexta fila</b> (tercera para las negras) impidiendo que el rey blanco avance. Cuando el peón llegue a la sexta, la torre se va atrás a dar jaques.' },
      { type: 'play', goal: 'hold', plies: 30, fen: '3k4/7R/1r6/3PK3/8/8/8/8 b - - 0 1', text: 'Aguanta las tablas con la defensa de Philidor: mantén la torre en la sexta fila.' },
      { type: 'puzzle', themes: ['rookEndgame'], min: 1300, max: 1700, text: 'Final de torres real: encuentra el plan ganador.' },
    ],
  },
  {
    id: 'mates', level: 'Finales', icon: 'crown', title: 'Mates básicos', desc: 'Escalera, dama y torre contra el rey solo.',
    steps: [
      { type: 'play', goal: 'mate', fen: '8/8/8/8/4k3/8/8/R3K2R w - - 0 1', text: '<b>Mate de la escalera</b>: las dos torres empujan al rey fila a fila, como subiendo una escalera. Una corta la fila y la otra da jaque.' },
      { type: 'play', goal: 'mate', fen: '8/8/8/4k3/8/8/8/3QK3 w - - 0 1', text: '<b>Dama y rey contra rey.</b> Usa la dama para encerrar al rey en una caja cada vez más pequeña (a un salto de caballo de él), llévalo al borde y trae tu rey. ¡Cuidado con el ahogado!' },
      { type: 'play', goal: 'mate', fen: '8/8/8/4k3/8/8/8/R3K3 w - - 0 1', text: '<b>Torre y rey contra rey.</b> La torre corta al rey por filas o columnas y tu rey se coloca enfrente del suyo para empujarlo hacia el borde.' },
    ],
  },
  {
    id: 'reyactivo', level: 'Finales', icon: 'trophy', title: 'El rey en el final', desc: 'Activa el rey y aprovecha los peones pasados.',
    steps: [
      { type: 'info', fen: '8/p4kpp/8/8/8/8/P4PPP/6K1 w - - 0 1', text: 'En el medio juego el rey se esconde; en el final <b>es una pieza de ataque</b>. Sin damas en el tablero, llévalo al centro cuanto antes.' },
      { type: 'best', them: 'Kf1', fen: '8/p4kpp/8/8/8/8/P4PPP/6K1 w - - 0 1', text: 'Activa tu rey hacia el centro (o haz otra jugada útil).' },
      { type: 'puzzle', themes: ['pawnEndgame'], min: 1300, max: 1700, text: 'Final de peones: cada tiempo cuenta.' },
      { type: 'puzzle', themes: ['promotion', 'endgame'], max: 1400, text: 'Lleva un peón a coronar.' },
      { type: 'puzzle', themes: ['zugzwang'], max: 1600, text: '<b>Zugzwang</b>: el rival estaría bien si pudiera pasar, pero tiene que mover y empeorar.' },
    ],
  },
];

export const COURSES = {
  fundamentos: { title: 'Fundamentos', icon: 'graduation_cap', coach: { name: 'Profesora Tortuga', img: 'turtle' }, desc: 'Reglas, piezas, mates y tácticas básicas.' },
  mediojuego: { title: 'Medio juego', icon: 'brain', coach: { name: 'Doctora Búho', img: 'owl' }, desc: 'Planes, estructuras, ataque y profilaxis.' },
  finales: { title: 'Finales', icon: 'crown', coach: { name: 'Pingo', img: 'penguin' }, desc: 'Oposición, cuadrado, torres y mates básicos.' },
};
