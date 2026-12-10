// Envoltorio de Stockfish (WebAssembly) que corre en un Web Worker.
// Las búsquedas se encolan para que nunca se pisen entre sí.
const ENGINE_PATH = 'engine/stockfish-18-lite-single.js';

export class Engine {
  constructor() {
    this.w = new Worker(ENGINE_PATH);
    this.listeners = [];
    this.queue = Promise.resolve();
    this.w.onmessage = (e) => {
      const line = typeof e.data === 'string' ? e.data : String(e.data);
      for (const l of [...this.listeners]) l(line);
    };
    this.ready = this._init();
  }
  send(cmd) { this.w.postMessage(cmd); }
  waitFor(pred) {
    return new Promise((res) => {
      const f = (l) => { if (pred(l)) { this.listeners = this.listeners.filter((x) => x !== f); res(l); } };
      this.listeners.push(f);
    });
  }
  async _init() {
    this.send('uci');
    await this.waitFor((l) => l === 'uciok');
    this.send('setoption name Hash value 32');
    this.send('isready');
    await this.waitFor((l) => l === 'readyok');
  }
  _run(fn) {
    const p = this.queue.then(() => this.ready).then(fn);
    this.queue = p.catch(() => {});
    return p;
  }
  // Devuelve {lines:[{move,cp,mate,pv,depth}], bestmove}. Evaluaciones SIEMPRE desde el punto de vista de las blancas.
  analyse(fen, { depth = 14, multipv = 1, movetime = null, elo = null, onUpdate = null } = {}) {
    return this._run(async () => {
      this.send(`setoption name MultiPV value ${multipv}`);
      if (elo) {
        this.send('setoption name UCI_LimitStrength value true');
        this.send(`setoption name UCI_Elo value ${elo}`);
      } else {
        this.send('setoption name UCI_LimitStrength value false');
      }
      this.send('isready');
      await this.waitFor((l) => l === 'readyok');
      const sign = fen.split(' ')[1] === 'w' ? 1 : -1;
      const lines = [];
      const onInfo = (l) => {
        if (!l.startsWith('info ') || !l.includes(' pv ')) return;
        if (/ (lowerbound|upperbound)/.test(l)) return;
        const sc = / score (cp|mate) (-?\d+)/.exec(l);
        if (!sc) return;
        const d = +(/ depth (\d+)/.exec(l) || [0, 0])[1];
        const mp = +((/ multipv (\d+)/.exec(l) || [0, 1])[1]);
        const pv = l.split(' pv ')[1].trim().split(' ');
        const v = +sc[2];
        lines[mp - 1] = {
          depth: d, pv, move: pv[0],
          cp: sc[1] === 'cp' ? v * sign : null,
          mate: sc[1] === 'mate' ? v * sign : null,
        };
        if (onUpdate && mp === multipv) onUpdate(lines.filter(Boolean));
      };
      this.listeners.push(onInfo);
      this.send('position fen ' + fen);
      this.send(movetime ? `go movetime ${movetime}` : `go depth ${depth}`);
      const bm = await this.waitFor((l) => l.startsWith('bestmove'));
      this.listeners = this.listeners.filter((x) => x !== onInfo);
      const best = bm.split(' ')[1];
      return { lines: lines.filter(Boolean), bestmove: !best || best === '(none)' ? null : best };
    });
  }
  // Búsqueda "infinita" para el panel de análisis; se corta con stop().
  stop() { this.send('stop'); }
}

let _bot, _ana;
export const engines = {
  get bot() { return (_bot ||= new Engine()); },
  get ana() { return (_ana ||= new Engine()); },
};
