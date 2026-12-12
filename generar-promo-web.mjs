// Especial (fuera del calendario): promoción de la WEB NUEVA de BluCop (rediseño de
// noviembre de 2026). Reel vertical 1080x1920 de unos 29 s con capturas REALES del
// rediseño dentro de un móvil o un portátil, rótulos cortos animados, pegatinas del rombo
// que entran con un rebote, música propia y la voz de marca (Sheila) SOLO en el gancho y
// en el cierre.
//
//   node generar-promo-web.mjs        → deja todo en cola/especial-web-nueva-2026-11-27/
//   node publicar.mjs cola/especial-web-nueva-2026-11-27
//   TIKTOK_FORZAR=1 node publicar-tiktok.mjs cola/especial-web-nueva-2026-11-27
//
// La carpeta NO empieza por la fecha a propósito: el candado de mediodía cuenta como «ya
// publicado hoy» todo lo que empiece por la fecha.
//
// Voz: el cupo de ElevenLabs estaba casi agotado (≈200 caracteres hasta el 15-dic), así que
// la locución se sintetiza UNA vez (las dos frases en una toma) y se guarda en
// `trabajo/`; las siguientes ejecuciones la reutilizan. Si ElevenLabs no puede, el reel sale
// SIN voz (nunca con edge-tts: al dueño no le gusta).
//
// Capturas: salen del repo de la web (`~/Projects/blucop/tasks/maquetas/…`) y las pegatinas
// del catálogo estático de pegatinas (el mismo SVG que pinta la web).
import { chromium } from 'playwright';
import { readFileSync, writeFileSync, existsSync, mkdirSync, rmSync } from 'node:fs';
import path from 'node:path';
import { RAIZ, asegurarDir } from './lib/util.mjs';
import { capturarFotogramas, montarReel, sintetizarSecuencia, duracionAudio, audio } from './lib/reel.mjs';

const WEB = process.env.BLUCOP_WEB ?? path.join(process.env.HOME, 'Projects', 'blucop');
const CAPT = path.join(WEB, 'tasks', 'maquetas', 'rediseno-2026-11', 'capturas');
const CATALOGO_PEGATINAS = path.join(WEB, 'tasks', 'maquetas', 'pegatinas', 'index.html');
const FUENTES = path.join(WEB, 'tools', 'temario-pdf', 'fonts');

const dir = asegurarDir(path.join(RAIZ, 'cola', 'especial-web-nueva-2026-11-27'));
const trabajo = asegurarDir(path.join(dir, 'trabajo'));
const FPS = 30;

const b64 = (f, tipo) => `data:${tipo};base64,${readFileSync(f).toString('base64')}`;
const img = f => b64(path.join(CAPT, f), f.endsWith('.png') ? 'image/png' : 'image/jpeg');
const LOGO = b64(path.join(RAIZ, 'marca', 'logo.png'), 'image/png');

