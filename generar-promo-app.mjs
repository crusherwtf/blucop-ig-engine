// Especial (fuera del calendario): promoción de la APP NUEVA de BluCop (versión 1.0.70,
// diciembre de 2026): sesión guiada con ejercicios, rombo, fin de test en tres pantallas y
// psicotécnicos renovados. Reel vertical 1080x1920 de unos 30 s con capturas REALES de la
// app (repo de la web, `tasks/capturas-app/`) dentro de un móvil, rótulos cortos animados,
// música propia y la voz de marca (Sheila) SOLO en el gancho y en el cierre.
//
//   node generar-promo-app.mjs        → deja todo en cola/especial-app-nueva-2026-12-10/
//   node publicar.mjs cola/especial-app-nueva-2026-12-10
//   TIKTOK_FORZAR=1 node publicar-tiktok.mjs cola/especial-app-nueva-2026-12-10-tiktok
//
// La carpeta NO empieza por la fecha a propósito (candado de mediodía).
// Voz: una sola toma, una sola vez (se guarda en `trabajo/`). Si ElevenLabs no puede, el
// reel sale SIN voz (nunca con edge-tts: al dueño no le gusta).
// Tiendas: el día del anuncio la versión estaba publicada en Google Play y pendiente de
// revisión en Apple; por eso el cierre dice «muy pronto en iPhone». PROMO_IOS=1 lo cambia.
import { chromium } from 'playwright';
import { readFileSync, writeFileSync, existsSync, rmSync } from 'node:fs';
import { execSync } from 'node:child_process';
import path from 'node:path';
import { RAIZ, asegurarDir } from './lib/util.mjs';
import { capturarFotogramas, montarReel, sintetizarSecuencia, duracionAudio, audio } from './lib/reel.mjs';

const WEB = process.env.BLUCOP_WEB ?? path.join(process.env.HOME, 'Projects', 'blucop');
const CAPT = path.join(WEB, 'tasks', 'capturas-app');
const FUENTES = path.join(WEB, 'tools', 'temario-pdf', 'fonts');
const IOS = !!process.env.PROMO_IOS;

const dir = asegurarDir(path.join(RAIZ, 'cola', 'especial-app-nueva-2026-12-10'));
const trabajo = asegurarDir(path.join(dir, 'trabajo'));
const FPS = 30;
const IW = 1206, IH = 2622;          // tamaño de las capturas del simulador

const b64 = (f, tipo) => `data:${tipo};base64,${readFileSync(f).toString('base64')}`;
const LOGO = b64(path.join(RAIZ, 'marca', 'logo.png'), 'image/png');
// Las capturas pesan 2 MB cada una: se reducen una vez a JPG de 720 de ancho.
function img(f) {
  const jpg = path.join(trabajo, f.replace(/\.png$/, '.jpg'));
  if (!existsSync(jpg)) execSync(`ffmpeg -hide_banner -loglevel error -y -i "${path.join(CAPT, f)}" -vf scale=720:-1 -q:v 3 "${jpg}"`);
  return b64(jpg, 'image/jpeg');
}

// ── Voz (una sola toma, una sola vez) ────────────────────────────────────────
const FRASES = [
  'BluCop se ha renovado: ahora, estudiar para Policía Nacional engancha.',
  IOS ? 'Actualiza la app y haz hoy tu primera sesión.' : 'Haz hoy tu primera sesión. Ya en Google Play, y muy pronto en iPhone.',
];
const vozFich = FRASES.map((_, i) => path.join(trabajo, `voz-${i + 1}.mp3`));
const sinVozMarca = path.join(trabajo, 'sin-voz.txt');
let voces = vozFich.map(f => (existsSync(f) ? f : null));
if (voces.some(v => !v) && !existsSync(sinVozMarca) && !process.env.PROMO_SIN_VOZ) {
  console.error(`Voz: sintetizando ${FRASES.join(' ').length} caracteres con ElevenLabs (una toma)…`);
  voces = sintetizarSecuencia(FRASES, vozFich, { margenCupo: 0, soloEleven: true });
  if (voces.some(v => !v)) {
    writeFileSync(sinVozMarca, `ElevenLabs no pudo el ${new Date().toISOString()}: el reel sale sin voz.\n`);
    voces = [null, null];
  }
}
if (voces.some(v => !v)) voces = [null, null];
const conVoz = voces.every(Boolean);
const durVoz = voces.map(v => (v ? duracionAudio(v) : 0));
console.error(conVoz ? `Voz: ${durVoz.map(d => d.toFixed(2)).join(' s + ')} s` : 'Voz: sin voz (música y rótulos).');

