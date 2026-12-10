// Temas de tablero, juegos de piezas y colores de la app.
import { store, save } from './util.js';

const flat = (light, dark) => ({ kind: 'flat', light, dark });
const tex = (file, light, dark, ext = 'jpg') => ({ kind: 'tex', file: `assets/board/${file}.${ext}`, thumb: `assets/board/${file}.thumbnail.${ext}`, light, dark });

export const BOARDS = {
  verde:     { name: 'Verde',        ...flat('#ebecd0', '#779556') },
  marron:    { name: 'Marrón',       ...flat('#f0d9b5', '#b58863') },
  azul:      { name: 'Azul',         ...flat('#dee3e6', '#8ca2ad') },
  morado:    { name: 'Lavanda',      ...flat('#ece6f3', '#9a83c0') },
  coral:     { name: 'Coral',        ...flat('#f3e3d3', '#d0876d') },
  arena:     { name: 'Arena',        ...flat('#f2e6c9', '#c7a26b') },
  gris:      { name: 'Gris',         ...flat('#e2e2df', '#9a9a95') },
  maple:     { name: 'Arce',         ...tex('maple', '#e9cfa2', '#b9884f') },
  maple2:    { name: 'Arce veteado', ...tex('maple2', '#e8cda0', '#b98d58') },
  wood:      { name: 'Madera',       ...tex('wood', '#d8b483', '#a0703f') },
  wood2:     { name: 'Roble',        ...tex('wood2', '#d9b98c', '#9a6b3e') },
  wood3:     { name: 'Nogal',        ...tex('wood3', '#d7b98f', '#8e623d') },
  wood4:     { name: 'Caoba',        ...tex('wood4', '#cfa77a', '#8b5a35') },
  marble:    { name: 'Mármol verde', ...tex('marble', '#d7dccd', '#6c8c74') },
  bluemarble:{ name: 'Mármol azul',  ...tex('blue-marble', '#e3e8ee', '#8aa3bd') },
  blue2:     { name: 'Hielo',        ...tex('blue2', '#dde6ee', '#7f9bb5') },
  leather:   { name: 'Cuero',        ...tex('leather', '#ece7da', '#c69a3a') },
  olive:     { name: 'Oliva',        ...tex('olive', '#dcdcbd', '#8e9a6a') },
  metal:     { name: 'Metal',        ...tex('metal', '#d9d9d9', '#8c8c8c') },
  canvas:    { name: 'Lienzo',       ...tex('canvas2', '#d9dbe8', '#7d86b8') },
  plastic:   { name: 'Plástico',     ...tex('green-plastic', '#f0f2df', '#82a464', 'png') },
  grey:      { name: 'Pizarra',      ...tex('grey', '#cfcfcf', '#8a8a8a') },
};

export const PIECES = {
  staunty: 'Staunty', cburnett: 'Clásicas', merida: 'Mérida', california: 'California', maestro: 'Maestro',
  cardinal: 'Cardinal', fresca: 'Fresca', alpha: 'Alpha', companion: 'Companion', leipzig: 'Leipzig',
  chessnut: 'Chessnut', fantasy: 'Fantasía', celtic: 'Celta', tatiana: 'Tatiana', gioco: 'Gioco',
  icpieces: 'IC', kosal: 'Kosal', governor: 'Governor',
};

export const APP_THEMES = {
  noche:   { name: 'Noche',   bg: '#302e2b', side: '#262522', panel: '#262421', panel2: '#3a3835', line: '#45423e', text: '#efece6', muted: '#a8a39a', light: false },
  bosque:  { name: 'Bosque',  bg: '#1f2a23', side: '#18211b', panel: '#24312a', panel2: '#2f3f35', line: '#3a4b40', text: '#ecf0e9', muted: '#a2b0a6', light: false },
  madera:  { name: 'Madera',  bg: '#2d241c', side: '#231c15', panel: '#382c21', panel2: '#46382a', line: '#55442f', text: '#f2e9df', muted: '#b8a690', light: false },
  pizarra: { name: 'Pizarra', bg: '#1f2530', side: '#181d26', panel: '#262e3b', panel2: '#313b4b', line: '#3c4759', text: '#e9edf3', muted: '#a0aabb', light: false },
  claro:   { name: 'Claro',   bg: '#f0ede7', side: '#e6e1d8', panel: '#ffffff', panel2: '#f1eee9', line: '#ddd6cb', text: '#2a2722', muted: '#7c766c', light: true },
};

// Modo Afri: todo en rosa (no toca tu configuración; al desactivarlo vuelve la anterior)
export const AFRI = { bg: '#fde6f0', side: '#f8cfe1', panel: '#fff4f9', panel2: '#fbdbe9', line: '#f1b8d1', text: '#5c2142', muted: '#a35d81', light: true, accent: '#e8559a', boardLight: '#fde4ef', boardDark: '#e98cb8' };

export const ACCENTS = { verde: '#81b64c', azul: '#4f8fd6', naranja: '#e58f2a', rosa: '#d9578a', morado: '#8e6bd1', turquesa: '#2fa8a0' };