// ── Voz (una sola toma, una sola vez) ────────────────────────────────────────
const FRASES = [
  'Así se prepara ahora la oposición a Policía Nacional.',
  'Entra en blucop punto es y haz tu diagnóstico gratis.',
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

// ── Pegatinas: del catálogo estático (mismo SVG que la web) a PNG transparente ──
const PEGATINAS = ['estudiar', 'plan', 'practicar', 'fallos', 'aprobado', 'descanso', 'juegos', 'audio', 'logro'];
async function prepararPegatinas(navegador) {
  const faltan = PEGATINAS.filter(n => !existsSync(path.join(trabajo, `pg-${n}.png`)));
  if (!faltan.length) return;
  const pag = await navegador.newPage({ viewport: { width: 1400, height: 1000 } });
  await pag.goto('file://' + CATALOGO_PEGATINAS, { waitUntil: 'load' });
  const css = await pag.evaluate(() => [...document.querySelectorAll('style')].map(s => s.textContent).join('\n'));
  const svgs = await pag.evaluate(nombres => {
    const out = {};
    const celdas = [...document.querySelectorAll('figure.celda')];   // la primera rejilla es la de fondo claro
    for (const n of nombres) {
      const c = celdas.find(x => x.querySelector('code')?.textContent === n);
      const s = c?.querySelectorAll('svg.pgt')[2];
      if (s) out[n] = s.outerHTML;
    }
    return out;
  }, faltan);
  for (const n of faltan) {
    if (!svgs[n]) throw new Error(`Pegatina «${n}» no encontrada en el catálogo`);
    const html = `<!doctype html><html><head><style>${css} html,body{margin:0;background:transparent}
      #w{display:inline-block;padding:40px} #w svg{width:340px;height:340px}</style></head><body><div id="w">${svgs[n]}</div></body></html>`;
    await pag.setContent(html, { waitUntil: 'load' });
    await (await pag.$('#w')).screenshot({ path: path.join(trabajo, `pg-${n}.png`), omitBackground: true });
  }
  await pag.close();
}

// ── Guion ────────────────────────────────────────────────────────────────────
// Cada plano: rótulo (líneas; *texto* = azul de marca), dispositivo, captura y una vista
// inicial y final dentro de la captura (x, y = esquina superior izquierda en píxeles de la
// captura; w = ancho visible). La vista se interpola con un zoom/desplazamiento suave.
const PLANOS = [
  {
    id: 'gancho', t0: 0, t1: 3.0, tema: 'claro', kicker: 'La nueva blucop.es',
    rotulo: ['Así estudias ahora', 'para *Policía Nacional*'], tam: 82,
    disp: 'movil', img: 'inicio-real-movil.jpg', iw: 468, ih: 2040,
    v0: { x: 0, y: 126, w: 468 }, v1: { x: 0, y: 126, w: 468 }, entrada: 'sube',
    pegatina: { n: 'estudiar', x: 770, y: 760, s: 230, t: 1.0, rot: 8 },
  },
  {
    id: 'hoy', t0: 3.0, t1: 6.3, tema: 'claro',
    rotulo: ['Cada mañana,', '*qué estudiar hoy*'],
    disp: 'movil', img: 'inicio-real-movil.jpg', iw: 468, ih: 2040,
    v0: { x: 0, y: 126, w: 468 }, v1: { x: 0, y: 690, w: 468 },
    foco: { x: 46, y: 1448, w: 376, h: 72, r: 18, t: 5.15 },
    pegatina: { n: 'plan', x: 790, y: 640, s: 220, t: 3.7, rot: 8 },
  },
  {
    id: 'nota', t0: 6.3, t1: 9.6, tema: 'claro',
    rotulo: ['Tu nota si el examen', '*fuera hoy*'],
    disp: 'portatil', img: 'inicio-real-claro.jpg', iw: 800, ih: 1055, parches: 'inicio',
    v0: { x: 0, y: 520, w: 800 }, v1: { x: 70, y: 545, w: 420 },
    pegatina: { n: 'practicar', x: 800, y: 1320, s: 220, t: 7.0, rot: 8 },
  },
  {
    id: 'porque', t0: 9.6, t1: 12.8, tema: 'claro',
    rotulo: ['La explicación,', '*al lado*'],
    disp: 'portatil', img: 'test-real-claro.jpg', iw: 800, ih: 500,
    v0: { x: 0, y: 0, w: 800 }, v1: { x: 62, y: 86, w: 672 },
    pegatina: { n: 'fallos', x: 60, y: 1320, s: 220, t: 10.3, rot: -8 },
  },
  {
    id: 'medallon', t0: 12.8, t1: 15.9, tema: 'claro',
    rotulo: ['Y tu nota,', '*en medallón*'],
    disp: 'portatil', img: 'resultado-medallon.jpg', iw: 800, ih: 500,
    v0: { x: 80, y: 18, w: 640 }, v1: { x: 96, y: 40, w: 420 },
    pegatina: { n: 'aprobado', x: 800, y: 1320, s: 220, t: 13.5, rot: 8 },
  },
  {
    id: 'noche', t0: 15.9, t1: 19.1, tema: 'oscuro',
    rotulo: ['De noche,', '*en modo oscuro*'],
    disp: 'movil', img: 'inicio-real-movil-oscuro.jpg', iw: 468, ih: 2040,
    v0: { x: 0, y: 126, w: 468 }, v1: { x: 0, y: 560, w: 468 },
    pegatina: { n: 'descanso', x: 790, y: 640, s: 220, t: 16.6, rot: 8 },
  },
  {
    id: 'juegos', t0: 19.1, t1: 22.2, tema: 'oscuro',
    rotulo: ['Juegos y', '*reto del día*'],
    disp: 'portatil', img: 'juegos-real.jpg', iw: 1440, ih: 1916, fondo: '#080d1d',
    v0: { x: 100, y: -75, w: 1240 }, v1: { x: 120, y: 225, w: 760 },
    pegatina: { n: 'juegos', x: 800, y: 1320, s: 220, t: 19.8, rot: 8 },
  },
  {
    id: 'tema', t0: 22.2, t1: 25.2, tema: 'claro',
    rotulo: ['Lo que más cae,', '*tema a tema*'],
    disp: 'portatil', img: 'tema-real-claro.jpg', iw: 800, ih: 500, parches: 'tema',
    v0: { x: 0, y: 0, w: 800 }, v1: { x: 418, y: 38, w: 344 },
    pegatina: { n: 'audio', x: 60, y: 1320, s: 220, t: 22.9, rot: -8 },
  },
];
const T_CIERRE = 25.2;
const DURACION = 29.6;

// ── Geometría de los dispositivos (píxeles del lienzo) ───────────────────────
const MOVIL = { w: 560, h: 1150, borde: 14, top: 500 };          // pantalla 532x1122
const PORTATIL = { w: 1000, borde: 16, top: 690 };               // pantalla 968x605 (16:10)
MOVIL.sw = MOVIL.w - 2 * MOVIL.borde; MOVIL.sh = MOVIL.h - 2 * MOVIL.borde;
PORTATIL.sw = PORTATIL.w - 2 * PORTATIL.borde; PORTATIL.sh = Math.round(PORTATIL.sw / 1.6);

// Parches. Captura del tema: el botón y una línea del recuadro llevan «arts»
// abreviado; se tapan con el mismo texto sin la abreviatura (regla de marca: nada abreviado).
const PARCHES = {
  // Debajo de la tarjeta de la nota asoma la pregunta del día, con una sigla en el enunciado:
  // se corta ahí la captura (fondo de la página).
  inicio: `<div style="position:absolute;left:0;top:757px;width:800px;height:300px;background:#f4f5f8"></div>`,
  tema: `<div style="position:absolute;left:76px;top:206px;width:213px;height:31px;border-radius:7px;background:#2f5df0;
      display:flex;align-items:center;justify-content:space-between;padding:0 6px 0 12px;color:#fff;font:700 9.6px Inter;filter:blur(.2px)">
      <span>Empezar a leer: La Corona</span><span style="width:19px;height:19px;border-radius:5px;background:rgba(255,255,255,.22);display:flex;align-items:center;justify-content:center;font-size:10px">→</span></div>
    <div style="position:absolute;left:553px;top:142px;width:112px;height:28px;background:#fff;color:#1d2433;font:600 9.4px/1.35 Inter;padding-top:3px;filter:blur(.25px)">Las Cortes Generales</div>`,
};

function rotuloHtml(lineas) {
  return lineas.map(l => `<div class="linea">${l.split(/(\*[^*]+\*)/).filter(Boolean).map(seg => {
    const azul = seg.startsWith('*');
    const txt = azul ? seg.slice(1, -1) : seg;
    return txt.split(' ').filter(Boolean).map(p => `<span class="pal${azul ? ' azul' : ''}">${p}</span>`).join(' ');
  }).join(' ')}</div>`).join('');
}

function dispositivoHtml(p, i) {
  const capa = `<div class="cont" id="cont${i}" style="width:${p.iw}px;height:${p.ih}px">
      <img src="${img(p.img)}" style="width:${p.iw}px;height:${p.ih}px">
      ${p.parches ? PARCHES[p.parches] : ''}
      ${p.foco ? `<div class="foco" id="foco${i}" style="left:${p.foco.x}px;top:${p.foco.y}px;width:${p.foco.w}px;height:${p.foco.h}px;border-radius:${p.foco.r}px"></div>` : ''}
    </div>`;
  if (p.disp === 'movil') {
    return `<div class="movil ${p.tema}" id="disp${i}" style="left:${(1080 - MOVIL.w) / 2}px;top:${MOVIL.top}px;width:${MOVIL.w}px;height:${MOVIL.h}px">
      <div class="pantalla" style="left:${MOVIL.borde}px;top:${MOVIL.borde}px;width:${MOVIL.sw}px;height:${MOVIL.sh}px;background:${p.tema === 'oscuro' ? '#0b0f1a' : '#f4f5f8'}">${capa}</div>
      <div class="estado ${p.tema}" style="left:${MOVIL.borde}px;top:${MOVIL.borde}px;width:${MOVIL.sw}px"><span>9:41</span><span class="iconos"><i></i><i></i><b></b></span></div>
      <div class="isla"></div></div>`;
  }
  return `<div class="portatil ${p.tema}" id="disp${i}" style="left:${(1080 - PORTATIL.w) / 2}px;top:${PORTATIL.top}px;width:${PORTATIL.w}px">
      <div class="tapa" style="height:${PORTATIL.sh + 2 * PORTATIL.borde + 10}px">
        <div class="camara"></div>
        <div class="pantalla" style="left:${PORTATIL.borde}px;top:${PORTATIL.borde + 10}px;width:${PORTATIL.sw}px;height:${PORTATIL.sh}px;background:${p.fondo ?? (p.tema === 'oscuro' ? '#0b0f1a' : '#f4f5f8')}">${capa}</div>
      </div>
      <div class="base"></div></div>`;
}

function html({ fijo = null } = {}) {
  const fuente = w => `@font-face{font-family:Inter;font-weight:${w};src:url(${b64(path.join(FUENTES, `Inter-${w}.ttf`), 'font/ttf')}) format('truetype')}`;
  const pg = n => b64(path.join(trabajo, `pg-${n}.png`), 'image/png');
  const planos = PLANOS.map((p, i) => `<section class="plano" id="pl${i}">
      ${p.kicker ? `<div class="kicker anim" id="kick${i}"><img src="${LOGO}">${p.kicker}</div>` : ''}
      <div class="rotulo ${p.tema}" id="rot${i}" style="font-size:${p.tam ?? 78}px;top:${p.kicker ? 330 : 260}px">${rotuloHtml(p.rotulo)}</div>
      ${dispositivoHtml(p, i)}
      ${p.pegatina ? `<img class="pegatina" id="pg${i}" src="${pg(p.pegatina.n)}" style="left:${p.pegatina.x}px;top:${p.pegatina.y}px;width:${p.pegatina.s}px">` : ''}
    </section>`).join('');

  return `<!doctype html><html><head><meta charset="utf-8"><style>
  ${[500, 600, 700, 800].map(fuente).join('\n')}
  * { margin:0; padding:0; box-sizing:border-box; }
  html,body { width:1080px; height:1920px; overflow:hidden; }
  body { font-family: Inter, sans-serif; position:relative; background:#f4f5f8; }
  .fondo { position:absolute; inset:0; }
  #claro { background: radial-gradient(900px 700px at 85% 8%, rgba(26,86,240,.16), transparent 60%),
      radial-gradient(800px 700px at 0% 95%, rgba(26,86,240,.10), transparent 60%), linear-gradient(180deg,#f7f8fc,#eef1f8); }
  #oscuro { background: radial-gradient(900px 700px at 85% 8%, rgba(59,111,255,.28), transparent 60%),
      radial-gradient(800px 700px at 0% 95%, rgba(59,111,255,.16), transparent 60%), linear-gradient(180deg,#0b1122,#070b16); opacity:0; }
  .puntos { position:absolute; inset:0; background-image: radial-gradient(rgba(26,86,240,.10) 1.6px, transparent 1.6px); background-size:46px 46px; }
  .plano { position:absolute; inset:0; will-change:transform,opacity; }
  .kicker { position:absolute; left:0; right:0; top:236px; margin:0 auto; width:max-content; display:flex; align-items:center; gap:14px;
    padding:12px 26px 12px 16px; border-radius:999px; background:#fff; color:#1a56f0; font-size:32px; font-weight:800; letter-spacing:-.3px;
    box-shadow:0 10px 30px rgba(26,86,240,.18); border:2px solid #dfe6fb; }
  .kicker img { width:44px; height:44px; }
  .rotulo { position:absolute; left:60px; right:60px; text-align:center; font-weight:800; letter-spacing:-2.6px; line-height:1.04; color:#0c1322; }
  .rotulo.oscuro { color:#fff; }
  .rotulo .linea { white-space:nowrap; }
  .pal { display:inline-block; will-change:transform,opacity; }
  .azul { color:#1a56f0; }
  .rotulo.oscuro .azul { color:#6f9bff; }
  .movil { position:absolute; border-radius:78px; background:#0c1322; will-change:transform;
    box-shadow: 0 0 0 3px #2a3245 inset, 0 50px 110px rgba(12,19,34,.32), 0 12px 30px rgba(12,19,34,.18); }
  .movil.oscuro { background:#020409; box-shadow:0 0 0 3px #3a4660 inset, 0 0 0 2px rgba(111,155,255,.35), 0 50px 120px rgba(0,0,0,.7), 0 0 90px rgba(59,111,255,.25); }
  .movil .isla { position:absolute; left:50%; top:30px; width:150px; height:40px; margin-left:-75px; border-radius:30px; background:#000; }
  .pantalla { position:absolute; overflow:hidden; }
  .estado { position:absolute; height:64px; border-radius:64px 64px 0 0; display:flex; align-items:center; justify-content:space-between; padding:6px 52px 0 62px;
    font-size:24px; font-weight:700; color:#0c1322; background:#f4f5f8; }
  .estado.oscuro { color:#fff; background:#0b0f1a; }
  .estado .iconos { display:flex; gap:8px; align-items:center; }
  .estado .iconos i { width:22px; height:14px; border-radius:3px; background:currentColor; opacity:.85; }
  .estado .iconos b { width:36px; height:18px; border-radius:5px; border:2.5px solid currentColor; opacity:.85; }
  .movil .pantalla { border-radius:64px; }
  .cont { position:absolute; left:0; top:0; transform-origin:0 0; will-change:transform; }
  .cont img { display:block; }
  .portatil { position:absolute; will-change:transform; }
  .portatil .tapa { position:relative; border-radius:30px 30px 8px 8px; background:#0c1322;
    box-shadow: 0 0 0 3px #2a3245 inset, 0 40px 90px rgba(12,19,34,.30); }
  .portatil.oscuro .tapa { background:#020409; box-shadow:0 0 0 3px #3a4660 inset, 0 0 0 2px rgba(111,155,255,.35), 0 40px 100px rgba(0,0,0,.7), 0 0 90px rgba(59,111,255,.25); }
  .portatil .pantalla { border-radius:6px; }
  .portatil .camara { position:absolute; left:50%; top:9px; width:8px; height:8px; margin-left:-4px; border-radius:50%; background:#2b3550; }
  .portatil .base { margin:0 -46px; height:30px; border-radius:0 0 28px 28px; background:linear-gradient(180deg,#d9dde7,#aab1c2);
    box-shadow:0 26px 50px rgba(12,19,34,.25); position:relative; }
  .portatil .base::before { content:""; position:absolute; left:50%; top:0; width:160px; height:10px; margin-left:-80px; border-radius:0 0 12px 12px; background:#9aa2b4; }
  .portatil.oscuro .base { background:linear-gradient(180deg,#3a4357,#1d2333); }
  .portatil.oscuro .base::before { background:#151a27; }
  .foco { position:absolute; border:4px solid #1a56f0; box-shadow:0 0 0 0 rgba(26,86,240,.35); opacity:0; }
  .pegatina { position:absolute; opacity:0; will-change:transform,opacity; filter:drop-shadow(0 18px 26px rgba(12,19,34,.18)); }
  .anim { opacity:0; }
  /* Cierre */
  #cierre { position:absolute; inset:0; display:flex; flex-direction:column; align-items:center; justify-content:center; text-align:center; padding:0 70px 120px; opacity:0; }
  #cierre .logo { width:260px; height:260px; margin-bottom:6px; }
  #cierre .marca { font-size:72px; font-weight:800; letter-spacing:-2px; color:#0c1322; }
  #cierre .marca span { color:#1a56f0; }
  #cierre .web { margin-top:22px; font-size:148px; font-weight:800; letter-spacing:-5px; color:#0c1322; line-height:1; }
  #cierre .web span { color:#1a56f0; }
  #cierre .boton { margin-top:56px; display:flex; align-items:center; gap:22px; padding:34px 48px; border-radius:30px; background:#1a56f0; color:#fff;
    font-size:46px; font-weight:800; letter-spacing:-1px; box-shadow:0 24px 60px rgba(26,86,240,.40); }
  #cierre .boton i { font-style:normal; display:flex; align-items:center; justify-content:center; width:62px; height:62px; border-radius:18px; background:rgba(255,255,255,.2); font-size:36px; }
  #cierre .dato { margin-top:44px; font-size:34px; font-weight:700; color:#475569; }
  #cierre .tiendas { margin-top:26px; display:flex; gap:18px; }
  #cierre .tienda { padding:18px 30px; border-radius:18px; background:#0c1322; color:#fff; font-size:30px; font-weight:700; line-height:1.15; text-align:left; }
  #cierre .tienda small { display:block; font-size:19px; font-weight:600; color:#aab4c8; }
  #cierre .c { opacity:0; will-change:transform,opacity; }
  </style></head><body>
  <div class="fondo" id="claro"><div class="puntos"></div></div>
  <div class="fondo" id="oscuro"></div>
  ${planos}
  <div id="cierre">
    <img class="logo c" id="c0" src="${LOGO}">
    <div class="marca c" id="c1">Blu<span>Cop</span></div>
    <div class="web c" id="c2">blucop<span>.es</span></div>
    <div class="boton c" id="c3">Haz tu diagnóstico gratis <i>→</i></div>
    <div class="dato c" id="c4">Más de 55.000 preguntas. También en la app.</div>
    <div class="tiendas c" id="c5"><div class="tienda"><small>Descárgala en</small>App Store</div><div class="tienda"><small>Disponible en</small>Google Play</div></div>
  </div>
  <script>
  const P = ${JSON.stringify(PLANOS.map(p => ({ t0: p.t0, t1: p.t1, tema: p.tema, disp: p.disp, v0: p.v0, v1: p.v1, foco: p.foco ?? null, pegatina: p.pegatina ?? null, entrada: p.entrada ?? null, kicker: !!p.kicker })))};
  const GEO = ${JSON.stringify({ movil: { sw: MOVIL.sw }, portatil: { sw: PORTATIL.sw } })};
  const T_CIERRE = ${T_CIERRE};
  const TR = 0.42;   // duración del barrido entre planos
  const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const eOut = x => 1 - Math.pow(1 - cl(x), 3);
  const eInOut = x => { x = cl(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
  // Rebote (pegatinas): sube de 0 a 1 con un pequeño exceso y se asienta.
  const eBack = x => { x = cl(x); const c1 = 1.9, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
  const $ = id => document.getElementById(id);
  const pals = P.map((_, i) => [...document.querySelectorAll('#rot' + i + ' .pal')]);

  window.__setT = function (t) {
    // Fondo claro / oscuro (fundido durante el barrido de entrada del plano oscuro y de salida)
    let osc = 0;
    P.forEach(p => { if (p.tema === 'oscuro') osc = Math.max(osc, cl((t - p.t0) / TR) * (1 - cl((t - p.t1) / TR))); });
    $('oscuro').style.opacity = osc;

    P.forEach((p, i) => {
      const el = $('pl' + i);
      const fin = i === P.length - 1 ? T_CIERRE : p.t1;
      if (t < p.t0 - 0.01 || t > fin + TR) { el.style.opacity = 0; el.style.display = 'none'; return; }
      el.style.display = 'block';
      // Entrada: barrido desde la derecha (el primero sube); salida: hacia la izquierda.
      const ent = i === 0 ? 1 : eOut((t - p.t0) / TR);
      const sal = eInOut((t - fin) / TR);
      const x = (1 - ent) * 1080 - sal * 520;
      el.style.transform = 'translateX(' + x.toFixed(1) + 'px)';
      el.style.opacity = (i === 0 ? 1 : cl(ent * 1.6)) * (1 - sal);
      // Rótulo: palabra a palabra, sube y se queda quieto.
      pals[i].forEach((w, k) => {
        const a = eOut((t - p.t0 - 0.12 - k * 0.07) / 0.38);
        w.style.opacity = a; w.style.transform = 'translateY(' + ((1 - a) * 46).toFixed(1) + 'px)';
      });
      if (p.kicker) { const a = eOut((t - 0.05) / 0.4); const k = $('kick' + i); k.style.opacity = a; k.style.transform = 'translateY(' + ((1 - a) * -30) + 'px)'; }
      // Dispositivo: el primero entra subiendo; zoom/desplazamiento suave dentro de la captura.
      const d = $('disp' + i);
      if (p.entrada === 'sube') { const a = eOut((t - 0.25) / 0.9); d.style.transform = 'translateY(' + ((1 - a) * 900).toFixed(1) + 'px)'; }
      else { const a = eOut((t - p.t0) / 0.7); d.style.transform = 'translateY(' + ((1 - a) * 60).toFixed(1) + 'px)'; }
      const sw = GEO[p.disp].sw;
      const k = eInOut((t - p.t0 - 0.55) / Math.max(0.5, (fin - p.t0) - 0.9));
      const vx = p.v0.x + (p.v1.x - p.v0.x) * k, vy = p.v0.y + (p.v1.y - p.v0.y) * k, vw = p.v0.w + (p.v1.w - p.v0.w) * k;
      const s = sw / vw;
      $('cont' + i).style.transform = 'translate(' + (-vx * s).toFixed(2) + 'px,' + (-vy * s).toFixed(2) + 'px) scale(' + s.toFixed(4) + ')';
      if (p.foco) {
        const f = $('foco' + i); const a = cl((t - p.foco.t) / 0.25); const r = cl((t - p.foco.t) / 0.9);
        f.style.opacity = a;
        f.style.boxShadow = '0 0 0 ' + (r * 22).toFixed(1) + 'px rgba(26,86,240,' + (0.35 * (1 - r)).toFixed(3) + ')';
      }
      if (p.pegatina) {
        const g = $('pg' + i); const a = eBack((t - p.pegatina.t) / 0.55);
        g.style.opacity = cl((t - p.pegatina.t) / 0.12);
        g.style.transform = 'scale(' + Math.max(0, a).toFixed(3) + ') rotate(' + (p.pegatina.rot * (2 - a)).toFixed(1) + 'deg)';
        g.style.transformOrigin = '50% 90%';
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
      const a = eOut((t - T_CIERRE - 0.3 - j * 0.16) / 0.45);
      el.style.opacity = a; el.style.transform = 'translateY(' + ((1 - a) * 50).toFixed(1) + 'px)';
    }
  };
  window.__setT(${fijo ?? 0});
  </script></body></html>`;
}

// ── Render ──────────────────────────────────────────────────────────────────
const navegador = await chromium.launch();
await prepararPegatinas(navegador);
await navegador.close();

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
    await p.screenshot({ path: path.join(trabajo, `rev-${t.toFixed(2)}.jpg`), type: 'jpeg', quality: 88 });
  }
  await nav.close();
  console.log('revisión en', trabajo);
  process.exit(0);
}