// ── Guion ────────────────────────────────────────────────────────────────────
// Cada plano: rótulo (líneas; *texto* = azul), captura y, si lleva `img2`, una segunda
// captura que entra en `tc` (segundos desde el inicio del plano) con un pequeño salto.
// `foco` = recuadro que late sobre la captura (píxeles de la captura original, 1206 de ancho).
const PLANOS = [
  { id: 'gancho', t0: 0, t1: 3.2, kicker: 'Nueva versión de la app',
    rotulo: ['Tu sesión de hoy,', '*como un juego*'], tam: 78,
    img: '05-inicio.png', foco: { x: 115, y: 1322, w: 976, h: 176, r: 44, t: 2.0 } },
  { id: 'rafaga', t0: 3.2, t1: 6.0, rotulo: ['*Ráfaga:*', '¿verdadero o falso?'],
    img: '08-sesion-rafaga.png', img2: '09-sesion-puntos.png', tc: 1.45 },
  { id: 'rombo', t0: 6.0, t1: 8.3, rotulo: ['Cada acierto', '*suma puntos*'],
    img: '17-ejercicio-pantalla-completa.png' },
  { id: 'vidas', t0: 8.3, t1: 10.6, rotulo: ['Tres vidas.', '*No las pierdas*'],
    img: '11-sesion-tres-vidas.png' },
  { id: 'duelo', t0: 10.6, t1: 13.0, rotulo: ['Duelo contra', '*un rival de práctica*'], tam: 74,
    img: '12-sesion-duelo.png', img2: '13-sesion-has-mejorado.png', tc: 1.35 },
  { id: 'trampa', t0: 13.0, t1: 15.4, rotulo: ['Preguntas reales', '*de examen*'],
    img: '28-caza-la-trampa-pregunta.png', foco: { x: 92, y: 394, w: 446, h: 68, r: 20, t: 13.9 } },
  { id: 'porque', t0: 15.4, t1: 18.0, rotulo: ['¿Fallas? Te explica', '*el porqué*'],
    img: '19-boton-por-que.png', img2: '20-explicacion-del-fallo.png', tc: 1.2 },
  { id: 'psico', t0: 18.0, t1: 20.6, rotulo: ['Psicotécnicos', '*renovados*'],
    img: '22-psicotecnicos-entrada.png', img2: '23-psicotecnicos-puntos.png', tc: 1.4 },
  { id: 'nota', t0: 20.6, t1: 23.6, rotulo: ['Al acabar, tu nota', '*frente al corte*'],
    img: '02-resultado.png', img2: '03-nota.png', tc: 1.3 },
  { id: 'racha', t0: 23.6, t1: 25.8, rotulo: ['Tu *racha*', 'día a día'],
    img: '04-racha.png' },
];
const T_CIERRE = 25.8;
const DURACION = 30.4;

// ── Geometría del móvil (píxeles del lienzo) ─────────────────────────────────
const MOVIL = { sw: 548, borde: 15, top: 470 };
MOVIL.sh = Math.round(MOVIL.sw * IH / IW);            // 1191
MOVIL.w = MOVIL.sw + 2 * MOVIL.borde; MOVIL.h = MOVIL.sh + 2 * MOVIL.borde;
const ESC = MOVIL.sw / IW;

