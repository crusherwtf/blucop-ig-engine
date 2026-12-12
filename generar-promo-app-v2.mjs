// Especial: anuncio de la APP NUEVA de BluCop (1.0.70), SEGUNDA versión (2026-12-10).
// La primera (capturas fijas dentro de un móvil pequeño y una música que empezaba casi en
// silencio) le pareció «cutre» al dueño. Esta usa GRABACIONES REALES de la app en movimiento
// (simulador: sesión de muestra y fin de test), cortes al compás de la música y rótulos grandes.
//
//   node generar-promo-app-v2.mjs     → cola/especial-app-nueva-v2-2026-12-10/ (+ gemela -tiktok)
//   PROMO_FOTOS="1,5,9" node generar-promo-app-v2.mjs   → solo esos instantes, para revisar
//
// Grabaciones: `grabaciones/app-1070/{ses,fin}.mov` (xcrun simctl io booted recordVideo, con
// la app compilada con PREVIEW_PAGO=sesion y PREVIEW_PAGO=fin_test: datos de muestra).
// Música: `marca/audio/musica-launch.mp3` desde 12,18 s, para que su subida (16,25 s) caiga
// justo al acabar la entrada. 118 pulsos por minuto: un compás = 2,034 s; todo corta ahí.
// Sin voz: cupo de ElevenLabs agotado y el dueño no quiere la voz de respaldo.
import { chromium } from 'playwright';
import { readFileSync, writeFileSync, existsSync, rmSync, readdirSync, mkdirSync } from 'node:fs';
import { execSync } from 'node:child_process';
import path from 'node:path';
import { RAIZ, asegurarDir } from './lib/util.mjs';
import { audio } from './lib/reel.mjs';

const WEB = process.env.BLUCOP_WEB ?? path.join(process.env.HOME, 'Projects', 'blucop');
const FUENTES = path.join(WEB, 'tools', 'temario-pdf', 'fonts');
const GRAB = path.join(RAIZ, 'grabaciones', 'app-1070');
const IOS = !!process.env.PROMO_IOS;
const dir = asegurarDir(path.join(RAIZ, 'cola', 'especial-app-nueva-v2-2026-12-10'));
const trabajo = asegurarDir(path.join(dir, 'trabajo'));
const FPS = 30;
const PULSO = 0.5085, COMPAS = PULSO * 4;
const MUSICA = audio('musica-launch.mp3'), MUSICA_DESDE = 16.25 - 2 * COMPAS;
const sh = c => execSync(c, { stdio: ['ignore', 'pipe', 'inherit'] });

// ── Clips: trozos de las grabaciones, acelerados, a fotogramas JPG ───────────
// segs = [origen, inicio, fin]; `dur` = duración en el anuncio (la velocidad sale sola).
// `recorte` = zona de la grabación (fracciones de alto) para los planos a toda pantalla.
const r = (t, a = 0.35, d = 0.95) => ['ses', t - a, t + d];
const CLIPS = {
  particulas: { segs: [['ses', 27, 27 + 2 * COMPAS]], dur: 2 * COMPAS, recorte: [0.135, 0.44] },
  heroe: { segs: [['fin', 11.88, 11.88 + COMPAS]], dur: COMPAS, recorte: [0.03, 0.352] },
  rafaga: { segs: [51.67, 63.48, 69.03, 74.41].map(t => r(t, 0.5, 1.4)), dur: 2 * COMPAS },
  puntos: { segs: [['ses', 83.75, 87.8]], dur: COMPAS },
  rombo: { segs: [124.3, 130.0, 136.4, 147.1].map(t => r(t, 0.4, 1.1)), dur: 2 * COMPAS },
  psico: { segs: [['ses', 96.0, 97.5], ['ses', 111.6, 114.1]], dur: COMPAS },
  fin: { segs: [['fin', 11.88, 15.9]], dur: COMPAS },
  nota: { segs: [['fin', 25.15, 29.2]], dur: COMPAS },
  racha: { segs: [['fin', 34.85, 38.9]], dur: COMPAS },
};
for (const [id, c] of Object.entries(CLIPS)) {
  const d = asegurarDir(path.join(trabajo, 'clips', id));
  c.n = Math.round(c.dur * FPS);
  if (readdirSync(d).length >= c.n) continue;
  const total = c.segs.reduce((s, x) => s + (x[2] - x[1]), 0), vel = total / c.dur;
  const ins = c.segs.map(s => `-ss ${s[1].toFixed(3)} -t ${(s[2] - s[1]).toFixed(3)} -i "${path.join(GRAB, s[0] + '.mov')}"`).join(' ');
  const rec = c.recorte ? `crop=iw:ih*${(c.recorte[1] - c.recorte[0]).toFixed(3)}:0:ih*${c.recorte[0]},scale=1080:-2` : 'scale=720:-2';
  const fc = `${c.segs.map((_, i) => `[${i}:v]`).join('')}concat=n=${c.segs.length}:v=1:a=0,setpts=PTS/${vel.toFixed(4)},fps=${FPS},${rec}[v]`;
  sh(`ffmpeg -hide_banner -loglevel error -y ${ins} -filter_complex "${fc}" -map "[v]" -frames:v ${c.n} -q:v 3 "${path.join(d, '%04d.jpg')}"`);
  console.error(`clip ${id}: ${readdirSync(d).length} fotogramas (x${vel.toFixed(2)})`);
}