export const DEFAULT_LOOK = { board: 'maple2', pieces: 'staunty', theme: 'noche', accent: 'verde', coords: 'inside', anim: 'normal', dests: true, lastMove: true, evalInGame: false, chat: true, afri: false };

export function look() {
  const s = store().settings;
  s.look = { ...DEFAULT_LOOK, ...(s.look || {}) };
  return s.look;
}
export function setLook(patch) { Object.assign(look(), patch); save(); applyAppearance(); }

function flatSvg(light, dark) {
  let r = '';
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) if ((x + y) % 2) r += `<rect x='${x}' y='${y}' width='1' height='1'/>`;
  return `url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 8 8' shape-rendering='crispEdges'><rect width='8' height='8' fill='${encodeURIComponent(light)}'/><g fill='${encodeURIComponent(dark)}'>${r}</g></svg>")`;
}
export function boardBg(id) {
  const b = BOARDS[id] || BOARDS.verde;
  return b.kind === 'flat' ? flatSvg(b.light, b.dark) : `url("${new URL(b.file, location.href).href}")`;
}
export function boardThumb(id) {
  const b = BOARDS[id] || BOARDS.verde;
  return b.kind === 'flat' ? flatSvg(b.light, b.dark) : `url("${new URL(b.thumb, location.href).href}")`;
}

const ROLES = { pawn: 'P', knight: 'N', bishop: 'B', rook: 'R', queen: 'Q', king: 'K' };
export function pieceUrl(set, color, role) { return `assets/piece/${set}/${color[0]}${ROLES[role]}.svg`; }

export function applyAppearance() {
  const L = look();
  const afri = !!L.afri;
  const t = afri ? AFRI : (APP_THEMES[L.theme] || APP_THEMES.noche);
  const b = afri ? { light: AFRI.boardLight, dark: AFRI.boardDark } : (BOARDS[L.board] || BOARDS.verde);
  const root = document.documentElement.style;
  root.setProperty('--bg', t.bg); root.setProperty('--side', t.side); root.setProperty('--panel', t.panel);
  root.setProperty('--panel2', t.panel2); root.setProperty('--line', t.line); root.setProperty('--text', t.text); root.setProperty('--muted', t.muted);
  root.setProperty('--accent', afri ? AFRI.accent : (ACCENTS[L.accent] || ACCENTS.verde));
  root.setProperty('--board-img', afri ? flatSvg(AFRI.boardLight, AFRI.boardDark) : boardBg(L.board));
  document.documentElement.classList.toggle('afri', afri);
  document.querySelectorAll('.afri-toggle').forEach((b) => b.classList.toggle('on', afri));
  root.setProperty('--light', b.light); root.setProperty('--dark', b.dark);
  document.documentElement.classList.toggle('light-ui', !!t.light);
  document.documentElement.classList.toggle('no-dests', !L.dests);
  document.documentElement.classList.toggle('no-lastmove', !L.lastMove);
  let st = document.getElementById('pieceStyle');
  if (!st) { st = document.createElement('style'); st.id = 'pieceStyle'; document.head.appendChild(st); }
  st.textContent = Object.keys(ROLES).flatMap((r) => ['white', 'black'].map((c) =>
    `.cg-wrap piece.${r}.${c},.pc.${r}.${c}{background-image:url(${pieceUrl(L.pieces, c, r)})}`)).join('\n');
}

export function toggleAfri(on = !look().afri) {
  setLook({ afri: on });
  if (on) hearts();
  return on;
}
// Lluvia de corazones al activar el modo
function hearts() {
  const box = document.createElement('div');
  box.className = 'hearts';
  const icons = ['💖', '💗', '💕', '🌸', '💞', '✨'];
  for (let i = 0; i < 28; i++) {
    const s = document.createElement('span');
    s.textContent = icons[i % icons.length];
    s.style.left = Math.random() * 100 + 'vw';
    s.style.animationDelay = Math.random() * 0.8 + 's';
    s.style.fontSize = 18 + Math.random() * 22 + 'px';
    box.appendChild(s);
  }
  document.body.appendChild(box);
  setTimeout(() => box.remove(), 3200);
}

export function animMs() { return { off: 0, fast: 90, normal: 180, slow: 320 }[look().anim] ?? 180; }

// Tablero estático pequeño (miniaturas)
export function miniBoard(fen, orientation = 'white') {
  const rows = fen.split(' ')[0].split('/');
  const map = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' };
  let out = '';
  rows.forEach((row, ri) => {
    let fi = 0;
    for (const ch of row) {
      if (/\d/.test(ch)) { fi += +ch; continue; }
      const color = ch === ch.toUpperCase() ? 'white' : 'black';
      const x = orientation === 'white' ? fi : 7 - fi, y = orientation === 'white' ? ri : 7 - ri;
      out += `<i class="pc ${color} ${map[ch.toLowerCase()]}" style="left:${x * 12.5}%;top:${y * 12.5}%"></i>`;
      fi++;
    }
  });
  return `<div class="mini">${out}</div>`;
}