function rotuloHtml(lineas) {
  return lineas.map(l => `<div class="linea">${l.split(/(\*[^*]+\*)/).filter(Boolean).map(seg => {
    const azul = seg.startsWith('*');
    const txt = azul ? seg.slice(1, -1) : seg;
    return txt.split(' ').filter(Boolean).map(p => `<span class="pal${azul ? ' azul' : ''}">${p}</span>`).join(' ');
  }).join(' ')}</div>`).join('');
}

function html({ fijo = null } = {}) {
  const fuente = w => `@font-face{font-family:Inter;font-weight:${w};src:url(${b64(path.join(FUENTES, `Inter-${w}.ttf`), 'font/ttf')}) format('truetype')}`;
  const planos = PLANOS.map((p, i) => `<section class="plano" id="pl${i}">
      ${p.kicker ? `<div class="kicker" id="kick${i}"><img src="${LOGO}">${p.kicker}</div>` : ''}
      <div class="rotulo" id="rot${i}" style="font-size:${p.tam ?? 80}px;top:${p.kicker ? 280 : 248}px">${rotuloHtml(p.rotulo)}</div>
      <div class="halo" id="halo${i}"></div>
      <div class="movil" id="disp${i}" style="left:${(1080 - MOVIL.w) / 2}px;top:${MOVIL.top}px;width:${MOVIL.w}px;height:${MOVIL.h}px">
        <div class="pantalla" style="left:${MOVIL.borde}px;top:${MOVIL.borde}px;width:${MOVIL.sw}px;height:${MOVIL.sh}px">
          <img id="a${i}" src="${img(p.img)}">
          ${p.img2 ? `<img id="b${i}" src="${img(p.img2)}" style="opacity:0">` : ''}
          ${p.foco ? `<div class="foco" id="foco${i}" style="left:${p.foco.x * ESC}px;top:${p.foco.y * ESC}px;width:${p.foco.w * ESC}px;height:${p.foco.h * ESC}px;border-radius:${p.foco.r * ESC}px"></div>` : ''}
        </div>
        <div class="isla"></div>
      </div>
    </section>`).join('');

  return `<!doctype html><html><head><meta charset="utf-8"><style>
  ${[500, 600, 700, 800].map(fuente).join('\n')}
  * { margin:0; padding:0; box-sizing:border-box; }
  html,body { width:1080px; height:1920px; overflow:hidden; }
  body { font-family: Inter, sans-serif; position:relative; background:#070b16; }
  .fondo { position:absolute; inset:0; background: radial-gradient(900px 700px at 85% 6%, rgba(59,111,255,.30), transparent 60%),
      radial-gradient(800px 700px at 0% 96%, rgba(59,111,255,.18), transparent 60%), linear-gradient(180deg,#0b1122,#060913); }
  .puntos { position:absolute; inset:0; background-image: radial-gradient(rgba(111,155,255,.13) 1.6px, transparent 1.6px); background-size:46px 46px; }
  .plano { position:absolute; inset:0; will-change:transform,opacity; }
  .kicker { position:absolute; left:0; right:0; top:196px; margin:0 auto; width:max-content; display:flex; align-items:center; gap:14px;
    padding:12px 28px 12px 16px; border-radius:999px; background:#fff; color:#1a56f0; font-size:32px; font-weight:800; letter-spacing:-.3px;
    box-shadow:0 10px 40px rgba(59,111,255,.45); opacity:0; }
  .kicker img { width:44px; height:44px; }
  .rotulo { position:absolute; left:50px; right:50px; text-align:center; font-weight:800; letter-spacing:-2.6px; line-height:1.05; color:#fff; }
  .rotulo .linea { white-space:nowrap; }
  .pal { display:inline-block; will-change:transform,opacity; }
  .azul { color:#6f9bff; }
  .halo { position:absolute; left:140px; top:620px; width:800px; height:900px; border-radius:50%;
    background: radial-gradient(closest-side, rgba(59,111,255,.38), transparent 70%); }
  .movil { position:absolute; border-radius:84px; background:#020409; will-change:transform;
    box-shadow:0 0 0 3px #3a4660 inset, 0 0 0 2px rgba(111,155,255,.40), 0 50px 120px rgba(0,0,0,.7), 0 0 110px rgba(59,111,255,.30); }
  .movil .isla { position:absolute; left:50%; top:${MOVIL.borde + 13}px; width:156px; height:44px; margin-left:-78px; border-radius:30px; background:#000; }
  .pantalla { position:absolute; overflow:hidden; border-radius:70px; background:#0b0f1a; }
  .pantalla img { position:absolute; left:0; top:0; width:100%; height:100%; display:block; will-change:transform,opacity; }
  .foco { position:absolute; border:5px solid #ffb020; opacity:0; }
  /* Cierre */
  #cierre { position:absolute; inset:0; display:flex; flex-direction:column; align-items:center; justify-content:center; text-align:center; padding:0 70px 140px; opacity:0; }
  #cierre .logo { width:290px; height:290px; margin-bottom:10px; filter:drop-shadow(0 0 60px rgba(59,111,255,.6)); }
  #cierre .marca { font-size:156px; font-weight:800; letter-spacing:-5px; color:#fff; line-height:1; }
  #cierre .marca span { color:#3b6fff; }
  #cierre .lema { margin-top:34px; font-size:60px; font-weight:800; letter-spacing:-1.6px; color:#fff; line-height:1.12; }
  #cierre .lema span { color:#6f9bff; }
  #cierre .boton { margin-top:54px; display:flex; align-items:center; gap:22px; padding:34px 48px; border-radius:30px; background:#1a56f0; color:#fff;
    font-size:54px; font-weight:800; letter-spacing:-1px; box-shadow:0 24px 70px rgba(26,86,240,.55); }
  #cierre .boton i { font-style:normal; display:flex; align-items:center; justify-content:center; width:62px; height:62px; border-radius:18px; background:rgba(255,255,255,.2); font-size:36px; }
  #cierre .tiendas { margin-top:46px; display:flex; gap:18px; }
  #cierre .tienda { padding:22px 36px; border-radius:22px; background:#fff; color:#0c1322; font-size:40px; font-weight:800; line-height:1.15; text-align:left; }
  #cierre .tienda small { display:block; font-size:24px; font-weight:700; color:#475569; }
  #cierre .tienda.pronto { background:rgba(255,255,255,.10); color:#fff; box-shadow:0 0 0 2px rgba(255,255,255,.22) inset; }
  #cierre .tienda.pronto small { color:#aab4c8; }
  #cierre .dato { margin-top:44px; font-size:36px; font-weight:700; color:#aab4c8; }
  #cierre .c { opacity:0; will-change:transform,opacity; }
  </style></head><body>
  <div class="fondo"><div class="puntos"></div></div>
  ${planos}
  <div id="cierre">
    <img class="logo c" id="c0" src="${LOGO}">
    <div class="marca c" id="c1">Blu<span>Cop</span></div>
    <div class="lema c" id="c2">Estudia para Policía Nacional<br><span>y que te apetezca volver</span></div>
    <div class="boton c" id="c3">Haz tu sesión de hoy <i>→</i></div>
    <div class="tiendas c" id="c4">
      <div class="tienda"><small>Ya disponible en</small>Google Play</div>
      <div class="tienda${IOS ? '' : ' pronto'}"><small>${IOS ? 'Ya disponible en' : 'Muy pronto en'}</small>App Store</div>
    </div>
    <div class="dato c" id="c5">Más de 55.000 preguntas · blucop.es</div>
  </div>
  <script>
  const P = ${JSON.stringify(PLANOS.map(p => ({ t0: p.t0, t1: p.t1, foco: p.foco ?? null, kicker: !!p.kicker, tc: p.img2 ? p.tc : null })))};
  const T_CIERRE = ${T_CIERRE};
  const TR = 0.36;
  const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const eOut = x => 1 - Math.pow(1 - cl(x), 3);
  const eInOut = x => { x = cl(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
  const eBack = x => { x = cl(x); const c1 = 1.9, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
  const $ = id => document.getElementById(id);
  const pals = P.map((_, i) => [...document.querySelectorAll('#rot' + i + ' .pal')]);

  window.__setT = function (t) {
    P.forEach((p, i) => {
      const el = $('pl' + i);
      const fin = i === P.length - 1 ? T_CIERRE : p.t1;
      if (t < p.t0 - 0.01 || t > fin + TR) { el.style.opacity = 0; el.style.display = 'none'; return; }
      el.style.display = 'block';
      // Entrada: los pares llegan por la derecha y los impares por la izquierda; salida al lado contrario.
      const lado = i % 2 ? -1 : 1;
      const ent = i === 0 ? 1 : eOut((t - p.t0) / TR);
      const sal = eInOut((t - fin) / TR);
      el.style.transform = 'translateX(' + (lado * (1 - ent) * 1080 - lado * sal * 520).toFixed(1) + 'px)';
      el.style.opacity = (i === 0 ? 1 : cl(ent * 1.6)) * (1 - sal);
      // Rótulo: palabra a palabra, sube y se queda quieto.
      pals[i].forEach((w, k) => {
        const a = eOut((t - p.t0 - 0.10 - k * 0.06) / 0.34);
        w.style.opacity = a; w.style.transform = 'translateY(' + ((1 - a) * 46).toFixed(1) + 'px)';
      });
      if (p.kicker) { const a = eOut((t - 0.05) / 0.4); const k = $('kick' + i); k.style.opacity = a; k.style.transform = 'translateY(' + ((1 - a) * -30) + 'px)'; }
      // Móvil: el primero entra desde abajo; los demás, un pequeño salto. Después crece despacio.
      const d = $('disp' + i);
      const crece = 1 + 0.035 * cl((t - p.t0) / (fin - p.t0));
      const giro = lado * 2.2 * (1 - eOut((t - p.t0) / 0.8));
      if (i === 0) { const a = eOut((t - 0.2) / 0.9); d.style.transform = 'translateY(' + ((1 - a) * 1000).toFixed(1) + 'px) scale(' + crece.toFixed(4) + ')'; }
      else { const a = eOut((t - p.t0) / 0.6); d.style.transform = 'translateY(' + ((1 - a) * 70).toFixed(1) + 'px) rotate(' + giro.toFixed(2) + 'deg) scale(' + crece.toFixed(4) + ')'; }
      $('halo' + i).style.opacity = 0.6 + 0.4 * eOut((t - p.t0) / 0.8);
      // Segunda captura: entra con un salto (escala 1,06 → 1) mientras la primera se va.
      if (p.tc != null) {
        const k = cl((t - p.t0 - p.tc) / 0.22);
        $('b' + i).style.opacity = k;
        $('b' + i).style.transform = 'scale(' + (1.07 - 0.07 * eOut((t - p.t0 - p.tc) / 0.4)).toFixed(4) + ')';
      }
      if (p.foco) {
        const f = $('foco' + i); const a = cl((t - p.foco.t) / 0.2); const r = cl((t - p.foco.t) / 0.8);
        f.style.opacity = a;
        f.style.boxShadow = '0 0 0 ' + (r * 20).toFixed(1) + 'px rgba(255,176,32,' + (0.40 * (1 - r)).toFixed(3) + ')';
      }
    });
    // Cierre: entra con barrido y cada pieza sube escalonada; el logo con rebote.
    const c = $('cierre');
    const ent = eOut((t - T_CIERRE) / TR);
    c.style.opacity = cl(ent * 1.6);
    c.style.transform = 'translateX(' + ((1 - ent) * 1080).toFixed(1) + 'px)';
    for (let j = 0; j < 6; j++) {
      const el = $('c' + j);
      if (j === 0) { const a = eBack((t - T_CIERRE - 0.15) / 0.6); el.style.opacity = cl((t - T_CIERRE - 0.15) / 0.12); el.style.transform = 'scale(' + Math.max(0, a).toFixed(3) + ')'; continue; }
      const a = eOut((t - T_CIERRE - 0.3 - j * 0.15) / 0.45);
      el.style.opacity = a; el.style.transform = 'translateY(' + ((1 - a) * 50).toFixed(1) + 'px)';
    }
  };
  window.__setT(${fijo ?? 0});
  </script></body></html>`;
}