// ── Guion (en compases) ──────────────────────────────────────────────────────
const T0 = 2 * COMPAS;                    // fin de la entrada = subida de la música
const ESC = [
  { clip: 'rafaga', c: 2, titulo: 'RÁFAGA', sub: 'Verdadero o falso, contrarreloj' },
  { clip: 'puntos', c: 1, titulo: 'SUMA PUNTOS', sub: 'Cada acierto cuenta' },
  { clip: 'rombo', c: 2, titulo: 'VUELTA AL ROMBO', sub: 'Una pista por letra', tam: 96 },
  { clip: 'psico', c: 1, titulo: 'PSICOTÉCNICOS', sub: 'Para cambiar el chip', tam: 104 },
  { clip: 'fin', c: 1, titulo: 'TU NOTA', sub: 'Al terminar cada test' },
  { clip: 'nota', c: 1, titulo: 'FRENTE AL CORTE', sub: 'Lo que te falta para la plaza', tam: 96 },
  { clip: 'racha', c: 1, titulo: 'TU RACHA', sub: 'Día a día', oro: true },
];
let t = T0 + COMPAS;                       // tras la entrada va el plano del rombo (un compás)
for (const e of ESC) { e.t0 = t; t += e.c * COMPAS; e.t1 = t; }
const T_CIERRE = t;
const DURACION = T_CIERRE + 2 * COMPAS + 0.5;

const b64 = (f, tipo) => `data:${tipo};base64,${readFileSync(f).toString('base64')}`;
const LOGO = b64(path.join(RAIZ, 'marca', 'logo.png'), 'image/png');
const MOVIL = { sw: 680, borde: 16, top: 452 };
MOVIL.sh = Math.round(MOVIL.sw * 2622 / 1206); MOVIL.w = MOVIL.sw + 2 * MOVIL.borde; MOVIL.h = MOVIL.sh + 2 * MOVIL.borde;