const dirFrames = await capturarFotogramas(pagina, { duracion: DURACION, fps: FPS, dir: trabajo });

// Audio: música propia, barrido en cada cambio de plano, «pop» con cada pegatina y la voz.
const tVoz = [0.2, T_CIERRE + 0.55];
const pistas = [];
PLANOS.slice(1).forEach(p => pistas.push({ fichero: audio('whoosh.mp3'), t: p.t0 - 0.08, volumen: 0.32 }));
pistas.push({ fichero: audio('whoosh.mp3'), t: T_CIERRE - 0.08, volumen: 0.32 });
PLANOS.forEach(p => p.pegatina && pistas.push({ fichero: audio('pop.mp3'), t: p.pegatina.t + 0.05, volumen: 0.55 }));
pistas.push({ fichero: audio('riser.mp3'), t: T_CIERRE - 1.9, volumen: 0.22 });
pistas.push({ fichero: audio('boom.mp3'), t: T_CIERRE + 0.1, volumen: 0.4 });
if (conVoz) voces.forEach((v, i) => pistas.push({ fichero: v, t: tVoz[i], volumen: 1.25 }));
const vozRango = conVoz ? [tVoz[0], T_CIERRE + 0.55 + durVoz[1]] : null;

const salida = path.join(dir, 'reel.mp4');
// Ducking solo mientras habla la locutora: el tramo central (sin voz) va con la música alta.
montarReel({ dirFrames, fps: FPS, duracion: DURACION, salida,
  musica: { fichero: audio('musica-launch.mp3'), volumen: 0.30 }, pistas, vozRango: null });