// ── Render ──────────────────────────────────────────────────────────────────
const pagina = html();
writeFileSync(path.join(trabajo, 'promo.html'), pagina);

// Revisión: PROMO_FOTOS="1.5,4.8" saca solo esos instantes (sin vídeo) a trabajo/rev-*.jpg.
if (process.env.PROMO_FOTOS) {
  const nav = await chromium.launch();
  const p = await nav.newPage({ viewport: { width: 1080, height: 1920 } });
  await p.setContent(pagina, { waitUntil: 'networkidle' });
  await p.evaluate(() => document.fonts?.ready);
  for (const t of process.env.PROMO_FOTOS.split(',').map(Number)) {
    await p.evaluate(x => window.__setT(x), t);
    await p.screenshot({ path: path.join(trabajo, `rev-${t.toFixed(2)}.jpg`), type: 'jpeg', quality: 80 });
  }
  await nav.close();
  console.log('revisión en', trabajo);
  process.exit(0);
}

const dirFrames = await capturarFotogramas(pagina, { duracion: DURACION, fps: FPS, dir: trabajo });

// Audio: música propia, barrido en cada cambio de plano, «pop» en cada segunda captura y la voz.
const tVoz = [0.2, T_CIERRE + 0.5];
const pistas = [];
PLANOS.slice(1).forEach(p => pistas.push({ fichero: audio('whoosh.mp3'), t: p.t0 - 0.08, volumen: 0.30 }));
pistas.push({ fichero: audio('whoosh.mp3'), t: T_CIERRE - 0.08, volumen: 0.30 });
PLANOS.forEach(p => p.img2 && pistas.push({ fichero: audio('correct_answer.mp3'), t: p.t0 + p.tc, volumen: 0.34 }));
PLANOS.forEach(p => p.foco && pistas.push({ fichero: audio('pop.mp3'), t: p.foco.t, volumen: 0.6 }));
pistas.push({ fichero: audio('riser.mp3'), t: T_CIERRE - 1.9, volumen: 0.22 });
pistas.push({ fichero: audio('boom.mp3'), t: T_CIERRE + 0.1, volumen: 0.4 });
if (conVoz) voces.forEach((v, i) => pistas.push({ fichero: v, t: tVoz[i], volumen: 1.25 }));