function html() {
  const fuente = w => `@font-face{font-family:Inter;font-weight:${w};src:url(${b64(path.join(FUENTES, `Inter-${w}.ttf`), 'font/ttf')}) format('truetype')}`;
  const letras = s => [...s].map(ch => ch === ' ' ? '<span class="l">&nbsp;</span>' : `<span class="l">${ch}</span>`).join('');
  const escenas = ESC.map((e, i) => `<section class="esc${e.oro ? ' oro' : ''}" id="e${i}">
      <div class="halo"></div>
      <div class="titulo" style="font-size:${e.tam ?? 118}px">${letras(e.titulo)}</div>
      <div class="sub"><span>${e.sub}</span></div>
      <div class="escena3d"><div class="movil" id="m${i}">
        <div class="pantalla"><img id="v${i}"></div><div class="brillo"></div>
      </div></div>
    </section>`).join('');
  return `<!doctype html><html><head><meta charset="utf-8"><style>
  ${[500, 600, 700, 800].map(fuente).join('\n')}
  * { margin:0; padding:0; box-sizing:border-box; }
  html,body { width:1080px; height:1920px; overflow:hidden; background:#04060d; font-family:Inter,sans-serif; }
  #fondo { position:absolute; inset:0; background: radial-gradient(1000px 800px at 50% 30%, rgba(40,90,255,.34), transparent 65%),
     radial-gradient(900px 700px at 10% 100%, rgba(59,111,255,.20), transparent 60%), linear-gradient(180deg,#070c1c,#03050b); }
  #fondo.oro { }
  #oro { position:absolute; inset:0; opacity:0; background: radial-gradient(1000px 800px at 50% 30%, rgba(255,160,30,.30), transparent 65%), linear-gradient(180deg,#120c06,#050403); }
  .pt { position:absolute; border-radius:50%; background:#8fb0ff; }
  .esc, #intro, #heroe, #cierre { position:absolute; inset:0; }
  .esc { display:none; }
  .halo { position:absolute; left:90px; top:560px; width:900px; height:1100px; border-radius:50%; background:radial-gradient(closest-side, rgba(59,111,255,.50), transparent 70%); }
  .oro .halo { background:radial-gradient(closest-side, rgba(255,170,40,.45), transparent 70%); }
  .titulo { position:absolute; left:0; right:0; top:198px; text-align:center; font-weight:800; letter-spacing:-4px; line-height:1; color:#fff; white-space:nowrap;
    text-shadow:0 0 60px rgba(80,130,255,.65); }
  .oro .titulo { text-shadow:0 0 60px rgba(255,170,40,.7); }
  .l { display:inline-block; will-change:transform,opacity; }
  .sub { position:absolute; left:0; right:0; top:344px; text-align:center; }
  .sub span { display:inline-block; padding:12px 30px; border-radius:999px; background:#1a56f0; color:#fff; font-size:40px; font-weight:700; letter-spacing:-.6px; box-shadow:0 12px 40px rgba(26,86,240,.55); }
  .oro .sub span { background:#ff9d1c; color:#1a1003; box-shadow:0 12px 40px rgba(255,157,28,.5); }
  .escena3d { position:absolute; left:0; top:0; width:1080px; height:1920px; perspective:2200px; }
  .movil { position:absolute; left:${(1080 - MOVIL.w) / 2}px; top:${MOVIL.top}px; width:${MOVIL.w}px; height:${MOVIL.h}px; border-radius:100px; background:#010207;
    box-shadow:0 0 0 3px #46557a inset, 0 0 0 2px rgba(120,160,255,.5), 0 60px 140px rgba(0,0,0,.75), 0 0 140px rgba(59,111,255,.45); transform-origin:50% 40%; will-change:transform; }
  .oro .movil { box-shadow:0 0 0 3px #7a6546 inset, 0 0 0 2px rgba(255,190,90,.5), 0 60px 140px rgba(0,0,0,.75), 0 0 140px rgba(255,160,30,.40); }
  .pantalla { position:absolute; left:${MOVIL.borde}px; top:${MOVIL.borde}px; width:${MOVIL.sw}px; height:${MOVIL.sh}px; border-radius:86px; overflow:hidden; background:#070b16; }
  .pantalla img { width:100%; height:100%; display:block; }
  .brillo { position:absolute; inset:0; border-radius:100px; background:linear-gradient(115deg, rgba(255,255,255,.16), transparent 28%, transparent 70%, rgba(255,255,255,.05)); pointer-events:none; }
  /* Entrada y plano del rombo */
  .gran { position:absolute; left:0; top:420px; width:1080px; -webkit-mask-image:radial-gradient(closest-side, #000 55%, transparent 100%); mask-image:radial-gradient(closest-side, #000 55%, transparent 100%); }
  .frase { position:absolute; left:0; right:0; text-align:center; font-weight:800; color:#fff; letter-spacing:-3.5px; line-height:1.02; white-space:nowrap; }
  .frase .az { color:#6f9bff; }
  #f1 { top:1010px; font-size:92px; } #f2 { top:1118px; font-size:112px; } #f3 { top:1020px; font-size:130px; letter-spacing:-5px; }
  #heroe .marca { position:absolute; left:0; right:0; top:1150px; text-align:center; font-size:190px; font-weight:800; letter-spacing:-8px; color:#fff; line-height:1; }
  #heroe .marca span { color:#3b6fff; }
  #heroe .nueva { position:absolute; left:0; right:0; top:1372px; text-align:center; }
  #heroe .nueva span { display:inline-block; padding:14px 36px; border-radius:999px; background:#fff; color:#1a56f0; font-size:46px; font-weight:800; letter-spacing:1px; }
  #flash { position:absolute; inset:0; background:#fff; opacity:0; pointer-events:none; }
  #barras { position:absolute; left:60px; right:60px; top:150px; display:flex; gap:10px; }
  #barras i { flex:1; height:8px; border-radius:8px; background:rgba(255,255,255,.22); overflow:hidden; }
  #barras b { display:block; height:100%; width:0; background:#fff; border-radius:8px; }
  /* Cierre */
  #cierre { display:flex; flex-direction:column; align-items:center; justify-content:center; text-align:center; padding:0 60px 120px; }
  #cierre .logo { width:300px; height:300px; filter:drop-shadow(0 0 80px rgba(59,111,255,.8)); }
  #cierre .marca { font-size:178px; font-weight:800; letter-spacing:-7px; color:#fff; line-height:1; margin-top:8px; }
  #cierre .marca span { color:#3b6fff; }
  #cierre .lema { margin-top:34px; font-size:64px; font-weight:800; letter-spacing:-2px; color:#fff; line-height:1.1; }
  #cierre .lema span { color:#6f9bff; }
  #cierre .boton { margin-top:58px; padding:38px 58px; border-radius:34px; background:#1a56f0; color:#fff; font-size:60px; font-weight:800; letter-spacing:-1.4px; box-shadow:0 24px 80px rgba(26,86,240,.7); }
  #cierre .tiendas { margin-top:50px; display:flex; gap:20px; }
  #cierre .tienda { padding:24px 38px; border-radius:24px; background:#fff; color:#0c1322; font-size:42px; font-weight:800; line-height:1.15; text-align:left; }
  #cierre .tienda small { display:block; font-size:25px; font-weight:700; color:#475569; }
  #cierre .tienda.pronto { background:rgba(255,255,255,.10); color:#fff; box-shadow:0 0 0 2px rgba(255,255,255,.25) inset; }
  #cierre .tienda.pronto small { color:#aab4c8; }
  #cierre .c { opacity:0; will-change:transform,opacity; }
  </style></head><body>
  <div id="fondo"></div><div id="oro"></div><div id="pts"></div>
  <section id="intro">
    <img class="gran" id="vP">
    <div class="frase" id="f1">${letras('Estudiar para')}</div>
    <div class="frase" id="f2"><span class="az">${letras('Policía Nacional')}</span></div>
    <div class="frase" id="f3">${letras('ahora engancha')}</div>
  </section>
  <section id="heroe">
    <img class="gran" id="vH" style="top:300px">
    <div class="marca" id="hM">Blu<span>Cop</span></div>
    <div class="nueva" id="hN"><span>LA APP, RENOVADA</span></div>
  </section>
  ${escenas}
  <section id="cierre">
    <img class="logo c" id="c0" src="${LOGO}">
    <div class="marca c" id="c1">Blu<span>Cop</span></div>
    <div class="lema c" id="c2">Tu plaza,<br><span>sesión a sesión</span></div>
    <div class="boton c" id="c3">Haz tu sesión de hoy</div>
    <div class="tiendas c" id="c4">
      <div class="tienda"><small>Ya disponible en</small>Google Play</div>
      <div class="tienda${IOS ? '' : ' pronto'}"><small>${IOS ? 'Ya disponible en' : 'Muy pronto en'}</small>App Store</div>
    </div>
  </section>
  <div id="barras">${ESC.map((_, i) => `<i><b id="b${i}"></b></i>`).join('')}</div>
  <div id="flash"></div>
  <script>
  const E = ${JSON.stringify(ESC.map(e => ({ t0: e.t0, t1: e.t1, clip: e.clip, oro: !!e.oro })))};
  const N = ${JSON.stringify(Object.fromEntries(Object.entries(CLIPS).map(([k, c]) => [k, c.n])))};
  const T0 = ${T0}, COMPAS = ${COMPAS}, PULSO = ${PULSO}, T_CIERRE = ${T_CIERRE}, FPS = ${FPS};
  const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const eOut = x => 1 - Math.pow(1 - cl(x), 3);
  const eBack = x => { x = cl(x); const c1 = 2.2, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
  const $ = id => document.getElementById(id);
  const pad = n => String(n).padStart(4, '0');
  const pend = [];
  function foto(img, clip, tl) {        // fotograma del clip en el segundo local tl
    const k = Math.min(N[clip], Math.max(1, Math.floor(tl * FPS) + 1));
    const src = 'clips/' + clip + '/' + pad(k) + '.jpg';
    if (img.dataset.s !== src) { img.dataset.s = src; img.src = src; pend.push(img.decode().catch(() => {})); }
  }
  // Partículas de fondo: posiciones fijas por semilla, suben despacio.
  const PT = []; let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 70; i++) { const d = document.createElement('div'); d.className = 'pt'; const z = 2 + rnd() * 5;
    d.style.width = d.style.height = z + 'px'; $('pts').appendChild(d); PT.push({ d, x: rnd() * 1080, y: rnd() * 1920, v: 20 + rnd() * 60, o: .15 + rnd() * .5 }); }
  function letrasAnim(sel, t, ta, paso = 0.028, salto = 70) {
    document.querySelectorAll(sel + ' .l').forEach((l, k) => { const a = eBack((t - ta - k * paso) / 0.32);
      l.style.opacity = cl((t - ta - k * paso) / 0.1); l.style.transform = 'translateY(' + ((1 - a) * salto).toFixed(1) + 'px)'; });
  }
  window.__setT = async function (t) {
    pend.length = 0;
    PT.forEach(p => { const y = ((p.y - p.v * t) % 1920 + 1920) % 1920; p.d.style.transform = 'translate(' + p.x + 'px,' + y.toFixed(1) + 'px)'; p.d.style.opacity = p.o; });
    const pulso = Math.exp(-(((t - T0) % PULSO + PULSO) % PULSO) * 7);          // golpe en cada pulso tras la subida
    // Entrada
    const intro = $('intro'); intro.style.display = t < T0 + 0.05 ? 'block' : 'none';
    if (t < T0 + 0.05) {
      foto($('vP'), 'particulas', t);
      $('vP').style.opacity = 0.9 * cl(t / 0.5); $('vP').style.transform = 'scale(' + (1.05 + 0.25 * t / T0).toFixed(4) + ')';
      const sale = cl((t - COMPAS + 0.12) / 0.14);
      letrasAnim('#f1', t, 0.08); letrasAnim('#f2', t, PULSO + 0.02);
      $('f1').style.opacity = 1 - sale; $('f2').style.opacity = 1 - sale;
      letrasAnim('#f3', t, COMPAS, 0.035, 110);
      $('f3').style.transform = 'scale(' + (1 + 0.06 * cl((t - COMPAS) / COMPAS)).toFixed(4) + ')';
    }
    // Plano del rombo (un compás, justo en la subida)
    const th = t - T0; const heroe = $('heroe'); heroe.style.display = th >= 0 && th < COMPAS + 0.02 ? 'block' : 'none';
    if (th >= 0 && th < COMPAS + 0.02) {
      foto($('vH'), 'heroe', th);
      $('vH').style.transform = 'scale(' + (1.55 - 0.25 * eOut(th / 0.5) + 0.05 * th).toFixed(4) + ')';
      const a = eBack((th - 0.5) / 0.4); $('hM').style.opacity = cl((th - 0.5) / 0.1); $('hM').style.transform = 'scale(' + (0.6 + 0.4 * a).toFixed(3) + ')';
      const b = eBack((th - PULSO * 2) / 0.35); $('hN').style.opacity = cl((th - PULSO * 2) / 0.1); $('hN').style.transform = 'translateY(' + ((1 - b) * 60).toFixed(1) + 'px)';
    }
    // Escenas con móvil
    let oro = 0;
    E.forEach((e, i) => {
      const el = $('e' + i); const on = t >= e.t0 && t < e.t1; el.style.display = on ? 'block' : 'none';
      $('b' + i).style.width = (100 * cl((t - e.t0) / (e.t1 - e.t0))).toFixed(1) + '%';
      if (!on) return;
      const tl = t - e.t0, lado = i % 2 ? -1 : 1;
      foto($('v' + i), e.clip, tl);
      const ent = eOut(tl / 0.45);
      const ry = lado * (26 * (1 - ent) + 5), rx = 4, sc = 0.86 + 0.14 * eBack(tl / 0.5) + 0.012 * pulso + 0.02 * tl / (e.t1 - e.t0);
      $('m' + i).style.transform = 'translateX(' + (lado * (1 - ent) * 420).toFixed(1) + 'px) rotateY(' + ry.toFixed(2) + 'deg) rotateX(' + rx + 'deg) scale(' + sc.toFixed(4) + ')';
      letrasAnim('#e' + i + ' .titulo', t, e.t0 + 0.02, 0.022, 90);
      const sb = el.querySelector('.sub span'); const a = eBack((tl - 0.3) / 0.35); sb.style.opacity = cl((tl - 0.3) / 0.1); sb.style.transform = 'scale(' + (0.7 + 0.3 * a).toFixed(3) + ')';
      if (e.oro) oro = cl(tl / 0.3);
    });
    $('oro').style.opacity = oro * (1 - cl((t - T_CIERRE) / 0.2));
    $('barras').style.opacity = t >= E[0].t0 && t < T_CIERRE ? 1 : 0;
    // Destello en cada corte
    let fl = Math.max(0, 1 - (t - T0) / 0.28) * (t >= T0 ? 0.85 : 0);
    [T0 + COMPAS, ...E.map(e => e.t1)].forEach(c => { if (t >= c) fl = Math.max(fl, 0.32 * Math.max(0, 1 - (t - c) / 0.18)); });
    $('flash').style.opacity = fl.toFixed(3);
    // Cierre
    const c = $('cierre'); const tc = t - T_CIERRE; c.style.display = tc >= 0 ? 'flex' : 'none';
    if (tc >= 0) for (let j = 0; j < 5; j++) { const el = $('c' + j);
      if (j === 0) { const a = eBack((tc - 0.02) / 0.5); el.style.opacity = cl(tc / 0.1); el.style.transform = 'scale(' + (Math.max(0, a) * (1 + 0.03 * pulso)).toFixed(3) + ')'; continue; }
      const a = eBack((tc - j * PULSO / 2) / 0.4); el.style.opacity = cl((tc - j * PULSO / 2) / 0.1); el.style.transform = 'translateY(' + ((1 - a) * 70).toFixed(1) + 'px)'; }
    await Promise.all(pend);
  };
  </script></body></html>`;
}

