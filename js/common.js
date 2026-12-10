import { CLS } from './classify.js';
import { esc, sanEs } from './util.js';

// Lista de jugadas en dos columnas. moves[i] = {san, cls?}
export function renderMoves(el, moves, cur, onClick, startTurn = 'w', startNum = 1) {
  const rows = [];
  let i = 0, num = startNum;
  if (startTurn === 'b' && moves.length) { rows.push([num, null, 0]); i = 1; num++; }
  for (; i < moves.length; i += 2) { rows.push([num, i, i + 1 < moves.length ? i + 1 : null]); num++; }
  const cell = (k) => {
    if (k == null || !moves[k]) return '<td></td>';
    const m = moves[k];
    const icon = m.cls && CLS[m.cls] && !['best', 'excellent', 'good', 'book', 'forced'].includes(m.cls)
      ? `<span class="cls-icon c-${m.cls}" style="width:16px;height:16px;font-size:9px">${CLS[m.cls].sym}</span>` : '';
    return `<td><span class="mv ${k === cur ? 'cur' : ''}" data-i="${k}">${icon}${esc(sanEs(m.san))}</span></td>`;
  };
  if (startTurn === 'b' && moves.length) {
    rows[0] = `<tr><td class="n">${rows[0][0]}.</td><td>…</td>${cell(0)}</tr>`;
  }
  el.innerHTML = `<table>${rows.map((r) => (typeof r === 'string' ? r : `<tr><td class="n">${r[0]}.</td>${cell(r[1])}${cell(r[2])}</tr>`)).join('')}</table>`;
  el.querySelectorAll('.mv').forEach((s) => (s.onclick = () => onClick && onClick(+s.dataset.i)));
  const c = el.querySelector('.mv.cur');
  if (c) {
    const r = c.getBoundingClientRect(), er = el.getBoundingClientRect();
    if (r.top < er.top || r.bottom > er.bottom) el.scrollTop += r.top - er.top - el.clientHeight / 2;
  } else if (cur === moves.length - 1 || cur == null) el.scrollTop = el.scrollHeight;
}

export function clsBadgeHtml(cls, big = false) {
  if (!cls || !CLS[cls]) return '';
  return `<span class="cls-icon c-${cls}" ${big ? '' : ''}>${CLS[cls].sym}</span>`;
}

// Gráfica de ventaja (probabilidad de ganar de blancas) a lo largo de la partida
export function renderGraph(svg, wins, cur, marks, onClick) {
  const W = 400, H = 90, n = wins.length;
  if (n < 2) { svg.innerHTML = ''; return; }
  const x = (i) => (i / (n - 1)) * W, y = (v) => H - (v / 100) * H;
  const pts = wins.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
  const dots = marks.map((m) => `<circle cx="${x(m.i)}" cy="${y(wins[m.i])}" r="3.5" fill="var(--c-${m.cls})" stroke="#000" stroke-width=".5"/>`).join('');
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.setAttribute('preserveAspectRatio', 'none');
  svg.innerHTML = `<polygon points="0,${H} ${pts} ${W},${H}" fill="#eee"/><line x1="0" y1="${H / 2}" x2="${W}" y2="${H / 2}" stroke="#888" stroke-dasharray="3 3" stroke-width=".7"/>`
    + (cur != null && cur >= 0 ? `<line x1="${x(cur)}" x2="${x(cur)}" y1="0" y2="${H}" stroke="#7fb069" stroke-width="2"/>` : '') + dots;
  svg.onclick = (e) => {
    const r = svg.getBoundingClientRect();
    const i = Math.round(((e.clientX - r.left) / r.width) * (n - 1));
    onClick && onClick(i);
  };
}