const salida = path.join(dir, 'reel.mp4');
const MUSICA = audio('musica-tap.mp3');
montarReel({ dirFrames, fps: FPS, duracion: DURACION, salida, musica: { fichero: MUSICA, volumen: 0.32 }, pistas, vozRango: null });
if (conVoz) {
  // Dos tramos con voz (gancho y cierre): se vuelve a mezclar con la música bajada en ambos.
  const tmp = path.join(trabajo, 'mezcla.mp4');
  const r1 = [tVoz[0], tVoz[0] + durVoz[0] + 0.2], r2 = [tVoz[1], tVoz[1] + durVoz[1] + 0.3];
  const duck = `volume='if(between(t,${r1[0]},${r1[1].toFixed(2)})+between(t,${r2[0]},${r2[1].toFixed(2)}),0.13,0.32)':eval=frame`;
  const fmt = 'aformat=sample_rates=48000:channel_layouts=stereo';
  const entradas = [`-i "${salida}"`, `-i "${MUSICA}"`, ...pistas.map(p => `-i "${p.fichero}"`)];
  const filtros = [`[1:a]${fmt},${duck},afade=t=in:st=0:d=0.6,afade=t=out:st=${(DURACION - 2).toFixed(2)}:d=2[m]`];
  pistas.forEach((p, i) => { const ms = Math.round(p.t * 1000); filtros.push(`[${i + 2}:a]${fmt},volume=${p.volumen},adelay=${ms}|${ms}[a${i}]`); });
  filtros.push(`[m]${pistas.map((_, i) => `[a${i}]`).join('')}amix=inputs=${pistas.length + 1}:duration=first:normalize=0,alimiter=limit=0.89[aout]`);
  execSync(`ffmpeg -hide_banner -loglevel error -y ${entradas.join(' ')} -filter_complex "${filtros.join(';')}" -map 0:v -map "[aout]" -c:v copy -c:a aac -b:a 160k -t ${DURACION} -movflags +faststart "${tmp}"`, { stdio: 'inherit' });
  rmSync(salida); writeFileSync(salida, readFileSync(tmp)); rmSync(tmp);
}