writeFileSync(path.join(trabajo, 'promo.html'), html());
const nav = await chromium.launch();
const pag = await nav.newPage({ viewport: { width: 1080, height: 1920 } });
await pag.goto('file://' + path.join(trabajo, 'promo.html'), { waitUntil: 'load' });
await pag.evaluate(() => document.fonts?.ready);

if (process.env.PROMO_FOTOS) {
  for (const x of process.env.PROMO_FOTOS.split(',').map(Number)) {
    await pag.evaluate(v => window.__setT(v), x);
    await pag.screenshot({ path: path.join(trabajo, `rev-${x.toFixed(2).padStart(5, '0')}.jpg`), type: 'jpeg', quality: 80 });
  }
  await nav.close(); console.log('revisión en', trabajo); process.exit(0);
}

const dirF = path.join(trabajo, 'frames'); rmSync(dirF, { recursive: true, force: true }); mkdirSync(dirF);
const total = Math.round(DURACION * FPS);
for (let i = 0; i < total; i++) {
  await pag.evaluate(v => window.__setT(v), i / FPS);
  await pag.screenshot({ path: path.join(dirF, `${String(i).padStart(5, '0')}.jpg`), type: 'jpeg', quality: 92 });
}
const PORTADA_T = ESC[0].t0 + 1.2;
await pag.evaluate(v => window.__setT(v), PORTADA_T);
await pag.screenshot({ path: path.join(dir, 'portada.jpg'), type: 'jpeg', quality: 92 });
await nav.close();
console.error(`fotogramas: ${total}`);

