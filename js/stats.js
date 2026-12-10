// ELO contra bots, estadísticas y página de logros.
import { BOTS, botImg } from './bots.js';
import { ACHIEVEMENTS } from './achievements.js';
import { store, save, h, esc } from './util.js';

export function eloInfo() {
  const st = store();
  st.elo ||= { rating: 800, games: 0, best: 800, history: [{ t: Date.now(), r: 800 }] };
  return st.elo;
}
// Actualiza tu ELO tras una partida puntuada. score: 1 victoria, 0.5 tablas, 0 derrota
export function updateElo(botElo, score) {
  const e = eloInfo();
  const before = e.rating;
  const K = e.games < 10 ? 40 : e.games < 30 ? 28 : 20;
  const exp = 1 / (1 + Math.pow(10, (botElo - before) / 400));
  const delta = Math.round(K * (score - exp));
  e.rating = Math.max(100, before + delta);
  e.games++;
  e.best = Math.max(e.best, e.rating);
  e.history.push({ t: Date.now(), r: e.rating });
  e.history = e.history.slice(-500);
  save();
  return { before, after: e.rating, delta };
}

function lineChart(points, color = 'var(--accent)') {
  if (points.length < 2) return '<div class="muted small" style="padding:30px 0;text-align:center">Aún no hay datos suficientes para la gráfica.</div>';
  const W = 600, H = 200, P = 26;
  const ys = points.map((p) => p.r), min = Math.min(...ys) - 20, max = Math.max(...ys) + 20;
  const x = (i) => P + (i / (points.length - 1)) * (W - P * 2), y = (v) => H - P - ((v - min) / (max - min)) * (H - P * 2);
  const path = points.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.r).toFixed(1)}`).join('');
  const ticks = [min + 20, Math.round((min + max) / 2), max - 20].map((v) => `<text x="4" y="${y(v) + 4}" font-size="11" fill="currentColor" opacity=".6">${Math.round(v)}</text><line x1="${P}" x2="${W - P}" y1="${y(v)}" y2="${y(v)}" stroke="currentColor" opacity=".12"/>`).join('');
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">${ticks}<path d="${path} L${x(points.length - 1)},${H - P} L${P},${H - P}Z" fill="${color}" opacity=".15"/><path d="${path}" fill="none" stroke="${color}" stroke-width="2.5" stroke-linejoin="round"/><circle cx="${x(points.length - 1)}" cy="${y(points[points.length - 1].r)}" r="4" fill="${color}"/></svg>`;
}