if (conVoz) {
  // montarReel solo sabe bajar la música en un tramo; aquí hay dos (gancho y cierre), así que
  // se vuelve a mezclar el audio con la música bajada en ambos tramos.
  const { execSync } = await import('node:child_process');
  const tmp = path.join(trabajo, 'mezcla.mp4');
  const r1 = [tVoz[0], tVoz[0] + durVoz[0] + 0.2], r2 = [tVoz[1], tVoz[1] + durVoz[1] + 0.3];
  const duck = `volume='if(between(t,${r1[0]},${r1[1].toFixed(2)})+between(t,${r2[0]},${r2[1].toFixed(2)}),0.13,0.30)':eval=frame`;
  const fmt = 'aformat=sample_rates=48000:channel_layouts=stereo';
  const entradas = [`-i "${salida}"`, `-i "${audio('musica-launch.mp3')}"`, ...pistas.map(p => `-i "${p.fichero}"`)];
  const filtros = [`[1:a]${fmt},${duck},afade=t=in:st=0:d=0.6,afade=t=out:st=${(DURACION - 2).toFixed(2)}:d=2[m]`];
  pistas.forEach((p, i) => { const ms = Math.round(p.t * 1000); filtros.push(`[${i + 2}:a]${fmt},volume=${p.volumen},adelay=${ms}|${ms}[a${i}]`); });
  filtros.push(`[m]${pistas.map((_, i) => `[a${i}]`).join('')}amix=inputs=${pistas.length + 1}:duration=first:normalize=0,alimiter=limit=0.89[aout]`);
  execSync(`ffmpeg -hide_banner -loglevel error -y ${entradas.join(' ')} -filter_complex "${filtros.join(';')}" -map 0:v -map "[aout]" -c:v copy -c:a aac -b:a 160k -t ${DURACION} -movflags +faststart "${tmp}"`, { stdio: 'inherit' });
  rmSync(salida); writeFileSync(salida, readFileSync(tmp)); rmSync(tmp);
}
void vozRango;