// Portada: el gancho ya completo.
const PORTADA_T = 2.9;
{
  const nav = await chromium.launch();
  const p = await nav.newPage({ viewport: { width: 1080, height: 1920 } });
  await p.setContent(pagina, { waitUntil: 'networkidle' });
  await p.evaluate(() => document.fonts?.ready);
  await p.evaluate(x => window.__setT(x), PORTADA_T);
  await p.screenshot({ path: path.join(dir, 'portada.jpg'), type: 'jpeg', quality: 92 });
  await nav.close();
}

// ── Textos de publicación ───────────────────────────────────────────────────
const dondeLargo = IOS
  ? '📲 Ya disponible en Google Play y en App Store: actualiza la app.'
  : '📲 Ya disponible en Google Play. En iPhone, muy pronto: está en revisión de Apple.';
const caption = [
  'BluCop se ha renovado: tu sesión de hoy, como un juego 🔷',
  'Lo nuevo de la app para preparar Policía Nacional:',
  [
    '⚡ Sesión guiada del tema que te toca, con ejercicios distintos cada día: ráfaga de verdadero o falso, tres vidas, vuelta al rombo y duelo contra un rival de práctica.',
    '🎯 Caza la trampa, con preguntas reales de examen.',
    '💡 Si fallas, el porqué en un toque.',
    '🧠 Psicotécnicos renovados: números, letras, figuras y memoria.',
    '📈 Al acabar, tu nota frente al corte y tu racha.',
  ].join('\n'),
  dondeLargo,
  '💬 ¿Cuál es tu racha más larga estudiando? Cuéntalo en comentarios.',
  '📤 Mándaselo a quien prepara la oposición contigo.',
  '#policianacional #oposicionespolicianacional #escalabasica #opositores #oposiciones',
].join('\n\n');

