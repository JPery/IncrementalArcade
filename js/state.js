// Estado del salón y equilibrio del juego.
// BAL: todos los números de balance (cuánto da cada máquina, precios de abrir y contratar, premios, final).
// MA: lista de máquinas. PR: premios de Don Paco. A: estado global del jugador (fichas, tiques, premios, máquinas).
// earnT() convierte lo que gana cada máquina en tiques; lvT() y presT() son los multiplicadores por nivel y por logros.
// ================= el salón (estado global) =================
// ===== equilibrio: todos los precios y ritmos en un sitio =====
const BAL = {
  startF: 10,
  caja: 20000,
  cajaF: 0.9,
  gift: 5,
  giftStep: 2,
  giftMs: 90000,
  giftF: 0.9,
  sRatio: 0.34,
  kRatio: 1.65,
  iRatio: 0.54,
  cRatio: 0.93,
  rRatio: 8.5,
  mRatio: 2.1,
  tier: { serpiente: 1, bloques: 3, invasores: 10, come: 30, carretera: 100, moto: 300 },
  tExp: 1.5,
  sPres: 5e5,
  kPres: 1e6,
  presCap: 30,
  hire: { serpiente: 80, bloques: 4000, invasores: 400000, come: 6e6, carretera: 1e8, moto: 1e9 },
  unlock: { bloques: 500, invasores: 40000, come: 4e6, carretera: 4e7, moto: 2e8 },
  final: 2.5e9,
  prize: {
    oso: [60, 1.9],
    hucha: [50, 1.9],
    gorra: [150, 2.1],
    trebol: [600, 2.2],
    lata: [2500, 2.3],
    placa: [300, 2.2],
    gigante: [1.5e8, 1],
  },
  req: { oso: 0, hucha: 0, gorra: 200, trebol: 2000, lata: 10000, placa: 1000, gigante: 7e7 },
  sErr: [6, 4, 2, 1, 0, 0, 0],
};
const MA = [
  {
    id: 'serpiente',
    n: 'Uróboros',
    sub: '¿Principio o final?',
    c: '#c9382c',
    d: '#8f231b',
    l: '#ef6a5c',
    unlock: 0,
    hire: BAL.hire.serpiente,
    who: 'Lucía',
    spr: 'lucia',
    ic: 'cabS',
  },
  {
    id: 'bloques',
    n: 'Sagrada Familia',
    sub: 'La obra que nunca acaba',
    c: '#3d6fb6',
    d: '#274c80',
    l: '#6a9ee6',
    unlock: BAL.unlock.bloques,
    hire: BAL.hire.bloques,
    who: 'Dani',
    spr: 'dani',
    ic: 'cabB',
  },
  {
    id: 'invasores',
    n: 'Invaders',
    sub: 'Possibly from space',
    c: '#2f7d5b',
    d: '#1d5239',
    l: '#5fc493',
    unlock: BAL.unlock.invasores,
    hire: BAL.hire.invasores,
    who: 'Nuria',
    spr: 'nuria',
    ic: 'cabI',
  },
  {
    id: 'come',
    n: 'Comecocos',
    sub: 'Legalmente distinto',
    c: '#c4632a',
    d: '#8a3f17',
    l: '#e98a4e',
    unlock: BAL.unlock.come,
    hire: BAL.hire.come,
    who: 'Marta',
    spr: 'marta',
    ic: 'cabC',
  },
  {
    id: 'carretera',
    n: '33 Racing',
    sub: 'Todo según el plan',
    c: '#c99a1e',
    d: '#8a6812',
    l: '#f0c850',
    unlock: BAL.unlock.carretera,
    hire: BAL.hire.carretera,
    who: 'Óscar',
    spr: 'oscar',
    ic: 'cabR',
  },
  {
    id: 'moto',
    n: '199 Freestyle',
    sub: 'A por el triple mortal',
    c: '#7d4bb3',
    d: '#55307f',
    l: '#a77ee0',
    unlock: BAL.unlock.moto,
    hire: BAL.hire.moto,
    who: 'Toni',
    spr: 'toni',
    ic: 'cabM',
  },
];
const PR = [
  {
    id: 'oso',
    n: 'Osito de peluche',
    s: 'oso',
    b: BAL.prize.oso[0],
    g: BAL.prize.oso[1],
    max: 20,
    req: BAL.req.oso,
    d: l =>
      l
        ? `+${15 * l} % de tiques en todas las máquinas (siguiente: +${15 * (l + 1)} %)`
        : '+15 % de tiques en todas las máquinas',
  },
  {
    id: 'hucha',
    n: 'Hucha de cerdito',
    s: 'hucha',
    b: BAL.prize.hucha[0],
    g: BAL.prize.hucha[1],
    max: 10,
    req: BAL.req.hucha,
    d: l =>
      `La caja da una ficha cada ${((BAL.caja / 1000) * BAL.cajaF ** l).toFixed(1).replace('.', ',')} s${l < 10 ? ` (siguiente: ${((BAL.caja / 1000) * BAL.cajaF ** (l + 1)).toFixed(1).replace('.', ',')} s)` : ''}`,
  },
  {
    id: 'gorra',
    n: 'Gorra del encargado',
    s: 'gorra',
    b: BAL.prize.gorra[0],
    g: BAL.prize.gorra[1],
    max: 10,
    req: BAL.req.gorra,
    d: l =>
      `Don Paco regala ${BAL.gift + BAL.giftStep * l} fichas cuando te quedas sin ninguna, como mucho cada ${Math.round((BAL.giftMs / 1000) * BAL.giftF ** l)} s`,
  },
  {
    id: 'trebol',
    n: 'Trébol de la suerte',
    s: 'trebol',
    b: BAL.prize.trebol[0],
    g: BAL.prize.trebol[1],
    max: 10,
    req: BAL.req.trebol,
    d: l => (l ? `${3 * l} % de partidas gratis` : 'Algunas partidas no gastan ficha'),
  },
  {
    id: 'lata',
    n: 'Lata energética',
    s: 'lata',
    b: BAL.prize.lata[0],
    g: BAL.prize.lata[1],
    max: 10,
    req: BAL.req.lata,
    d: l => (l ? `Los empleados juegan un ${10 * l} % más rápido` : 'Los empleados juegan más rápido'),
  },
  {
    id: 'placa',
    n: 'Placa de empleado del mes',
    s: 'placa',
    b: BAL.prize.placa[0],
    g: BAL.prize.placa[1],
    max: 8,
    req: BAL.req.placa,
    d: l =>
      l < 8
        ? `Los empleados se quedan el ${40 - 5 * l} % de los tiques que ganan (siguiente: ${35 - 5 * l} %)`
        : 'Los empleados ya no se quedan nada: todo para el salón',
  },
  {
    id: 'gigante',
    n: 'Peluche gigante',
    s: 'gigante',
    b: BAL.prize.gigante[0],
    g: BAL.prize.gigante[1],
    max: 1,
    req: BAL.req.gigante,
    d: () => 'El premio más grande del mostrador: ×2 tiques en todo el salón',
  },
];
let A;
const aFresh = () => ({
  fichas: BAL.startF,
  tiques: 0,
  totalT: 0,
  prize: {},
  owned: { serpiente: 1 },
  hired: {},
  caja: 0,
  giftAt: 0,
  rateT: 0,
  saved: Date.now(),
  own: 0,
  seen: {},
});
const pl = id => A.prize[id] || 0;
const tMult = () => (1 + 0.15 * pl('oso')) * (pl('gigante') ? 2 : 1);
// Tope de fichas según cuántas máquinas tienes abiertas (1, 2, 3… 6).
const FICHA_CAP = [5, 10, 20, 40, 75, 100];
const fichaCap = () =>
  FICHA_CAP[Math.min(FICHA_CAP.length, Object.keys(A.owned).filter(k => A.owned[k]).length) - 1];