// Portada: el gancho ya completo (titular + móvil con «Hoy toca…»).
const PORTADA_T = 2.7;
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
const caption = [
  'Así estudias ahora para Policía Nacional 🚔',
  'La web nueva de BluCop, clara y con modo oscuro:',
  [
    '🧭 Cada mañana te dice qué estudiar hoy y cuánto te acerca al corte.',
    '📈 Tu nota «si el examen fuera hoy», frente al corte.',
    '💡 Tests con la explicación al lado y tu nota en un medallón.',
    '🎮 Clases animadas de los temas que más caen, el plan de tu semana, juegos y reto del día.',
  ].join('\n'),
  '📲 Todo también en la app.',
  '👉 Entra en blucop.es y haz tu diagnóstico gratis (link en la bio).',
  '📤 Mándaselo a quien prepara la oposición contigo.',
  '#policianacional #oposicionespolicianacional #escalabasica #opositores #oposiciones',
].join('\n\n');

const captionTiktok = [
  'Así estudias ahora para Policía Nacional 🚔',
  'Qué estudiar hoy, tu nota frente al corte y el test con la explicación al lado. En la web nueva y en la app.',
  '👉 Haz tu diagnóstico gratis en blucop.es',
  '#policianacional #oposiciones #opositores #escalabasica',
].join('\n\n');

writeFileSync(path.join(dir, 'caption.txt'), caption + '\n');
writeFileSync(path.join(dir, 'caption-tiktok.txt'), captionTiktok + '\n');
writeFileSync(path.join(dir, 'meta.json'), JSON.stringify({
  fecha: '2026-11-27', tipo: 'anuncio_web_nueva', formato: 'reel', video: 'reel.mp4', portada: 'portada.jpg',
  portada_ms: Math.round(PORTADA_T * 1000), con_voz: conVoz, locucion: conVoz ? FRASES : [],
  origen: 'generar-promo-web.mjs (capturas reales del rediseño de noviembre de 2026)',
  caption, caption_tiktok: captionTiktok,
}, null, 2));
console.log(dir);
