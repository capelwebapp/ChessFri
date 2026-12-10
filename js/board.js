import { Chessground } from '../lib/chessground.js';
import { CLS } from './classify.js';
import { look, animMs } from './appearance.js';

export function destsOf(chess) {
  const m = new Map();
  for (const mv of chess.moves({ verbose: true })) {
    if (!m.has(mv.from)) m.set(mv.from, []);
    m.get(mv.from).push(mv.to);
  }
  return m;
}

// Tablero reutilizable: chessground + selector de coronación + insignia de clasificación.
export class Board {
  constructor(wrapEl, { orientation = 'white' } = {}) {
    this.wrap = wrapEl;
    this.wrap.classList.add('board-wrap');
    const inner = document.createElement('div');
    this.wrap.appendChild(inner);
    this.orientation = orientation;
    this.onMove = null;
    this.cg = Chessground(inner, {
      orientation,
      coordinates: look().coords !== 'off',
      animation: { enabled: animMs() > 0, duration: animMs() },
      highlight: { lastMove: true, check: true },
      movable: { free: false, showDests: true, events: { after: (o, d) => this._after(o, d) } },
      premovable: { enabled: false },
      draggable: { showGhost: true },
      drawable: { enabled: true, visible: true },
    });
    this.badgeEl = null;
  }
  set(chess, { movable = null, lastMove = null, orientation } = {}) {
    if (orientation) this.orientation = orientation;
    const turn = chess.turn() === 'w' ? 'white' : 'black';
    this.cg.set({
      fen: chess.fen(),
      turnColor: turn,
      orientation: this.orientation,
      check: chess.inCheck() ? turn : false,
      lastMove: lastMove || undefined,
      movable: { color: movable || undefined, dests: movable ? destsOf(chess) : new Map() },
    });
    if (!lastMove) this.cg.set({ lastMove: undefined });
    this.cg.setAutoShapes([]);
    this.clearBadge();
  }
  flip() { this.orientation = this.orientation === 'white' ? 'black' : 'white'; this.cg.set({ orientation: this.orientation }); this._placeBadge(); }
  setOrientation(o) { this.orientation = o; this.cg.set({ orientation: o }); }
  arrows(shapes) { this.cg.setAutoShapes(shapes || []); }
  async _after(orig, dest) {
    const p = this.cg.state.pieces.get(dest);
    let promo;
    if (p && p.role === 'pawn' && (dest[1] === '8' || dest[1] === '1')) promo = await this.askPromotion(p.color);
    this.onMove && this.onMove(orig, dest, promo);
  }
  askPromotion(color) {
    return new Promise((res) => {
      const ov = document.createElement('div');
      ov.className = 'promo';
      const box = document.createElement('div');
      box.className = 'opts';
      for (const [role, c] of [['queen', 'q'], ['rook', 'r'], ['bishop', 'b'], ['knight', 'n']]) {
        const b = document.createElement('i');
        b.className = `pc ${color} ${role}`;
        b.onclick = () => { ov.remove(); res(c); };
        box.appendChild(b);
      }
      ov.appendChild(box);
      this.wrap.appendChild(ov);
    });
  }
  // Insignia (!!, ??, ★…) en la esquina de la casilla de destino, como en las webs de ajedrez
  showBadge(square, cls) {
    this.clearBadge();
    if (!square || !cls || !CLS[cls]) return;
    const el = document.createElement('div');
    el.className = `badge-sq c-${cls}`;
    el.textContent = CLS[cls].sym;
    el.title = CLS[cls].name;
    this.badgeEl = el; this.badgeSq = square;
    this.wrap.appendChild(el);
    this._placeBadge();
  }
  _placeBadge() {
    if (!this.badgeEl) return;
    const f = this.badgeSq.charCodeAt(0) - 97, r = +this.badgeSq[1] - 1;
    const white = this.orientation === 'white';
    const x = white ? f : 7 - f, y = white ? 7 - r : r;
    this.badgeEl.style.left = `${(x + 1) * 12.5}%`;
    this.badgeEl.style.top = `${y * 12.5}%`;
  }
  clearBadge() { if (this.badgeEl) { this.badgeEl.remove(); this.badgeEl = null; } }
}

// Barra de evaluación vertical
export class EvalBar {
  constructor(el) {
    this.el = el;
    el.className = 'evalbar';
    el.innerHTML = '<div class="white"></div><div class="lbl etop"></div><div class="lbl ebot"></div>';
    this.set({ cp: 0 });
  }
  set(ev, orientation = 'white') {
    if (!ev) return;
    this.el.classList.toggle('flip', orientation === 'black');
    let pct, txt;
    if (ev.mate != null) {
      pct = ev.mate > 0 ? 100 : 0;
      txt = ev.mate === 0 ? '#' : 'M' + Math.abs(ev.mate);
      if (ev.mate === 0) pct = ev.winner === 'w' ? 100 : 0;
    } else {
      const cp = ev.cp;
      pct = 50 + 50 * (2 / (1 + Math.exp(-0.004 * cp)) - 1);
      txt = (Math.abs(cp) / 100).toFixed(1);
    }
    pct = Math.max(3, Math.min(97, pct));
    if (ev.mate != null && Math.abs(ev.mate) >= 0) pct = pct > 50 ? 100 : 0;
    this.el.querySelector('.white').style.height = pct + '%';
    const whiteAhead = pct >= 50;
    this.el.querySelector('.etop').textContent = whiteAhead ? '' : txt;
    this.el.querySelector('.ebot').textContent = whiteAhead ? txt : '';
  }
}

export function pieceIcons(list, color) {
  const order = { q: 0, r: 1, b: 2, n: 3, p: 4 };
  const role = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen' };
  const sorted = [...list].sort((a, b) => order[a] - order[b]);
  return sorted.map((p, i) => `${i && sorted[i - 1] !== p ? '<span class="gap"></span>' : ''}<i class="pc ${color} ${role[p]}"></i>`).join('');
}
