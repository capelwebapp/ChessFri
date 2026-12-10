// Hábitats ilustrados para cada animal + avatar animado.
// Cada escena es un SVG pequeño dibujado a mano (cielo, suelo y algún detalle del entorno).
const svg = (body) => `url("data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100' preserveAspectRatio='xMidYMid slice'>${body}</svg>`)}")`;
const grad = (id, a, b) => `<defs><linearGradient id='${id}' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='${a}'/><stop offset='1' stop-color='${b}'/></linearGradient></defs>`;
const stars = (n, seed = 1) => { let s = '', x = seed; for (let i = 0; i < n; i++) { x = (x * 9301 + 49297) % 233280; const px = (x / 233280) * 100; x = (x * 9301 + 49297) % 233280; const py = (x / 233280) * 55; s += `<circle cx='${px.toFixed(1)}' cy='${py.toFixed(1)}' r='${(0.4 + (i % 3) * 0.3).toFixed(1)}' fill='#fff' opacity='${0.5 + (i % 2) * 0.4}'/>`; } return s; };

export const SCENES = {
  granja: svg(grad('g', '#bfe6ff', '#fff4c9') + `<rect width='100' height='100' fill='url(#g)'/><circle cx='80' cy='22' r='10' fill='#ffd84d'/><path d='M0 72 Q30 62 60 70 T100 66 V100 H0Z' fill='#e9c46a'/><path d='M0 80 Q40 72 100 82 V100 H0Z' fill='#d4a843'/><g stroke='#c0912f' stroke-width='1.2'><path d='M10 84 l3-6M16 86 l2-7M70 88 l3-6M84 86 l2-7'/></g>`),
  madriguera: svg(grad('g', '#f6d7b0', '#d9a46b') + `<rect width='100' height='100' fill='url(#g)'/><ellipse cx='50' cy='96' rx='70' ry='26' fill='#b9824a'/><g fill='#8a5a2b'><ellipse cx='18' cy='84' rx='3' ry='1.6'/><ellipse cx='28' cy='90' rx='2.6' ry='1.4'/><ellipse cx='76' cy='86' rx='3' ry='1.6'/><ellipse cx='86' cy='92' rx='2.6' ry='1.4'/></g><circle cx='14' cy='18' r='22' fill='#fff' opacity='.18'/>`),
  prado: svg(grad('g', '#a8dcff', '#e9f8ff') + `<rect width='100' height='100' fill='url(#g)'/><circle cx='18' cy='20' r='8' fill='#fff6b0'/><ellipse cx='25' cy='88' rx='55' ry='22' fill='#8ccf6a'/><ellipse cx='85' cy='92' rx='45' ry='20' fill='#74bd55'/><g><circle cx='12' cy='80' r='2' fill='#ff8fb1'/><circle cx='22' cy='86' r='2' fill='#fff'/><circle cx='80' cy='84' r='2' fill='#ffd84d'/><circle cx='90' cy='88' r='2' fill='#ff8fb1'/></g>`),
  salon: svg(grad('g', '#c9b6e8', '#f2e6ff') + `<rect width='100' height='100' fill='url(#g)'/><rect x='62' y='10' width='28' height='30' rx='3' fill='#2c3e6b'/><circle cx='80' cy='20' r='5' fill='#fff3b0'/><path d='M76 10v30M62 25h28' stroke='#c9b6e8' stroke-width='2'/><rect x='0' y='76' width='100' height='24' fill='#b48ad6'/><ellipse cx='50' cy='80' rx='40' ry='8' fill='#e36f9f'/>`),
  parque: svg(grad('g', '#9fd8ff', '#e6f7ff') + `<rect width='100' height='100' fill='url(#g)'/><circle cx='15' cy='30' r='14' fill='#5fae4f'/><circle cx='26' cy='24' r='12' fill='#6fbf5c'/><rect x='18' y='36' width='4' height='20' fill='#8a5a2b'/><path d='M0 70 H100 V100 H0Z' fill='#7cc35e'/><g stroke='#fff' stroke-width='2'><path d='M60 58v14M70 58v14M80 58v14M90 58v14M56 62h40M56 68h40'/></g><circle cx='40' cy='86' r='4' fill='#ff6b4a'/>`),
  bosque: svg(grad('g', '#ffd9a8', '#fff0dc') + `<rect width='100' height='100' fill='url(#g)'/><g fill='#d9662b'><path d='M8 70 L16 40 L24 70Z'/><path d='M78 72 L88 36 L98 72Z'/></g><g fill='#b84c1e'><path d='M20 74 L28 48 L36 74Z'/><path d='M66 74 L74 50 L82 74Z'/></g><path d='M0 74 Q50 66 100 74 V100 H0Z' fill='#a8642f'/><g fill='#e9952f'><ellipse cx='40' cy='86' rx='3' ry='1.5'/><ellipse cx='60' cy='90' rx='3' ry='1.5'/></g>`),
  bambu: svg(grad('g', '#d8f5d0', '#f3fff0') + `<rect width='100' height='100' fill='url(#g)'/><g fill='#7fbf5a'><rect x='6' y='0' width='6' height='100'/><rect x='18' y='0' width='4' height='100'/><rect x='82' y='0' width='6' height='100'/><rect x='92' y='0' width='4' height='100'/></g><g stroke='#5d9a3e' stroke-width='1.5'><path d='M6 20h6M6 48h6M6 76h6M18 34h4M18 62h4M82 26h6M82 56h6M92 40h4M92 70h4'/></g><g fill='#5d9a3e'><path d='M12 30 q8-4 12 2 q-8 2-12-2z'/><path d='M82 46 q-8-4-12 2 q8 2 12-2z'/></g><path d='M0 84 H100 V100 H0Z' fill='#9ccf7b'/>`),
  hielo: svg(grad('g', '#bfe3ff', '#f2fbff') + `<rect width='100' height='100' fill='url(#g)'/><path d='M0 56 L18 40 L30 52 L48 34 L64 50 L80 38 L100 54 V100 H0Z' fill='#e6f4ff'/><path d='M48 34 L54 40 L48 42Z M18 40 L22 44 L16 45Z' fill='#fff'/><path d='M0 78 Q50 70 100 78 V100 H0Z' fill='#fff'/><g fill='#fff'><circle cx='12' cy='14' r='1.4'/><circle cx='34' cy='8' r='1.1'/><circle cx='70' cy='16' r='1.4'/><circle cx='88' cy='10' r='1.1'/><circle cx='56' cy='22' r='1'/></g>`),
  noche: svg(grad('g', '#1d2a5b', '#3d4f8f') + `<rect width='100' height='100' fill='url(#g)'/>${stars(22, 7)}<circle cx='78' cy='20' r='9' fill='#fff6c9'/><circle cx='82' cy='17' r='8' fill='#1d2a5b' opacity='.9'/><path d='M0 84 Q30 76 60 84 T100 82 V100 H0Z' fill='#162046'/><path d='M8 84 L14 60 L20 84Z M86 84 L91 66 L96 84Z' fill='#0f1733'/>`),
  montana: svg(grad('g', '#2b3557', '#6b7aa8') + `<rect width='100' height='100' fill='url(#g)'/>${stars(14, 3)}<circle cx='22' cy='22' r='10' fill='#f4f1e1'/><path d='M0 80 L28 44 L44 62 L64 36 L100 76 V100 H0Z' fill='#3e4a70'/><path d='M64 36 L72 46 L66 46 L60 42Z M28 44 L34 52 L24 50Z' fill='#e9ecf5'/><path d='M0 88 Q50 80 100 88 V100 H0Z' fill='#27304d'/>`),
  selva: svg(grad('g', '#b9e7a5', '#e8ffd9') + `<rect width='100' height='100' fill='url(#g)'/><g fill='#3f9b4a'><path d='M0 0 Q20 18 6 40 Q-4 20 0 0Z'/><path d='M100 0 Q78 20 94 44 Q104 22 100 0Z'/><ellipse cx='12' cy='70' rx='18' ry='10'/><ellipse cx='90' cy='74' rx='18' ry='10'/></g><g fill='#2e7d3a'><path d='M14 8 Q30 24 18 46 Q8 26 14 8Z'/><path d='M86 6 Q70 26 82 48 Q94 26 86 6Z'/></g><path d='M0 86 H100 V100 H0Z' fill='#6ab04c'/>`),
  sabana: svg(grad('g', '#ffb36b', '#ffe3a8') + `<rect width='100' height='100' fill='url(#g)'/><circle cx='50' cy='62' r='22' fill='#ffdd7a' opacity='.9'/><path d='M0 72 H100 V100 H0Z' fill='#d9a441'/><path d='M0 80 Q50 74 100 80 V100 H0Z' fill='#c48a2c'/><g fill='#5b3a1a'><rect x='79' y='50' width='3' height='24'/><ellipse cx='80' cy='50' rx='16' ry='4'/><rect x='12' y='58' width='2' height='16'/><ellipse cx='13' cy='58' rx='10' ry='3'/></g>`),
  volcan: svg(grad('g', '#3a1c2e', '#8a3b2a') + `<rect width='100' height='100' fill='url(#g)'/>${stars(10, 11)}<path d='M10 100 L40 40 L60 40 L90 100Z' fill='#2b1620'/><path d='M40 40 L44 52 L50 46 L56 54 L60 40Z' fill='#ff7a2f'/><g fill='#ffb347' opacity='.85'><circle cx='46' cy='30' r='3'/><circle cx='54' cy='22' r='2'/><circle cx='50' cy='14' r='1.5'/></g><path d='M0 90 Q50 84 100 90 V100 H0Z' fill='#1a0d14'/>`),
  oceano: svg(grad('g', '#53b7e6', '#1b6fa8') + `<rect width='100' height='100' fill='url(#g)'/><g fill='#fff' opacity='.5'><circle cx='14' cy='30' r='2'/><circle cx='18' cy='20' r='1.4'/><circle cx='84' cy='40' r='2'/><circle cx='88' cy='28' r='1.2'/></g><path d='M0 86 Q50 78 100 86 V100 H0Z' fill='#e9d39a'/><g fill='#ff7f6e'><path d='M8 86 q2-14 6-8 q2-10 5 0 q3-6 3 8z'/><path d='M80 86 q2-12 5-6 q3-8 5 2 q3-4 2 4z'/></g>`),
  estanque: svg(grad('g', '#c9f0e0', '#f0fff8') + `<rect width='100' height='100' fill='url(#g)'/><ellipse cx='50' cy='90' rx='70' ry='20' fill='#6cc3b0'/><g fill='#4fa36b'><ellipse cx='18' cy='86' rx='9' ry='3.5'/><ellipse cx='82' cy='90' rx='10' ry='4'/></g><circle cx='20' cy='84' r='2' fill='#ff9ec4'/><g stroke='#5d9a3e' stroke-width='1.5'><path d='M90 60v24M94 64v20M6 64v20'/></g>`),
  casa: svg(grad('g', '#ffe6c7', '#fff6ea') + `<rect width='100' height='100' fill='url(#g)'/><rect x='0' y='74' width='100' height='26' fill='#d9a46b'/><rect x='14' y='18' width='22' height='26' rx='2' fill='#9fd8ff' stroke='#fff' stroke-width='2'/><rect x='66' y='26' width='20' height='16' rx='2' fill='#e36f9f' opacity='.6'/>`),
};

// Avatar del animal: hábitat + ilustración + sombra. size: 'sm' | 'md' | 'lg'
export function animalFace(bot, size = 'md', id = '') {
  const sc = SCENES[bot.scene] || SCENES.prado;
  return `<div class="animal ${size}" ${id ? `id="${id}"` : ''} style="background-image:${sc.replace(/"/g, '&quot;')}"><img src="assets/img/${bot.img}.png" alt="${bot.name}"><span class="fx"></span></div>`;
}

// Reacciones animadas: idle | thinking | happy | shocked | sad | dance
export function react(el, kind, emoji = '') {
  if (!el) return;
  el.classList.remove('happy', 'shocked', 'sad', 'dance');
  void el.offsetWidth; // reinicia la animación
  if (kind === 'thinking') { el.classList.add('thinking'); return; }
  el.classList.remove('thinking');
  if (kind && kind !== 'idle') el.classList.add(kind);
  if (emoji) {
    const fx = document.createElement('span');
    fx.className = 'pop';
    fx.textContent = emoji;
    el.appendChild(fx);
    setTimeout(() => fx.remove(), 1600);
  }
  if (kind === 'happy' || kind === 'shocked') setTimeout(() => el.classList.remove(kind), 1300);
}
