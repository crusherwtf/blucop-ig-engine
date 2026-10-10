// Plantillas de las HISTORIAS en vídeo (1080x1920, 10-15 s, con sonido).
//
// Cada tipo (`h_pregunta`, `h_psico`, `h_dato`, `h_articulo`, `h_frase`, `h_cuenta_atras`,
// `h_especial`) devuelve { html, duracion, pistas, musica, vozRango, ... }. El HTML expone
// `window.__setT(t)` y pinta el estado exacto del segundo `t` (sin CSS animations: no son
// deterministas entre máquinas); `lib/reel.mjs` captura un fotograma por instante y ffmpeg
// lo cose con voz, música y efectos. Mismo principio que `plantillas-reel.mjs`.
//
// Sistema visual común (`shellHistoria`): fondo #05091A con aurora (orbes azul/violeta/cian que
// derivan), partículas con brillo que suben, grano, viñeta, línea de progreso (y=140), píldora
// de marca (y=170) y tarjeta final de 1,6 s con «blucop.es · link en la bio» + la oferta
// vigente. Zona segura: y entre 250 y 1600. El texto entra UNA vez con barrido de máscara y
// escala 1,06 → 1 con easeOut: nunca rebota ni late (decisión del usuario en los reels).
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { RAIZ, escaparHtml } from './lib/util.mjs';
import { recortarFrase } from './plantillas.mjs';
import { sintetizarVoz, duracionAudio, audio } from './lib/reel.mjs';

const LOGO = 'data:image/png;base64,' + readFileSync(path.join(RAIZ, 'marca', 'logo.png')).toString('base64');
const LETRAS = ['A', 'B', 'C', 'D'];
export const VOZ_RATE = '+10%';
const DUR_FINAL = 1.6;       // tarjeta final
const DUR_MAX = 14.9;         // Instagram admite stories de vídeo de hasta 60 s, pero aquí mandan 10-15 s