// ── Audio: música desde antes de la subida + efectos en los cortes ───────────
const pistas = [
  { f: audio('riser.mp3'), t: T0 - 2.0, v: 0.5 }, { f: audio('boom.mp3'), t: T0 - 0.02, v: 0.9 },
  ...[T0 + COMPAS, ...ESC.map(e => e.t1)].map(c => ({ f: audio('whoosh.mp3'), t: c - 0.12, v: 0.4 })),
  { f: audio('boom.mp3'), t: T_CIERRE - 0.02, v: 0.6 },
  ...[0.08, PULSO, COMPAS].map(x => ({ f: audio('pop.mp3'), t: x, v: 0.7 })),
];
const fmt = 'aformat=sample_rates=48000:channel_layouts=stereo';
const filtros = [`[1:a]${fmt},volume=0.95,afade=t=in:st=0:d=0.3,afade=t=out:st=${(DURACION - 1.6).toFixed(2)}:d=1.6[m]`];
pistas.forEach((p, i) => { const ms = Math.max(0, Math.round(p.t * 1000)); filtros.push(`[${i + 2}:a]${fmt},volume=${p.v},adelay=${ms}|${ms}[a${i}]`); });
filtros.push(`[m]${pistas.map((_, i) => `[a${i}]`).join('')}amix=inputs=${pistas.length + 1}:duration=first:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=9,aresample=48000[aout]`);
const salida = path.join(dir, 'reel.mp4');
sh(`ffmpeg -hide_banner -loglevel error -y -framerate ${FPS} -i "${path.join(dirF, '%05d.jpg')}" -ss ${MUSICA_DESDE.toFixed(3)} -i "${MUSICA}" ${pistas.map(p => `-i "${p.f}"`).join(' ')} -filter_complex "${filtros.join(';')}" -map 0:v -map "[aout]" -c:v libx264 -preset slow -crf 17 -pix_fmt yuv420p -c:a aac -b:a 192k -t ${DURACION.toFixed(2)} -movflags +faststart "${salida}"`);
rmSync(dirF, { recursive: true, force: true });