const captionTiktok = [
  'BluCop se ha renovado: tu sesión de hoy, como un juego 🔷',
  'Ráfaga, tres vidas, duelo, preguntas reales de examen y psicotécnicos renovados. Y al acabar, tu nota frente al corte.',
  IOS ? '📲 Ya en Google Play y en App Store.' : '📲 Ya en Google Play. En iPhone, muy pronto.',
  '#policianacional #oposiciones #opositores #escalabasica',
].join('\n\n');

writeFileSync(path.join(dir, 'caption.txt'), caption + '\n');
writeFileSync(path.join(dir, 'caption-tiktok.txt'), captionTiktok + '\n');
const meta = {
  fecha: '2026-12-10', tipo: 'anuncio_app_nueva', formato: 'reel', video: 'reel.mp4', portada: 'portada.jpg',
  portada_ms: Math.round(PORTADA_T * 1000), con_voz: conVoz, locucion: conVoz ? FRASES : [],
  origen: 'generar-promo-app.mjs (capturas reales de la app 1.0.70)',
  caption, caption_tiktok: captionTiktok,
};
writeFileSync(path.join(dir, 'meta.json'), JSON.stringify(meta, null, 2));
// Carpeta gemela para TikTok: mismo vídeo y su propio texto (publicar-tiktok.mjs lee `caption`).
const dirTt = asegurarDir(dir + '-tiktok');
for (const f of ['reel.mp4', 'portada.jpg']) writeFileSync(path.join(dirTt, f), readFileSync(path.join(dir, f)));
writeFileSync(path.join(dirTt, 'meta.json'), JSON.stringify({ ...meta, caption: captionTiktok, caption_tiktok: undefined }, null, 2));
console.log(dir);