export function renderStats(view) {
  const st = store();
  const e = eloInfo();
  const games = st.games.filter((g) => g.botId !== 'friend');
  const w = games.filter((g) => g.outcome === 'win').length, d = games.filter((g) => g.outcome === 'draw').length, l = games.length - w - d;
  const withAcc = games.filter((g) => g.acc != null).slice(0, 10);
  const avgAcc = withAcc.length ? withAcc.reduce((a, g) => a + g.acc, 0) / withAcc.length : null;
  const bl = withAcc.length ? withAcc.reduce((a, g) => a + (g.counts?.blunder || 0), 0) / withAcc.length : null;
  const phases = { apertura: 0, medio: 0, final: 0 };
  for (const g of games) for (const k in phases) phases[k] += g.phases?.[k] || 0;
  const phTotal = phases.apertura + phases.medio + phases.final;
  const worst = phTotal ? Object.entries(phases).sort((a, b) => b[1] - a[1])[0][0] : null;
  const PH = { apertura: 'la apertura', medio: 'el medio juego', final: 'el final' };
  const LINK = { apertura: '#/aperturas', medio: '#/mediojuego', final: '#/finales' };
  const byBot = BOTS.map((b) => { const gs = games.filter((g) => g.botId === b.id); return { b, n: gs.length, w: gs.filter((g) => g.outcome === 'win').length, d: gs.filter((g) => g.outcome === 'draw').length }; }).filter((x) => x.n);
  const ops = {};
  for (const g of games) if (g.opening) { const o = (ops[g.opening] ||= { n: 0, w: 0, d: 0 }); o.n++; if (g.outcome === 'win') o.w++; if (g.outcome === 'draw') o.d++; }
  const topOps = Object.entries(ops).sort((a, b) => b[1].n - a[1].n).slice(0, 8);
  const pr = st.puzzleRatingHistory || [];
  const bar = (x) => `<div class="bar"><i style="width:${(x.w / x.n) * 100}%;background:var(--accent)"></i><i style="width:${(x.d / x.n) * 100}%;background:#999"></i><i style="flex:1;background:var(--c-blunder)"></i></div>`;
  st.ach ||= {};
  const got = ACHIEVEMENTS.filter((a) => st.ach[a.id]).length;
  view.innerHTML = '';
  view.appendChild(h(`<div style="max-width:1100px">
    <div class="page-head"><img src="assets/img/chart_increasing.png" alt=""><div><h1>Estadísticas y logros</h1><div class="muted">Cómo vas y en qué te conviene trabajar.</div></div></div>
    <div class="grid kpis">
      <div class="card stat"><div><div class="v">${e.rating}</div><div class="small muted">ELO contra bots${e.games < 10 ? ' (provisional)' : ''}</div></div></div>
      <div class="card stat"><div><div class="v">${e.best}</div><div class="small muted">Mejor ELO</div></div></div>
      <div class="card stat"><div><div class="v">${games.length ? Math.round((w / games.length) * 100) : 0}%</div><div class="small muted">Victorias (${w}/${d}/${l})</div></div></div>
      <div class="card stat"><div><div class="v">${avgAcc != null ? avgAcc.toFixed(1) : '–'}</div><div class="small muted">Precisión media (últimas 10)</div></div></div>
      <div class="card stat"><div><div class="v">${bl != null ? bl.toFixed(1) : '–'}</div><div class="small muted">Blunders por partida</div></div></div>
      <div class="card stat"><div><div class="v">${Math.round(st.puzzleRating)}</div><div class="small muted">Problemas</div></div></div>
    </div>
    ${worst ? `<div class="card coach" style="margin-top:14px"><img src="assets/img/owl.png" alt=""><div><b>Consejo de la Doctora Búho</b><div>La mayoría de tus errores (${Math.round((phases[worst] / phTotal) * 100)} %) llegan en <b>${PH[worst]}</b>. Te recomiendo repasar <a href="${LINK[worst]}">esa sección</a> y tus <a href="#/errores">errores guardados</a>.</div>
      <div class="row small muted" style="margin-top:6px">Apertura ${phases.apertura} · Medio juego ${phases.medio} · Final ${phases.final}</div></div></div>` : ''}
    <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(380px,1fr));margin-top:14px">
      <div class="card"><h3>Evolución de tu ELO</h3>${lineChart(e.history)}</div>
      <div class="card"><h3>Puntuación de problemas</h3>${lineChart(pr, '#5b8fc7')}</div>
    </div>
    <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(380px,1fr));margin-top:14px">
      <div class="card"><h3>Contra cada animal</h3>${byBot.length ? byBot.map((x) => `<div class="row" style="margin:8px 0;flex-wrap:nowrap"><img src="${botImg(x.b)}" style="width:30px;height:30px" alt=""><div style="width:110px"><b>${esc(x.b.name)}</b></div><div style="flex:1">${bar(x)}</div><div class="small muted" style="width:70px;text-align:right">${x.w}/${x.d}/${x.n - x.w - x.d}</div></div>`).join('') : '<div class="muted small">Aún no has jugado contra los bots.</div>'}</div>
      <div class="card"><h3>Tus aperturas</h3>${topOps.length ? topOps.map(([n, x]) => `<div class="row" style="margin:8px 0;flex-wrap:nowrap"><div style="width:190px" class="small"><b>${esc(n)}</b></div><div style="flex:1">${bar(x)}</div><div class="small muted" style="width:70px;text-align:right">${x.w}/${x.d}/${x.n - x.w - x.d}</div></div>`).join('') : '<div class="muted small">Juega partidas para ver tus aperturas.</div>'}
        <div class="small muted" style="margin-top:6px">Verde: victorias · gris: tablas · rojo: derrotas.</div></div>
    </div>
    <h2>Logros <span class="muted small">${got}/${ACHIEVEMENTS.length}</span></h2>
    <div class="grid achs">${ACHIEVEMENTS.map((a) => `<div class="card ach ${st.ach[a.id] ? '' : 'locked'}"><img src="assets/img/${a.icon}.png" alt=""><div><div class="nm">${esc(a.name)}</div><div class="small muted">${esc(a.desc)}</div></div></div>`).join('')}</div>
    <h2>Animales derrotados</h2>
    <div class="row">${BOTS.map((b) => `<div title="${esc(b.name)}" style="text-align:center;width:72px;${st.botWins[b.id] ? '' : 'filter:grayscale(1);opacity:.4'}"><img src="${botImg(b)}" style="width:52px;height:52px" alt=""><div class="small">${esc(b.name.split(' ')[0])}</div></div>`).join('')}</div>
  </div>`));
}