// ── Utilidades ─────────────────────────────────────────────────────────────
function semilla(str) {
  let h = 2166136261;
  for (const c of String(str)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); }
  return () => {            // mulberry32
    h += 0x6D2B79F5; let t = h;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const limpiarMd = s => String(s ?? '').replace(/\*\*/g, '').replace(/\s+/g, ' ').trim();
// Recorta a n caracteres sin partir palabras: prefiere el final de una frase o una coma.
function cortarLimpio(s, n) {
  s = limpiarMd(s);
  if (s.length <= n) return s;
  const trozo = s.slice(0, n);
  const fin = Math.max(trozo.lastIndexOf('. '), trozo.lastIndexOf('; '));
  if (fin >= n * 0.5) return trozo.slice(0, fin + 1).trim();
  const coma = trozo.lastIndexOf(', ');
  const corte = coma >= n * 0.6 ? coma : trozo.lastIndexOf(' ');
  return trozo.slice(0, corte).replace(/[\s,;:–-]+$/, '') + '…';
}
const miles = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');

const PALETAS = {
  defecto: {
    fondo: '#05091A', orbes: ['37,99,235', '124,58,237', '6,182,212', '37,99,235'],
    pri: '#60A5FA', pri2: '#93C5FD', chip: 'linear-gradient(90deg,#1D4ED8,#3B82F6)', chipSombra: 'rgba(59,130,246,.45)',
    particulas: ['#BFDBFE', '#67E8F9', '#C4B5FD'], borde: 'rgba(96,165,250,.34)', caja: 'rgba(12,22,52,.78)',
    gradNum: 'linear-gradient(180deg,#FFFFFF 0%,#9CC4FF 45%,#38BDF8 100%)',
  },
  halloween: {
    fondo: '#080503', orbes: ['249,115,22', '190,45,10', '124,58,237', '249,115,22'],
    pri: '#FB923C', pri2: '#FDBA74', chip: 'linear-gradient(90deg,#C2410C,#F97316)', chipSombra: 'rgba(249,115,22,.5)',
    particulas: ['#FDBA74', '#F97316', '#FDE68A'], borde: 'rgba(249,115,22,.40)', caja: 'rgba(26,12,4,.80)',
    gradNum: 'linear-gradient(180deg,#FFFFFF 0%,#FDBA74 45%,#F97316 100%)',
  },
};

// ── Shell común ────────────────────────────────────────────────────────────
// cuerpo: HTML de la zona segura · css: estilos del tipo · script: define `function cuerpo(t)`
// extraFondo: HTML detrás del cuerpo (confeti…) · intensidad: brillo de la aurora (1 = normal)
export function shellHistoria({ duracion, fecha, cuerpo, css = '', script, extraFondo = '', intensidad = 1,
  skin = 'defecto', nParticulas = 30, seed = 'x', fondoJs = '' }) {
  const pal = PALETAS[skin] ?? PALETAS.defecto;
  const rnd = semilla(`${fecha}|${seed}|${skin}`);
  const particulas = Array.from({ length: nParticulas }, () => ({
    x: Math.round(rnd() * 1080), y0: Math.round(rnd() * 2040), v: 16 + rnd() * 46,
    s: 3 + Math.round(rnd() * 3), c: pal.particulas[Math.floor(rnd() * pal.particulas.length)], ph: rnd() * 6.28,
  }));
  const FIN = duracion - DUR_FINAL;
  const grano = 'data:image/svg+xml;utf8,' + encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' width='256' height='256'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 .7 0'/></filter><rect width='100%' height='100%' filter='url(#n)'/></svg>`);

  const orbes = [
    { w: 1180, x: -260, y: -240, a: .50 }, { w: 1060, x: 380, y: 520, a: .40 },
    { w: 1000, x: -300, y: 1080, a: .38 }, { w: 1100, x: 360, y: 1500, a: .42 },
  ];

  return `<!doctype html><html><head><meta charset="utf-8"><style>
  * { margin:0; padding:0; box-sizing:border-box; }
  html,body { width:1080px; height:1920px; overflow:hidden; }
  :root { --pri:${pal.pri}; --pri2:${pal.pri2}; --chip:${pal.chip}; --chipSombra:${pal.chipSombra}; --borde:${pal.borde}; --caja:${pal.caja}; --acc:#F59E0B; --acc2:#FBBF24; }
  body { font-family: -apple-system, "SF Pro Display", Inter, "Noto Sans", "Helvetica Neue", sans-serif; color:#F2F6FF; background:${pal.fondo}; position:relative; font-weight:700; }
  .orb { position:absolute; border-radius:50%; will-change:transform; }
  #sheen { position:absolute; left:-600px; top:-200px; width:700px; height:2400px; transform:rotate(18deg);
    background:linear-gradient(90deg,transparent,rgba(255,255,255,.045),transparent); }
  .pt { position:absolute; left:0; top:0; border-radius:50%; }
  #grano { position:absolute; inset:-40px; background-image:url("${grano}"); background-size:256px 256px; opacity:.085; mix-blend-mode:overlay; }
  #vineta { position:absolute; inset:0; background:radial-gradient(ellipse 85% 70% at 50% 50%, transparent 52%, rgba(0,0,0,.62) 100%); }
  #prog { position:absolute; left:72px; right:72px; top:140px; height:4px; border-radius:2px; background:rgba(255,255,255,.16); overflow:hidden; }
  #progf { display:block; height:100%; width:0; background:linear-gradient(90deg,var(--pri),#fff); border-radius:2px; }
  #pill { position:absolute; left:72px; top:170px; height:62px; padding:0 26px 0 14px; display:flex; align-items:center; gap:12px; border-radius:999px;
    background:rgba(255,255,255,.09); border:1.5px solid rgba(255,255,255,.18); font-size:29px; font-weight:800; letter-spacing:-.3px; }
  #pill img { width:40px; height:40px; object-fit:contain; filter:drop-shadow(0 3px 12px rgba(59,130,246,.7)); }
  #zona { position:absolute; left:72px; right:72px; top:250px; bottom:320px; display:flex; flex-direction:column; justify-content:center; gap:36px; }
  .rv { opacity:0; transform-origin:left center; will-change:transform, opacity, mask-image; }
  .rv.c { transform-origin:center center; }
  .chip { display:inline-block; padding:15px 30px; border-radius:999px; font-size:27px; font-weight:800; letter-spacing:2.4px; white-space:nowrap;
    background:var(--chip); box-shadow:0 8px 34px var(--chipSombra); }
  .ambar { color:var(--acc2); }
  #final { position:absolute; inset:0; display:flex; flex-direction:column; align-items:center; justify-content:center; text-align:center; gap:30px; padding:0 70px; opacity:0; }
  #final .logo { width:150px; height:150px; object-fit:contain; filter:drop-shadow(0 8px 34px rgba(59,130,246,.65)); }
  #final h1 { font-size:132px; font-weight:800; letter-spacing:-5px; line-height:1; }
  #final h1 span { color:var(--pri); }
  #final .url { font-size:54px; font-weight:800; letter-spacing:-.6px; }
  #final .oferta { margin-top:22px; padding:26px 44px; border-radius:999px; font-size:38px; font-weight:700; line-height:1.3;
    background:rgba(255,255,255,.08); border:2px solid rgba(255,255,255,.18); }
  #final .oferta strong { color:var(--pri2); font-weight:800; }
  ${css}
  </style></head><body>
  <div id="fondo">
    ${orbes.map((o, i) => `<div class="orb" id="o${i}" style="width:${o.w}px;height:${o.w}px;left:${o.x}px;top:${o.y}px;background:radial-gradient(circle, rgba(${pal.orbes[i]},${(o.a * intensidad).toFixed(2)}) 0%, rgba(${pal.orbes[i]},${(o.a * intensidad * .35).toFixed(2)}) 38%, transparent 68%);"></div>`).join('')}
    <div id="sheen"></div>
    ${particulas.map((p, i) => `<div class="pt" id="pt${i}" style="width:${p.s}px;height:${p.s}px;background:${p.c};box-shadow:0 0 ${p.s * 4}px ${p.c};"></div>`).join('')}
  </div>
  ${extraFondo}
  <div id="grano"></div><div id="vineta"></div>
  <div id="zona">${cuerpo}</div>
  <div id="prog"><i id="progf"></i></div>
  <div id="pill"><img src="${LOGO}"><span>BluCop</span></div>
  <div id="final">
    <img class="logo rv c" id="fl" src="${LOGO}">
    <h1 class="rv c" id="fh">Blu<span>Cop</span></h1>
    <div class="url rv c" id="fu">blucop.es · link en la bio</div>
    <div class="oferta rv c" id="fo">Test, temario y psicos · <strong>Policía Nacional</strong></div>
  </div>
  <script>
  const D = ${duracion}; const FIN = ${FIN.toFixed(3)}; const INT = ${intensidad};
  const PART = ${JSON.stringify(particulas)};
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const easeOut = x => 1 - Math.pow(1 - x, 3);
  const prog = (t, ini, dur) => easeOut(clamp((t - ini) / dur, 0, 1));
  const lin = (t, ini, dur) => clamp((t - ini) / dur, 0, 1);
  const $ = id => document.getElementById(id);
  // Entrada única: barrido de máscara de izquierda a derecha + escala 1.06 → 1 con easeOut.
  function reveal(el, t, ini, dur) {
    const p = prog(t, ini, dur);
    if (p <= 0) { el.style.opacity = 0; return 0; }
    el.style.opacity = 1;
    el.style.transform = 'scale(' + (1.06 - 0.06 * p).toFixed(4) + ')';
    if (p >= 0.999) { el.style.webkitMaskImage = 'none'; el.style.maskImage = 'none'; }
    else {
      const x = p * 130 - 30;
      const m = 'linear-gradient(90deg,#000 ' + x.toFixed(2) + '%,transparent ' + (x + 30).toFixed(2) + '%)';
      el.style.webkitMaskImage = m; el.style.maskImage = m;
    }
    return p;
  }
  function fondo(t) {
    const fases = [[.31, .23, 0, 1.3], [.27, .34, 2, 2.1], [.22, .29, 4, 0.6], [.33, .25, 1, 3.4]];
    fases.forEach((f, i) => {
      $('o' + i).style.transform = 'translate(' + (Math.sin(t * f[0] + f[3]) * 110).toFixed(1) + 'px,' + (Math.cos(t * f[1] + f[2]) * 90).toFixed(1) + 'px)';
    });
    $('sheen').style.transform = 'translateX(' + ((t * 70) % 2200).toFixed(1) + 'px) rotate(18deg)';
    PART.forEach((p, i) => {
      const y = (((p.y0 - p.v * t) % 2040) + 2040) % 2040 - 60;
      const el = $('pt' + i);
      el.style.transform = 'translate(' + (p.x + Math.sin(t * .5 + p.ph) * 18).toFixed(1) + 'px,' + y.toFixed(1) + 'px)';
      el.style.opacity = (0.22 + 0.62 * (0.5 + 0.5 * Math.sin(t * 1.4 + p.ph))).toFixed(3);
    });
    const g = $('grano'); const k = Math.floor(t * 24);
    g.style.transform = 'translate(' + ((k * 37) % 41 - 20) + 'px,' + ((k * 53) % 37 - 18) + 'px)';
    $('progf').style.width = (100 * clamp(t / D, 0, 1)).toFixed(3) + '%';
    ${fondoJs}
  }
  function tarjetaFinal(t) {
    const z = $('zona'); const sal = 1 - lin(t, FIN - 0.45, 0.4);
    z.style.opacity = sal; z.style.transform = 'translateY(' + (-(1 - sal) * 30).toFixed(1) + 'px)';
    $('final').style.opacity = t >= FIN ? 1 : 0;
    reveal($('fl'), t, FIN, 0.5); reveal($('fh'), t, FIN + 0.08, 0.5);
    reveal($('fu'), t, FIN + 0.18, 0.5); reveal($('fo'), t, FIN + 0.3, 0.5);
  }
  ${script}
  window.__setT = function (t) { fondo(t); cuerpo(t); tarjetaFinal(t); };
  window.__setT(0);
  </script></body></html>`;
}

// ── Música y sonidos ───────────────────────────────────────────────────────
// Alterna las dos pistas propias según el día absoluto (como el reel alterna por reel_idx).
function musicaDelDia(dia) {
  return dia % 2 === 0
    ? { fichero: audio('musica-tap.mp3'), desde: 14.32, volumen: 0.13 }
    : { fichero: audio('musica-launch.mp3'), desde: 8.4, volumen: 0.13 };
}

// Voz de una pieza; null si no hay edge-tts (la historia sale sin voz).
function voz(texto, dir, nombre, rate = VOZ_RATE) {
  // Un reintento: el servicio gratuito de Edge falla de vez en cuando con un 403 pasajero.
  let f = sintetizarVoz(texto, path.join(dir, nombre), { rate });
  if (!f) { Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 3000); f = sintetizarVoz(texto, path.join(dir, nombre), { rate }); }
  return f ? { fichero: f, dur: duracionAudio(f) } : null;
}

// Los chips largos (norma, fecha señalada) reducen la tipografía para no pasarse del ancho.
const estiloChip = t => (String(t).length > 36 ? 'font-size:23px;letter-spacing:1.6px;' : '');

const pistaFinal = FIN => ({ fichero: audio('whoosh.mp3'), t: FIN - 0.05, volumen: 0.4 });

// Estilos compartidos de caja/chip (los usan varios tipos)
const CSS_CAJAS = `
  .fila { display:flex; align-items:center; gap:20px; flex-wrap:wrap; }
  .caja { border-radius:30px; background:var(--caja); border:2px solid var(--borde); box-shadow:0 22px 64px rgba(0,0,0,.4); }
`;

// ═══ h_pregunta ═══════════════════════════════════════════════════════════
// p: { id, enunciado, explicacion, anio_examen, opciones:[{texto, correcta}] }
const MAX_VOZ_PREGUNTA = 5.6;       // s de locución del enunciado que caben sin pasarse de 15 s

export function textoVozEnunciado(p) {
  return String(p.enunciado).replace(/_{2,}/g, 'qué').replace(/\s+/g, ' ').trim();
}

function htmlPregunta(p, tl, { skin, chip, fecha, dia }) {
  const nOp = p.opciones.length;
  const correcta = p.opciones.findIndex(o => o.correcta);
  const largo = p.enunciado.length;
  const tamEnun = largo <= 80 ? 58 : largo <= 115 ? 56 : 52;
  const opLarga = p.opciones.some(o => o.texto.length > 42);
  const porQue = cortarLimpio(p.explicacion, 120);
  const textoChip = chip ?? (skin === 'halloween' ? 'PREGUNTA DE MIEDO 🎃' : `PREGUNTA DEL DÍA · EXAMEN ${p.anio_examen ?? 'OFICIAL'}`);
  const C = 2 * Math.PI * 87;
  const padOp = nOp === 4 || largo > 115 ? 28 : 36;
  const cuerpo = `
    <div class="fila rv" id="chip"><span class="chip" style="${estiloChip(textoChip)}">${escaparHtml(textoChip)}</span></div>
    <div class="caja rv" id="enun">${escaparHtml(p.enunciado)}</div>
    <div class="ops">${p.opciones.map((o, i) => `<div class="op rv" id="op${i}"><span class="letra" id="letra${i}">${LETRAS[i]}</span><span class="txt">${escaparHtml(o.texto)}</span></div>`).join('')}</div>
    <div class="slot">
      <div class="crono rv c" id="crono">
        <svg viewBox="0 0 200 200"><circle cx="100" cy="100" r="87" fill="rgba(8,14,34,.8)" stroke="rgba(255,255,255,.16)" stroke-width="12"/>
          <circle id="arco" cx="100" cy="100" r="87" fill="none" stroke="var(--pri)" stroke-width="12" stroke-linecap="round" stroke-dasharray="${C.toFixed(2)}" stroke-dashoffset="0"/></svg>
        <div class="num" id="num">${tl.cronometro}</div>
      </div>
      <div class="porque caja rv" id="porque"><b>POR QUÉ</b>${escaparHtml(porQue)}</div>
    </div>`;
  const css = CSS_CAJAS + `
  #enun { padding:44px 46px; font-size:${tamEnun}px; font-weight:800; line-height:1.2; letter-spacing:-1.4px; }
  .ops { display:flex; flex-direction:column; gap:22px; }
  .op { display:flex; align-items:center; gap:26px; padding:${padOp}px 32px; border-radius:28px; font-size:${opLarga ? 34 : 36}px; font-weight:700; line-height:1.25; letter-spacing:-.4px;
    background:var(--caja); border:2px solid var(--borde); }
  .op .letra { flex:none; width:68px; height:68px; border-radius:20px; background:var(--chip); display:flex; align-items:center; justify-content:center; font-weight:800; font-size:36px; }
  .op.ok { background:linear-gradient(90deg,rgba(4,120,87,.78),rgba(16,185,129,.46)); border:3px solid #10B981; box-shadow:0 10px 48px rgba(16,185,129,.42); }
  .op.ok .letra { background:#059669; }
  .slot { position:relative; height:${porQue ? 270 : 230}px; }
  .crono { position:absolute; left:50%; top:20px; margin-left:-100px; width:200px; height:200px; }
  .crono svg { position:absolute; inset:0; transform:rotate(-90deg); }
  .crono .num { position:absolute; inset:0; display:flex; align-items:center; justify-content:center; font-size:88px; font-weight:800; letter-spacing:-2px; }
  .porque { position:absolute; left:0; right:0; top:0; padding:28px 36px; font-size:33px; line-height:1.36; color:#DCE9FF; font-weight:600; border-left:7px solid #10B981; }
  .porque b { display:block; font-size:24px; letter-spacing:3px; color:#6EE7B7; margin-bottom:8px; font-weight:800; }`;
  const script = `
  const TL = ${JSON.stringify(tl)}; const C = ${C.toFixed(2)}; const COR = ${correcta}; const N = ${nOp};
  function cuerpo(t) {
    reveal($('chip'), t, TL.tChip, 0.6); reveal($('enun'), t, TL.tEnun, 0.7);
    for (let i = 0; i < N; i++) {
      const op = $('op' + i); reveal(op, t, TL.tOp[i], 0.55);
      const r = t >= TL.tR;
      op.classList.toggle('ok', r && i === COR);
      $('letra' + i).textContent = (r && i === COR) ? '✓' : 'ABCD'[i];
      if (r && i !== COR) op.style.opacity = (1 - 0.68 * prog(t, TL.tR, 0.4)).toFixed(3);
    }
    const aparece = prog(t, TL.tCrono - 0.4, 0.45) * (1 - lin(t, TL.tR - 0.05, 0.25));
    const cr = $('crono'); cr.style.opacity = aparece; cr.style.transform = 'translateY(' + ((1 - prog(t, TL.tCrono - 0.4, 0.45)) * 30).toFixed(1) + 'px)';
    const resto = clamp(TL.cronometro - (t - TL.tCrono), 0, TL.cronometro);
    $('arco').setAttribute('stroke-dashoffset', (C * (1 - resto / TL.cronometro)).toFixed(2));
    const urg = resto <= 2.6 && t >= TL.tCrono;
    $('arco').setAttribute('stroke', urg ? '#F59E0B' : 'var(--pri)');
    $('num').textContent = Math.max(1, Math.ceil(resto)); $('num').style.color = urg ? '#FDE68A' : '#F2F6FF';
    reveal($('porque'), t, TL.tR + 0.45, 0.6);
  }`;
  return shellHistoria({ duracion: tl.duracion, fecha, cuerpo, css, script, skin, seed: 'pregunta',
    extraFondo: skin === 'halloween' ? halloweenFondo() : '', fondoJs: skin === 'halloween' ? halloweenJs : '' });
}

const HW_PIEZAS = [['🎃', 80, 330, 190, 0.5], ['🦇', 760, 640, 150, 1.6], ['👻', 640, 1480, 170, 2.8]];
function halloweenFondo() {
  // Tres emojis tenues que flotan al fondo (🎃 🦇 👻): decoración, nunca compite con el texto.
  return `<div id="hw">${HW_PIEZAS.map((p, i) => `<div class="hwe" id="hw${i}" style="left:${p[1]}px;top:${p[2]}px;font-size:${p[3]}px;">${p[0]}</div>`).join('')}</div>
  <style>#hw .hwe{position:absolute;opacity:.15;filter:blur(1.5px);}</style>`;
}
const halloweenJs = HW_PIEZAS.map((p, i) => `$('hw${i}').style.transform='translate('+(Math.sin(t*.4+${p[4]})*30).toFixed(1)+'px,'+(Math.cos(t*.33+${p[4]})*40).toFixed(1)+'px) rotate('+(Math.sin(t*.3+${p[4]})*8).toFixed(1)+'deg)';`).join('\n');

export async function construirPregunta(candidatos, ctx) {
  const { dir, fecha, dia, params = {} } = ctx;
  // Se elige la primera candidata cuya locución cabe en la ventana; si ninguna, la más corta sin voz.
  let elegida = null; let v = null;
  for (const p of candidatos.slice(0, 10)) {
    const intento = voz(textoVozEnunciado(p), dir, 'voz.mp3');
    if (!intento) { elegida = p; break; }                 // sin edge-tts: no tiene sentido seguir probando
    if (intento.dur <= MAX_VOZ_PREGUNTA) { elegida = p; v = intento; break; }
  }
  if (!elegida) elegida = [...candidatos].sort((a, b) => a.enunciado.length - b.enunciado.length)[0];

  const nOp = elegida.opciones.length;
  const tOp = [1.4, 1.7, 2.0, 2.3].slice(0, nOp);
  const tVoz = 0.8;
  const vozFin = v ? tVoz + v.dur : 0;
  const opsFin = tOp.at(-1) + 0.5;
  const tCrono = Math.max(opsFin + 0.4, v ? Math.min(vozFin + 0.25, 5.3) : opsFin + 0.9);
  const cronometro = 5;
  const tR = tCrono + cronometro;
  const duracion = Math.min(DUR_MAX, Math.max(11, tR + 3.0 + DUR_FINAL));
  const tl = { tChip: 0.2, tEnun: 0.5, tOp, tVoz, tCrono, cronometro, tR, duracion };
  const FIN = duracion - DUR_FINAL;

  const pistas = [
    { fichero: audio('whoosh.mp3'), t: 0.4, volumen: 0.45 },
    ...tOp.map(t => ({ fichero: audio('pop.mp3'), t, volumen: 0.8 })),
    ...Array.from({ length: cronometro }, (_, k) => ({ fichero: audio('tap.mp3'), t: tCrono + k, volumen: (k >= cronometro - 3 ? 1 : 0.45) * (v && tCrono + k < vozFin ? 0.5 : 1) })),
    { fichero: audio('correct_answer.mp3'), t: tR, volumen: 0.85 },
    pistaFinal(FIN),
  ];
  if (v) pistas.push({ fichero: v.fichero, t: tVoz, volumen: 1 });
  const html = htmlPregunta(elegida, tl, { skin: params.skin ?? 'defecto', chip: params.chip, fecha, dia });
  return { html, duracion, pistas, musica: musicaDelDia(dia), vozRango: v ? [tVoz, vozFin] : null, elegido: elegida,
    resumen: `Pregunta oficial${elegida.anio_examen ? ` ${elegida.anio_examen}` : ''}: ${elegida.enunciado}`, con_voz: !!v };
}

// ═══ h_psico ══════════════════════════════════════════════════════════════
// s: { id, bloque, enunciado, serie:[...], opciones:[{texto, correcta}], explicacion }
export function construirPsico(s, ctx) {
  const { fecha, dia } = ctx;
  const n = s.serie.length;
  const tCaja = i => 0.9 + i * 0.26;
  const tCajasFin = tCaja(n - 1) + 0.45;
  const tOp = [0, 1, 2, 3].map(i => tCajasFin + 0.1 + i * 0.12);
  const tCrono = tOp[3] + 0.4;
  const cronometro = 6;
  const tR = tCrono + cronometro;
  const regla = cortarLimpio(s.explicacion, 130);
  const duracion = Math.min(DUR_MAX, Math.max(11, tR + 3.3 + DUR_FINAL));   // cuenta atrás de 6 s y total ≤ 14,9 s
  const FIN = duracion - DUR_FINAL;
  const correcta = s.opciones.findIndex(o => o.correcta);
  const ancho = n <= 5 ? 160 : n <= 6 ? 146 : n <= 7 ? 118 : 104;
  const maxLen = Math.max(...s.serie.map(x => x.length));
  const fuente = Math.round(ancho * (maxLen >= 4 ? 0.36 : 0.52));
  const C = 2 * Math.PI * 87;
  const etiqueta = s.bloque === 'serie_letras' ? 'SERIE DE LETRAS' : 'SERIE NUMÉRICA';

  const cuerpo = `
    <div class="fila rv" id="chip"><span class="chip">PSICOTÉCNICO · ${etiqueta}</span><span class="sub">${cronometro} segundos. Como en el examen.</span></div>
    <div class="pre rv" id="enun">${escaparHtml(s.enunciado)}</div>
    <div class="serie" id="serie">${s.serie.map((x, i) => `<div class="cj rv c ${i === n - 1 ? 'inc' : ''}" id="cj${i}">${escaparHtml(i === n - 1 ? '?' : x)}</div>`).join('')}</div>
    <div class="ops2">${s.opciones.map((o, i) => `<div class="o2 rv" id="op${i}"><span class="letra" id="letra${i}">${LETRAS[i]}</span><span>${escaparHtml(o.texto)}</span></div>`).join('')}</div>
    <div class="slot">
      <div class="crono rv c" id="crono"><svg viewBox="0 0 200 200"><circle cx="100" cy="100" r="87" fill="rgba(8,14,34,.8)" stroke="rgba(255,255,255,.16)" stroke-width="12"/>
        <circle id="arco" cx="100" cy="100" r="87" fill="none" stroke="var(--pri)" stroke-width="12" stroke-linecap="round" stroke-dasharray="${C.toFixed(2)}" stroke-dashoffset="0"/></svg>
        <div class="num" id="num">${cronometro}</div></div>
      <div class="regla caja rv" id="regla"><b>LA REGLA</b>${escaparHtml(regla)}</div>
    </div>`;
  const css = CSS_CAJAS + `
  .sub { font-size:30px; font-weight:700; color:#9DB7EE; }
  .pre { font-size:58px; font-weight:800; letter-spacing:-1.2px; line-height:1.2; text-align:center; }
  .serie { display:flex; gap:${n >= 8 ? 10 : 14}px; justify-content:center; flex-wrap:nowrap; margin:14px 0 18px; }
  .cj { width:${ancho}px; height:${Math.round(ancho * 1.2)}px; border-radius:28px; display:flex; align-items:center; justify-content:center; font-size:${fuente}px; font-weight:800; letter-spacing:-1px;
    background:linear-gradient(180deg,rgba(37,99,235,.42),rgba(30,58,138,.40)); border:2px solid rgba(147,197,253,.5); box-shadow:0 16px 46px rgba(0,0,0,.35), inset 0 1px 0 rgba(255,255,255,.2); }
  .cj.inc { background:linear-gradient(180deg,rgba(245,158,11,.30),rgba(180,83,9,.24)); border:3px solid #FBBF24; color:#FDE68A; box-shadow:0 0 54px rgba(245,158,11,.4); }
  .ops2 { display:grid; grid-template-columns:1fr 1fr; gap:20px; }
  .o2 { display:flex; align-items:center; gap:20px; padding:30px 28px; border-radius:26px; font-size:48px; font-weight:800; background:var(--caja); border:2px solid var(--borde); }
  .o2 .letra { flex:none; width:62px; height:62px; border-radius:18px; background:var(--chip); display:flex; align-items:center; justify-content:center; font-size:34px; }
  .o2.ok { background:linear-gradient(90deg,rgba(4,120,87,.78),rgba(16,185,129,.46)); border:3px solid #10B981; box-shadow:0 10px 48px rgba(16,185,129,.42); }
  .o2.ok .letra { background:#059669; }
  .slot { position:relative; height:270px; }
  .crono { position:absolute; left:50%; top:20px; margin-left:-100px; width:200px; height:200px; }
  .crono svg { position:absolute; inset:0; transform:rotate(-90deg); }
  .crono .num { position:absolute; inset:0; display:flex; align-items:center; justify-content:center; font-size:88px; font-weight:800; letter-spacing:-2px; }
  .regla { position:absolute; left:0; right:0; top:0; padding:28px 36px; font-size:34px; line-height:1.36; color:#DCE9FF; font-weight:600; border-left:7px solid #FBBF24; }
  .regla b { display:block; font-size:24px; letter-spacing:3px; color:#FCD34D; margin-bottom:8px; font-weight:800; }`;
  const script = `
  const N = ${n}; const COR = ${correcta}; const CRONO = ${cronometro}; const C = ${C.toFixed(2)};
  const T_CAJA = ${JSON.stringify(Array.from({ length: n }, (_, i) => tCaja(i)))}; const T_OP = ${JSON.stringify(tOp)};
  const T_CRONO = ${tCrono.toFixed(3)}, T_R = ${tR.toFixed(3)};
  function cuerpo(t) {
    reveal($('chip'), t, 0.2, 0.6); reveal($('enun'), t, 0.5, 0.7);
    for (let i = 0; i < N; i++) reveal($('cj' + i), t, T_CAJA[i], 0.45);
    // La incógnita es lo único que "late": ámbar, en bucle suave, hasta que se revela la respuesta.
    const inc = $('cj' + (N - 1));
    if (t >= T_CAJA[N - 1] + 0.5 && t < T_R) { inc.style.transform = 'scale(' + (1 + 0.045 * Math.sin((t - T_CAJA[N - 1]) * 5.2)).toFixed(4) + ')'; inc.style.boxShadow = '0 0 ' + (50 + 26 * Math.sin((t - T_CAJA[N - 1]) * 5.2)).toFixed(0) + 'px rgba(245,158,11,.5)'; }
    if (t >= T_R) { inc.style.transform = 'scale(1)'; inc.textContent = ${JSON.stringify(s.opciones[correcta]?.texto ?? '?')}; inc.style.background = 'linear-gradient(180deg,rgba(16,185,129,.55),rgba(4,120,87,.5))'; inc.style.borderColor = '#10B981'; inc.style.color = '#fff'; inc.style.boxShadow = '0 0 54px rgba(16,185,129,.5)'; }
    for (let i = 0; i < 4; i++) {
      const op = $('op' + i); reveal(op, t, T_OP[i], 0.5);
      const r = t >= T_R; op.classList.toggle('ok', r && i === COR);
      $('letra' + i).textContent = (r && i === COR) ? '✓' : 'ABCD'[i];
      if (r && i !== COR) op.style.opacity = (1 - 0.68 * prog(t, T_R, 0.4)).toFixed(3);
    }
    const ap = prog(t, T_CRONO - 0.4, 0.45) * (1 - lin(t, T_R - 0.05, 0.25));
    const cr = $('crono'); cr.style.opacity = ap; cr.style.transform = 'translateY(' + ((1 - prog(t, T_CRONO - 0.4, 0.45)) * 30).toFixed(1) + 'px)';
    const resto = clamp(CRONO - (t - T_CRONO), 0, CRONO);
    $('arco').setAttribute('stroke-dashoffset', (C * (1 - resto / CRONO)).toFixed(2));
    const urg = resto <= 2.6 && t >= T_CRONO; $('arco').setAttribute('stroke', urg ? '#F59E0B' : 'var(--pri)');
    $('num').textContent = Math.max(1, Math.ceil(resto)); $('num').style.color = urg ? '#FDE68A' : '#F2F6FF';
    reveal($('regla'), t, T_R + 0.45, 0.6);
  }`;
  const html = shellHistoria({ duracion, fecha, cuerpo, css, script, seed: 'psico' });
  const pistas = [
    { fichero: audio('whoosh.mp3'), t: 0.4, volumen: 0.45 },
    ...s.serie.map((_, i) => ({ fichero: audio('pop.mp3'), t: tCaja(i), volumen: 0.9 })),
    ...tOp.map(t => ({ fichero: audio('pop.mp3'), t, volumen: 0.5 })),
    ...Array.from({ length: cronometro }, (_, k) => ({ fichero: audio('tap.mp3'), t: tCrono + k, volumen: k >= cronometro - 3 ? 1 : 0.45 })),
    { fichero: audio('correct_answer.mp3'), t: tR, volumen: 0.85 },
    pistaFinal(FIN),
  ];
  return { html, duracion, pistas, musica: musicaDelDia(dia), vozRango: null, elegido: s,
    resumen: `Psicotécnico (${etiqueta.toLowerCase()}): ${s.serie.join(', ')}`, con_voz: false };
}

// ═══ h_dato ═══════════════════════════════════════════════════════════════
// d: { valor, etiqueta (HTML ya escapado, admite <b>), anios:[{a,n}]|null, pills:[str]|null, fuente, chip }
export function construirDato(d, ctx) {
  const { fecha, dia } = ctx;
  const duracion = 11;
  const FIN = duracion - DUR_FINAL;
  const tNum = 0.8, durNum = 1.4, tAterr = tNum + durNum;
  const tBarras = tAterr + 1.4;
  const barras = d.anios && d.anios.some(x => x.n > 0);
  const max = barras ? Math.max(...d.anios.map(x => x.n)) : 1;

  const cuerpo = `
    <div class="fila rv" id="chip"><span class="chip">${escaparHtml(d.chip ?? 'EL DATO DEL DÍA')}</span></div>
    <div class="numwrap"><div class="num rv c" id="num">0</div></div>
    <div class="etq rv" id="etq">${d.etiqueta}</div>
    ${barras ? `<div class="barras" id="barras">${d.anios.map((x, i) => `<div class="col"><span class="val rv c" id="bv${i}">${x.n}</span><div class="bar" id="b${i}" style="height:0px"></div><span class="an rv c" id="an${i}">${escaparHtml(x.a)}</span></div>`).join('')}</div>` : ''}
    ${d.pills ? `<div class="pills">${d.pills.map((p, i) => `<div class="pl rv" id="pl${i}">${escaparHtml(p)}</div>`).join('')}</div>` : ''}
    <div class="fte rv" id="fte">${escaparHtml(d.fuente)}</div>`;
  const css = `
  .numwrap { margin:-10px -40px 0; text-align:center; }
  .num { display:inline-block; font-size:380px; line-height:1.02; font-weight:800; letter-spacing:-.045em; font-variant-numeric:tabular-nums; white-space:nowrap;
    background:${PALETAS.defecto.gradNum}; -webkit-background-clip:text; background-clip:text; color:transparent; filter:drop-shadow(0 12px 60px rgba(56,189,248,.35)); }
  .etq { text-align:center; font-size:54px; line-height:1.26; font-weight:700; letter-spacing:-.8px; color:#DCE9FF; padding:0 20px; }
  .etq b { color:var(--acc2); font-weight:800; }
  .barras { display:flex; align-items:flex-end; justify-content:center; gap:22px; height:380px; margin-top:10px; }
  .col { display:flex; flex-direction:column; align-items:center; justify-content:flex-end; gap:8px; width:120px; height:100%; }
  .bar { width:84px; border-radius:16px 16px 6px 6px; background:linear-gradient(180deg,#38BDF8,#2563EB); box-shadow:0 8px 36px rgba(37,99,235,.5); }
  .val { font-size:40px; font-weight:800; }
  .an { font-size:32px; font-weight:700; color:#9DB7EE; }
  .pills { display:flex; flex-direction:column; gap:22px; align-items:center; }
  .pl { padding:24px 44px; border-radius:999px; font-size:46px; font-weight:800; background:var(--caja); border:2px solid var(--borde); }
  .fte { text-align:center; font-size:30px; font-weight:600; color:#7F9AD0; letter-spacing:.3px; }`;
  const script = `
  const VALS = ${JSON.stringify(barras ? d.anios.map(x => x.n) : [])}; const V = ${d.valor}; const MAXV = ${max}; const N = VALS.length; const NP = ${d.pills ? d.pills.length : 0};
  const T_NUM = ${tNum}, DUR_NUM = ${durNum}, T_BAR = ${tBarras.toFixed(2)};
  const fmt = n => String(Math.round(n)).replace(/\\B(?=(\\d{3})+(?!\\d))/g, '.');
  // Se ajusta el tamaño para que la cifra FINAL quepa siempre en el ancho de la historia.
  (function () { const el = $('num'); el.textContent = fmt(V); el.style.fontSize = '380px'; const w = el.getBoundingClientRect().width; el.style.fontSize = Math.max(300, Math.round(380 * Math.min(1, 980 / w))) + 'px'; })();
  function cuerpo(t) {
    reveal($('chip'), t, 0.2, 0.6);
    // La cifra entra con barrido y escala y rueda de 0 a su valor; al aterrizar no se mueve más.
    const el = $('num'); el.textContent = fmt(V * easeOut(lin(t, T_NUM, DUR_NUM)));
    reveal(el, t, T_NUM - 0.1, 0.5);
    reveal($('etq'), t, T_NUM + DUR_NUM + 0.15, 0.7);
    for (let i = 0; i < N; i++) {
      $('b' + i).style.height = Math.round(prog(t, T_BAR + i * 0.13, 0.6) * 290 * (VALS[i] / MAXV)) + 'px';
      reveal($('bv' + i), t, T_BAR + i * 0.13 + 0.3, 0.4); reveal($('an' + i), t, T_BAR + i * 0.13, 0.4);
    }
    for (let i = 0; i < NP; i++) reveal($('pl' + i), t, T_BAR + i * 0.25, 0.55);
    reveal($('fte'), t, T_BAR + 0.7, 0.6);
  }`;
  const html = shellHistoria({ duracion, fecha, cuerpo, css, script, seed: 'dato' });

  const pistas = [
    { fichero: audio('whoosh.mp3'), t: 0.5, volumen: 0.45 },
    ...Array.from({ length: 9 }, (_, k) => ({ fichero: audio('tap.mp3'), t: tNum + k * 0.16, volumen: 0.5 })),
    { fichero: audio('boom.mp3'), t: tAterr - 0.05, volumen: 0.5 },
    ...(barras ? d.anios.map((_, i) => ({ fichero: audio('pop.mp3'), t: tBarras + i * 0.13, volumen: 0.5 })) : []),
    pistaFinal(FIN),
  ];
  return { html, duracion, pistas, musica: musicaDelDia(dia), vozRango: null, resumen: `Dato: ${d.valor} ${limpiarMd(d.etiqueta.replace(/<[^>]+>/g, ''))}`, con_voz: false };
}

// ═══ h_articulo ═══════════════════════════════════════════════════════════
// a: { titulo ('Art. 54'), subtitulo, norma ('Constitución Española'), texto, id }
const RE_PLAZO = /\b(\d[\d.,]*|un|una|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|quince|veinte|treinta|cuarenta y ocho|setenta y dos)\s+(horas|días|meses|años|semanas|euros)\b/i;
const RE_ORGANO = /\b(Tribunal Constitucional|Tribunal Supremo|Defensor del Pueblo|Ministerio Fiscal|Consejo de Ministros|Cortes Generales|Congreso de los Diputados|Congreso|Senado|Gobierno|Rey|Jueces|Juez|Fiscal|Policía Judicial|Cuerpo Nacional de Policía|Guardia Civil|Delegado del Gobierno|Subdelegado del Gobierno|Presidente del Gobierno|Consejo General del Poder Judicial|Fuerzas y Cuerpos de Seguridad)\b/;
const RE_NUMERO = /\b\d[\d.,/]*\b/;

// Palabras clave a resaltar: un plazo, un órgano o una cifra (como mucho dos).
export function palabrasClave(texto) {
  const hallados = [];
  for (const re of [RE_PLAZO, RE_ORGANO, RE_NUMERO]) {
    const m = texto.match(re);
    if (m && !hallados.some(h => m.index < h.fin && m.index + m[0].length > h.ini)) hallados.push({ ini: m.index, fin: m.index + m[0].length });
    if (hallados.length >= 2) break;
  }
  return hallados;
}

// Grupos de 3-4 palabras que respetan, si se puede, las pausas de puntuación.
export function partirGrupos(texto) {
  const palabras = [];
  const re = /\S+/g; let m;
  while ((m = re.exec(texto))) palabras.push({ w: m[0], ini: m.index, fin: m.index + m[0].length });
  const grupos = []; let g = [];
  for (const p of palabras) {
    g.push(p);
    const pausa = /[.;:,]$/.test(p.w);
    const chars = g.reduce((n, x) => n + x.w.length + 1, 0);
    if (g.length >= 4 || chars > 24 || (g.length >= 3 && pausa) || (g.length >= 2 && /[.;]$/.test(p.w))) { grupos.push(g); g = []; }
  }
  if (g.length) { if (g.length <= 2 && grupos.length) grupos[grupos.length - 1].push(...g); else grupos.push(g); }
  return grupos;
}

export async function construirArticulo(candidatos, ctx) {
  const { dir, fecha, dia, params = {} } = ctx;
  const MAX_VOZ = 10.2;
  let elegido = null; let v = null;
  for (const a of candidatos.slice(0, 8)) {
    let intento = voz(a.texto, dir, 'voz.mp3');
    if (!intento) { elegido = a; break; }
    if (intento.dur > MAX_VOZ) intento = voz(a.texto, dir, 'voz.mp3', '+22%');   // artículo largo: voz algo más ágil
    if (intento && intento.dur <= MAX_VOZ) { elegido = a; v = intento; break; }
  }
  if (!elegido) elegido = [...candidatos].sort((a, b) => a.texto.length - b.texto.length)[0];

  const texto = elegido.texto;
  const grupos = partirGrupos(texto);
  const claves = palabrasClave(texto);
  const total = texto.length;
  const tVoz = 1.0;
  // Sin voz, lectura a ~22 caracteres/s; en todo caso el texto entero cabe antes del cierre y la tarjeta final.
  const durLec = v ? v.dur * 0.97 : Math.min(Math.max(3.5, total / 22), DUR_MAX - 1.9 - DUR_FINAL - 0.45 - tVoz);
  let acum = 0;
  const tGrupo = grupos.map(g => { const t = tVoz + (acum / total) * durLec - 0.12; acum += g.at(-1).fin - g[0].ini + 1; return Math.max(0.9, t); });
  const tFinTexto = tVoz + durLec;
  const tCierre = tFinTexto + 0.45;
  const duracion = Math.min(DUR_MAX, Math.max(11, tCierre + 1.9 + DUR_FINAL));
  const FIN = duracion - DUR_FINAL;
  const tam = total <= 120 ? 66 : total <= 170 ? 63 : 60;

  const html_grupos = grupos.map((g, i) => `<span class="g rv" id="g${i}">${g.map(p => {
    const clave = claves.some(c => p.ini < c.fin && p.fin > c.ini);
    const w = escaparHtml(p.w);
    return clave ? `<em>${w}</em>` : w;
  }).join(' ')}</span>`).join(' ');
  const chip = params.chip ?? `ARTÍCULO LITERAL · ${elegido.norma}`;
  const cuerpo = `
    <div class="fila rv" id="chip"><span class="chip" style="${estiloChip(chip)}">${escaparHtml(chip)}</span></div>
    <div class="cab rv" id="cab"><div class="art">${escaparHtml(elegido.titulo)}</div>${elegido.subtitulo ? `<div class="subt">${escaparHtml(elegido.subtitulo)}</div>` : ''}</div>
    <div class="texto">${html_grupos}</div>
    <div class="cierre rv" id="cierre">¿Te lo sabes de memoria?</div>`;
  const css = `
  .cab .art { font-size:160px; font-weight:800; letter-spacing:-4px; line-height:1;
    background:linear-gradient(180deg,#FFFFFF,#9CC4FF); -webkit-background-clip:text; background-clip:text; color:transparent; }
  .cab .subt { margin-top:12px; font-size:40px; font-weight:700; color:#9DB7EE; letter-spacing:-.3px; }
  .texto { font-size:${tam}px; font-weight:800; line-height:1.27; letter-spacing:-1.6px; color:#EEF4FF; text-align:left; }
  .g { display:inline-block; margin-right:.26em; max-width:100%; }
  .g em { font-style:normal; color:var(--acc2); text-shadow:0 0 36px rgba(245,158,11,.5); }
  .cierre { font-size:68px; font-weight:800; letter-spacing:-1.8px; margin-top:6px;
    background:linear-gradient(90deg,var(--pri2),#fff); -webkit-background-clip:text; background-clip:text; color:transparent; }`;
  const script = `
  const T_G = ${JSON.stringify(tGrupo.map(x => +x.toFixed(3)))}; const T_CIERRE = ${tCierre.toFixed(3)};
  function cuerpo(t) {
    reveal($('chip'), t, 0.2, 0.6); reveal($('cab'), t, 0.45, 0.7);
    for (let i = 0; i < T_G.length; i++) reveal($('g' + i), t, T_G[i], 0.42);
    reveal($('cierre'), t, T_CIERRE, 0.6);
  }`;
  const html = shellHistoria({ duracion, fecha, cuerpo, css, script, seed: 'articulo', intensidad: 1 });
  const pistas = [
    { fichero: audio('whoosh.mp3'), t: 0.4, volumen: 0.45 },
    ...grupos.map((_, i) => i % 2 === 0 ? { fichero: audio('pop.mp3'), t: tGrupo[i], volumen: 0.3 } : null).filter(Boolean),
    { fichero: audio('whoosh.mp3'), t: tCierre - 0.05, volumen: 0.35 },
    pistaFinal(FIN),
  ];
  if (v) pistas.push({ fichero: v.fichero, t: tVoz, volumen: 1 });
  return { html, duracion, pistas, musica: musicaDelDia(dia), vozRango: v ? [tVoz, tVoz + v.dur] : null, elegido,
    resumen: `${elegido.titulo} (${elegido.norma}): ${texto}`, con_voz: !!v };
}

// ═══ h_frase ══════════════════════════════════════════════════════════════
// Rediseño del 10-oct (el usuario vio la primera versión «muy cutre»: comillas gigantes que
// tapaban el chip y texto que aparecía lento). Ahora: tipografía cinética palabra a palabra
// (cada palabra entra de golpe, 0,11 s entre ellas, con un tic), la última frase en
// gradiente, una línea de acento que se dibuja al acabar y un golpe de música. Nada de
// chips ni adornos: solo la frase, grande, ocupando la pantalla.
export function construirFrase(frase, ctx) {
  const { fecha, dia } = ctx;
  const duracion = 9;
  const FIN = duracion - DUR_FINAL;
  const partes = frase.split(/(?<=[.?!])\s+/).filter(Boolean);
  const palabras = [];                   // { txt, seg } · seg = pertenece a la última frase
  partes.forEach((p, i) => p.split(/\s+/).forEach(w => palabras.push({ txt: w, seg: partes.length > 1 && i === partes.length - 1 })));
  const largo = frase.length;
  const tam = largo <= 45 ? 118 : largo <= 70 ? 104 : largo <= 95 ? 92 : 82;
  const tIni = 0.35, paso = 0.11;
  const tPal = palabras.map((_, i) => tIni + i * paso);
  const tFinPal = tPal.at(-1) + 0.3;     // última palabra ya en pantalla
  const cuerpo = `
    <div class="frase" id="frase">${(() => { let k = 0; return partes.map((p, i) => `<div class="pf ${partes.length > 1 && i === partes.length - 1 ? 'seg' : ''}">${
        p.split(/\s+/).map(w => `<span class="w" id="w${k++}">${escaparHtml(w)}</span>`).join(' ')}</div>`).join(''); })()}</div>
    <div class="raya" id="raya"></div>`;
  const css = `
  #zona { align-items:center; text-align:center; gap:48px; }
  .frase { display:flex; flex-direction:column; gap:30px; }
  .pf { font-size:${tam}px; font-weight:800; line-height:1.08; letter-spacing:-.045em; color:#fff; text-shadow:0 8px 60px rgba(0,0,0,.5); }
  .pf.seg .w { background:linear-gradient(180deg,#FFFFFF,#9CC4FF 60%,#67E8F9); -webkit-background-clip:text; background-clip:text; color:transparent; filter:drop-shadow(0 6px 40px rgba(56,189,248,.35)); }
  .w { display:inline-block; opacity:0; will-change:transform, opacity; }
  .raya { width:0; height:8px; border-radius:4px; background:linear-gradient(90deg,var(--pri),#67E8F9); box-shadow:0 0 34px var(--chipSombra); }`;
  const script = `
  const T_W = ${JSON.stringify(tPal)}; const T_RAYA = ${tFinPal.toFixed(3)};
  function cuerpo(t) {
    for (let i = 0; i < T_W.length; i++) {
      const el = $('w' + i); const p = prog(t, T_W[i], 0.16);
      el.style.opacity = p; el.style.transform = 'translateY(' + ((1 - p) * 26).toFixed(1) + 'px) scale(' + (1.28 - 0.28 * p).toFixed(3) + ')';
    }
    $('raya').style.width = (prog(t, T_RAYA, 0.5) * 420).toFixed(1) + 'px';
  }`;
  const html = shellHistoria({ duracion, fecha, cuerpo, css, script, seed: 'frase', intensidad: 1.6, nParticulas: 48 });
  // Un tic suave por palabra (cada dos, para no saturar), golpe en la última y riser corto al final.
  const pistas = [
    ...tPal.filter((_, i) => i % 2 === 0).map(t => ({ fichero: audio('tap.mp3'), t, volumen: 0.28 })),
    { fichero: audio('boom.mp3'), t: tPal.at(-1), volumen: 0.5 },
    { fichero: audio('whoosh.mp3'), t: tFinPal, volumen: 0.3 },
    pistaFinal(FIN),
  ];
  return { html, duracion, pistas, musica: musicaDelDia(dia), vozRango: null, resumen: `Frase: ${frase}`, con_voz: false };
}

// ═══ h_cuenta_atras ═══════════════════════════════════════════════════════
export function diasHasta(fechaHoy, fechaObjetivo) {
  return Math.round((Date.parse(fechaObjetivo + 'T12:00:00Z') - Date.parse(fechaHoy + 'T12:00:00Z')) / 86400000);
}

export function construirCuentaAtras(objetivo, ctx) {
  const { fecha, dia } = ctx;
  const dias = diasHasta(fecha, objetivo.fecha);
  const hoy = dias <= 0;
  const duracion = 10;
  const FIN = duracion - DUR_FINAL;
  const R = 372; const C = 2 * Math.PI * R;
  const tAnillo = 0.5, tNum = 1.35;
  const cuerpo = `
    <div class="ringwrap">
      <svg class="ring" viewBox="0 0 800 800"><circle cx="400" cy="400" r="${R}" fill="none" stroke="rgba(255,255,255,.10)" stroke-width="14"/>
        <circle id="arco" cx="400" cy="400" r="${R}" fill="none" stroke="url(#gr)" stroke-width="14" stroke-linecap="round" stroke-dasharray="${C.toFixed(1)}" stroke-dashoffset="${C.toFixed(1)}"/>
        <defs><linearGradient id="gr" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#38BDF8"/><stop offset=".55" stop-color="#6366F1"/><stop offset="1" stop-color="#A78BFA"/></linearGradient></defs></svg>
      <div class="gnum rv c" id="num">${hoy ? 'HOY' : dias}</div>
    </div>
    ${hoy ? '' : `<div class="dias rv c" id="dias">${dias === 1 ? 'DÍA' : 'DÍAS'}</div>`}
    <div class="tit rv c" id="tit">${escaparHtml(objetivo.titulo)}</div>
    <div class="sub2 rv c" id="sub">${escaparHtml(objetivo.sub)}</div>`;
  const css = `
  #zona { align-items:center; text-align:center; gap:18px; }
  .ringwrap { position:relative; width:800px; height:800px; flex:none; }
  .ring { position:absolute; inset:0; transform:rotate(-90deg); }
  .gnum { position:absolute; inset:0; display:flex; align-items:center; justify-content:center; font-size:${hoy ? 330 : 430}px; font-weight:800; letter-spacing:-.05em; line-height:1;
    background:linear-gradient(180deg,#FFFFFF 0%,#A5C8FF 42%,#818CF8 100%); -webkit-background-clip:text; background-clip:text; color:transparent;
    filter:drop-shadow(0 14px 70px rgba(99,102,241,.5)); }
  .dias { font-size:104px; font-weight:800; letter-spacing:.2em; margin-top:-30px; color:#fff; padding-left:.2em; }
  .tit { font-size:76px; font-weight:800; letter-spacing:-2.4px; line-height:1.08; color:var(--pri2); }
  .sub2 { font-size:44px; font-weight:600; line-height:1.34; color:#C7D7F5; max-width:880px; }`;
  const script = `
  const C = ${C.toFixed(1)}, T_ANILLO = ${tAnillo}, T_NUM = ${tNum};
  function cuerpo(t) {
    $('arco').setAttribute('stroke-dashoffset', (C * (1 - easeOut(lin(t, T_ANILLO, 1.9)))).toFixed(1));
    // El número "cae" una sola vez desde arriba y se queda quieto.
    const n = $('num'); const p = prog(t, T_NUM, 0.6);
    n.style.opacity = p; n.style.transform = 'translateY(' + (-(1 - p) * 140).toFixed(1) + 'px) scale(' + (1.12 - 0.12 * p).toFixed(4) + ')';
    ${hoy ? '' : "reveal($('dias'), t, T_NUM + 0.55, 0.6);"}
    reveal($('tit'), t, T_NUM + 0.85, 0.7); reveal($('sub'), t, T_NUM + 1.4, 0.8);
  }`;
  const html = shellHistoria({ duracion, fecha, cuerpo, css, script, seed: 'cuenta', intensidad: 1.15 });
  const pistas = [
    { fichero: audio('riser.mp3'), t: tNum - 1.6, volumen: 0.4 },
    { fichero: audio('boom.mp3'), t: tNum + 0.22, volumen: 0.75 },
    { fichero: audio('whoosh.mp3'), t: tNum + 0.85, volumen: 0.35 },
    pistaFinal(FIN),
  ];
  return { html, duracion, pistas, musica: musicaDelDia(dia), vozRango: null,
    resumen: hoy ? `Hoy: ${objetivo.titulo}. ${objetivo.sub}` : `Faltan ${dias} ${dias === 1 ? 'día' : 'días'} ${objetivo.titulo}. ${objetivo.sub}`, con_voz: false, dias };
}

// ═══ h_especial ═══════════════════════════════════════════════════════════
export function construirEspecial(e, ctx) {
  const { fecha, dia } = ctx;
  const duracion = 12;
  const FIN = duracion - DUR_FINAL;
  const titulo = String(e.titulo).slice(0, 36);
  const tam = titulo.length <= 16 ? 120 : titulo.length <= 26 ? 114 : 110;
  const rnd = semilla(`${fecha}|confeti`);
  const colores = ['#60A5FA', '#F59E0B', '#34D399', '#F472B6', '#A78BFA', '#67E8F9', '#FDE68A'];
  const piezas = Array.from({ length: 64 }, () => ({
    x: Math.round(rnd() * 1080), v: 330 + rnd() * 420, t0: 1.6 + rnd() * 2.2, w: 10 + Math.round(rnd() * 8), h: 18 + Math.round(rnd() * 14),
    c: colores[Math.floor(rnd() * colores.length)], ph: rnd() * 6.28, giro: 120 + rnd() * 360, a: 0.55 + rnd() * 0.4,
  }));
  const extraFondo = `<div id="confeti">${piezas.map((p, i) => `<div class="cf" id="cf${i}" style="width:${p.w}px;height:${p.h}px;background:${p.c};"></div>`).join('')}</div>
    <style>#confeti{position:absolute;inset:0;overflow:hidden;} .cf{position:absolute;left:0;top:0;border-radius:3px;opacity:0;}</style>`;
  const cuerpo = `
    <div class="emoji rv c" id="emoji">${e.emoji ?? '✨'}</div>
    <div class="tit rv c" id="tit">${escaparHtml(titulo)}</div>
    <div class="sub3 rv c" id="sub">${escaparHtml(e.sub ?? '')}</div>`;
  const css = `
  #zona { align-items:center; text-align:center; gap:50px; }
  .emoji { font-size:360px; line-height:1; filter:drop-shadow(0 20px 70px rgba(245,158,11,.4)); }
  .tit { font-size:${tam}px; font-weight:800; letter-spacing:-.045em; line-height:1.04; color:#fff; text-shadow:0 8px 50px rgba(0,0,0,.4); }
  .sub3 { font-size:48px; font-weight:600; line-height:1.34; color:#C7D7F5; max-width:900px; }`;
  const script = `
  const CF = ${JSON.stringify(piezas)}; const T_E = 2.1;
  function cuerpo(t) {
    const em = $('emoji'); const p = prog(t, T_E, 0.7);
    em.style.opacity = p; em.style.transform = 'scale(' + (0.82 + 0.18 * p).toFixed(4) + ')';
    reveal($('tit'), t, T_E + 0.4, 0.8); reveal($('sub'), t, T_E + 1.5, 0.8);
    CF.forEach((c, i) => {
      const el = $('cf' + i); const dt = t - c.t0;
      if (dt < 0) { el.style.opacity = 0; return; }
      const H = 2100; const y = ((dt * c.v) % H) - 80;
      el.style.opacity = c.a;
      el.style.transform = 'translate(' + (c.x + Math.sin(dt * 1.6 + c.ph) * 38).toFixed(1) + 'px,' + y.toFixed(1) + 'px) rotate(' + (dt * c.giro).toFixed(0) + 'deg) rotateX(' + (dt * 220).toFixed(0) + 'deg)';
    });
  }`;
  const html = shellHistoria({ duracion, fecha, cuerpo, css, script, extraFondo, seed: 'especial', intensidad: 1.25, nParticulas: 46 });
  const pistas = [
    { fichero: audio('riser.mp3'), t: 0.0, volumen: 0.6 },
    { fichero: audio('boom.mp3'), t: 2.05, volumen: 0.7 },
    { fichero: audio('whoosh.mp3'), t: 2.45, volumen: 0.4 },
    { fichero: audio('pop.mp3'), t: 3.6, volumen: 0.5 },
    pistaFinal(FIN),
  ];
  return { html, duracion, pistas, musica: musicaDelDia(dia), vozRango: null, resumen: `${titulo}. ${e.sub ?? ''}`.trim(), con_voz: false };
}