// ── Textos de publicación ───────────────────────────────────────────────────
const caption = [
  'Estudiar para Policía Nacional ahora engancha 🔷',
  'La app de BluCop, renovada:',
  [
    '⚡ Tu sesión de hoy con ejercicios que cambian: ráfaga de verdadero o falso, vuelta al rombo, tres vidas y duelo contra un rival de práctica.',
    '🎯 Preguntas reales de examen y, si fallas, el porqué en un toque.',
    '🧠 Psicotécnicos renovados para cambiar el chip.',
    '📈 Al acabar, tu nota frente al corte y tu racha.',
  ].join('\n'),
  IOS ? '📲 Ya disponible en Google Play y en App Store: actualiza la app.' : '📲 Ya disponible en Google Play. En iPhone, muy pronto: está en revisión de Apple.',
  '💬 ¿Cuál es tu racha más larga estudiando? Cuéntalo en comentarios.',
  '📤 Mándaselo a quien prepara la oposición contigo.',
  '#policianacional #oposicionespolicianacional #escalabasica #opositores #oposiciones',
].join('\n\n');
const captionTiktok = [
  'Estudiar para Policía Nacional ahora engancha 🔷',
  'Ráfaga, vuelta al rombo, psicotécnicos y, al acabar, tu nota frente al corte y tu racha. La app de BluCop, renovada.',
  IOS ? '📲 Ya en Google Play y en App Store.' : '📲 Ya en Google Play. En iPhone, muy pronto.',
  '#policianacional #oposiciones #opositores #escalabasica',
].join('\n\n');
writeFileSync(path.join(dir, 'caption.txt'), caption + '\n');
const meta = { fecha: '2026-12-10', tipo: 'anuncio_app_nueva', formato: 'reel', video: 'reel.mp4', portada: 'portada.jpg',
  portada_ms: Math.round(PORTADA_T * 1000), con_voz: false, origen: 'generar-promo-app-v2.mjs (grabaciones reales de la app 1.0.70)', caption };
writeFileSync(path.join(dir, 'meta.json'), JSON.stringify(meta, null, 2));
const dirTt = asegurarDir(dir + '-tiktok');
for (const f of ['reel.mp4', 'portada.jpg']) writeFileSync(path.join(dirTt, f), readFileSync(path.join(dir, f)));
writeFileSync(path.join(dirTt, 'meta.json'), JSON.stringify({ ...meta, caption: captionTiktok }, null, 2));
console.log(dir, DURACION.toFixed(1) + ' s');