const cajaMs = () => BAL.caja * BAL.cajaF ** pl('hucha');
const giftAmt = () => BAL.gift + BAL.giftStep * pl('gorra');
const giftCd = () => BAL.giftMs * BAL.giftF ** pl('gorra');
const boost = () => 1 + 0.1 * pl('lata');
const tAcc = {},
  tlog = [];
const tq = (ratio, v) => ratio * (1 + Math.log10(Math.max(1, v))) ** BAL.tExp;
const share = () => Math.min(1, 0.6 + 0.05 * pl('placa'));
const presT = id =>
  id === 'serpiente'
    ? 1 + 0.1 * S.scales
    : id === 'bloques'
      ? 1 + 0.1 * K.gems
      : id === 'invasores'
        ? 1 + 0.1 * I.medals
        : id === 'come'
          ? 1 + 0.1 * C.crowns
          : id === 'moto'
            ? 1 + 0.1 * MO.tro
            : id === 'carretera'
              ? 1 + 0.1 * RD.cups
              : 1;
const lvT = id =>
  id === 'serpiente'
    ? 1 + Math.min(G.snake ? G.snake.length : 0, 400) / 50
    : id === 'invasores'
      ? V.playing
        ? 1 + 0.25 * (Math.min(V.wave, 100) - 1)
        : 1
      : id === 'come'
        ? Z.playing
          ? 1 + 0.3 * (Math.min(Z.level, 8) - 1)
          : 1
        : id === 'carretera'
          ? WG.playing
            ? 1 + 0.25 * (Math.min(WG.tramo, 20) - 1)
            : 1
          : id === 'moto'
            ? MX.playing
              ? (1 + 0.25 * (Math.min(MX.lap, 20) - 1)) * streakTq()
              : 1
            : 1;
function earnT(id, v, emp) {
  v *= tMult() * (BAL.tier[id] || 1) * presT(id) * lvT(id) * (emp ? share() : 1);
  A.tiques += v;
  A.totalT += v;
  tlog.push([performance.now(), id, v]);
  tAcc[id] = (tAcc[id] || 0) + v;
  const n = Math.floor(tAcc[id]);
  if (n >= 1) {
    tAcc[id] -= n;
    bus.emit('tq', id, n);
  }
}
const price = id =>
  id === 'serpiente'
    ? 1 + sl('size')
    : id === 'invasores'
      ? 3 + il('lives')
      : id === 'come'
        ? 4 + cl_('lives')
        : id === 'carretera'
          ? 5
          : id === 'moto'
            ? 6
            : 1 + (kl('width') >> 1);
function spendFicha(id) {
  const n = price(id);
  if (A.fichas < n) return false;
  if (Math.random() < 0.03 * pl('trebol')) {
    bus.emit('free', id);
    return true;
  }
  A.fichas -= n;
  bumpF();
  return true;
}
let lastF = 0;
function bumpF() {
  const c = $('cF');
  c.classList.remove('bump');
  void c.offsetWidth;
  c.classList.add('bump');
}
