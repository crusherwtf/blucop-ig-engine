// Plantillas de los reels ANIMADOS (1080x1920). Cada una devuelve el HTML completo y la
// línea de tiempo; `lib/reel.mjs` captura un fotograma por instante llamando a
// `window.__setT(t)`, que pinta el estado exacto de ese segundo.
//
// Reglas de diseño (decisiones del usuario en los reels de septiembre): el texto entra UNA
// vez con un barrido suave y se queda quieto — nunca late ni rebota con la música. El
// ritmo lo ponen las entradas escalonadas, el cronómetro y los sonidos. Zona segura de
// Reels: todo el contenido vive entre y=210 y y=1580 (la interfaz tapa arriba y abajo).
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { RAIZ, escaparHtml } from './lib/util.mjs';
import { recortar, recortarFrase } from './plantillas.mjs';
import { ofertaActual } from './copys.mjs';

const LOGO = 'data:image/png;base64,' + readFileSync(path.join(RAIZ, 'marca', 'logo.png')).toString('base64');
const LETRAS = ['A', 'B', 'C', 'D'];

// Palabras que hacen fallar una pregunta fácil: se marcan en ámbar en el reel "trampa".
export const RE_TRAMPA = /(\bNO\b|\bEXCEPTO\b|\bexcepto\b|\bsalvo\b|\bincorrecta\b|\bfalsa\b|\bNUNCA\b|\bnunca\b|\bSIEMPRE\b|\bsiempre\b|\bno es\b|\bNO es\b)/;

function marcarTrampa(enunciado) {
  const m = enunciado.match(RE_TRAMPA);
  if (!m) return escaparHtml(enunciado);
  const i = m.index;
  return escaparHtml(enunciado.slice(0, i))
    + `<span class="trampa">${escaparHtml(m[0])}</span>`
    + escaparHtml(enunciado.slice(i + m[0].length));
}

// ── Piezas COMPARTIDAS por los reels animados (pregunta, duelo y dato) ─────
// El fondo, el chip, la marca y la PANTALLA FINAL son los mismos en todos: así el cierre
// (logo, titular, CTA, dato y oferta) es idéntico y un cambio de oferta se hace en un sitio.
export const CSS_BASE = `  * { margin:0; padding:0; box-sizing:border-box; }
  html,body { width:1080px; height:1920px; overflow:hidden; }
  body { font-family: -apple-system, "SF Pro Display", "Helvetica Neue", "Inter", "Noto Sans", sans-serif; color:#F2F6FF;
    background: linear-gradient(165deg, #060B1C 0%, #0A1430 52%, #070E24 100%); position:relative; }
  .orb { position:absolute; border-radius:50%; filter:blur(70px); will-change:transform; }
  #orb1 { width:760px; height:760px; left:520px; top:-260px; background:radial-gradient(circle, rgba(59,130,246,.40), transparent 65%); }
  #orb2 { width:680px; height:680px; left:-300px; top:1240px; background:radial-gradient(circle, rgba(37,99,235,.32), transparent 65%); }
  .rejilla { position:absolute; inset:0; opacity:.30; background-image: radial-gradient(rgba(148,180,255,.14) 1.4px, transparent 1.4px); background-size: 44px 44px; }
`;
export const CSS_CHIP = `  .anim { opacity:0; will-change:transform, opacity; }
  .chip { display:inline-block; padding:14px 28px; border-radius:999px; font-size:26px; font-weight:800; letter-spacing:2px; white-space:nowrap;
    background:linear-gradient(90deg,#1D4ED8,#3B82F6); box-shadow:0 8px 32px rgba(59,130,246,.45); }
  .chip.ambar { background:linear-gradient(90deg,#B45309,#F59E0B); box-shadow:0 8px 32px rgba(245,158,11,.4); }
  .chip.verde { background:linear-gradient(90deg,#047857,#10B981); box-shadow:0 8px 32px rgba(16,185,129,.4); }
  .sub { font-size:28px; font-weight:700; color:#8FAEE8; }
`;
export const CSS_MARCA_FINAL = `  .marca { position:absolute; right:72px; top:150px; display:flex; align-items:center; gap:12px; font-size:25px; font-weight:800; color:#AFC6F5; }
  .marca img { width:44px; height:44px; object-fit:contain; filter:drop-shadow(0 4px 16px rgba(59,130,246,.6)); }
  .final { position:absolute; inset:0; display:flex; flex-direction:column; align-items:center; justify-content:center; text-align:center; gap:34px; padding:0 80px; }
  .final h1 { font-size:108px; font-weight:800; letter-spacing:-3px; line-height:1; }
  .final h1 span { color:#60A5FA; }
  .final .cta { font-size:42px; font-weight:800; line-height:1.3; }
  .final .dato { font-size:32px; font-weight:700; color:#AFC6F5; line-height:1.4; }
  .final .prueba { margin-top:14px; display:flex; align-items:center; gap:22px; padding:24px 36px; border-radius:24px;
    background:linear-gradient(90deg,rgba(180,83,9,.32),rgba(245,158,11,.16)); border:2px solid rgba(245,158,11,.45); font-size:31px; font-weight:700; }
  .final .prueba strong { color:#FBBF24; font-weight:800; }
  .final img { width:96px; height:96px; object-fit:contain; filter:drop-shadow(0 6px 24px rgba(59,130,246,.5)); }
`;
export const htmlMarca = () => `<div class="marca anim" id="marca"><img src="${LOGO}"><span>@blucop_app · blucop.es</span></div>`;
// titular y cta llevan HTML ya escapado/compuesto por quien llama (son textos fijos del código).
export const htmlFinal = ({ titular, cta }) => `<div class="final anim" id="final">
    <img src="${LOGO}">
    <h1>${titular}</h1>
    <div class="cta">${cta}</div>
    <div class="dato">+45.000 preguntas reales, temario y psicos<br>en <strong style="color:#7CB1FF">blucop.es</strong> · link en la bio</div>
    <div class="prueba"><span>🎁</span><span>${ofertaActual().reel}</span></div>
  </div>`;

// ── Línea de tiempo ────────────────────────────────────────────────────────
// vozDur: duración de la locución de la pregunta (0 si no hay voz); explDur: la de la
// explicación. El cronómetro arranca cuando la voz termina de leer las opciones.
export function lineaDeTiempo({ vozDur = 0, explDur = 0, cronometro = 6, nOpciones = 3 }) {
  const tOpciones = [1.0, 1.3, 1.6, 1.9].slice(0, nOpciones);
  const tVoz = 0.6;
  const tCrono = Math.max(tVoz + vozDur + 0.3, tOpciones.at(-1) + 1.2);
  const tRespuesta = tCrono + cronometro;
  const tExplicacion = tRespuesta + 0.5;
  const tVozExpl = tRespuesta + 0.9;
  const tFin = Math.max(tRespuesta + 4.6, tVozExpl + explDur + 0.9);
  const duracion = tFin + 3.6;
  return { tChip: 0.15, tPregunta: 0.35, tOpciones, tVoz, tCrono, cronometro, tRespuesta, tExplicacion, tVozExpl, tFin, duracion };
}

// ── Reel de pregunta (oficial, trampa o psico) ─────────────────────────────
// p: { enunciado, opciones:[{texto, correcta}], explicacion, anio_examen }
// modo: 'oficial' | 'trampa' | 'psico' | 'numero'   (numero: { heroe, esVerdadero, correctaTxt } = «¿Verdadero o falso?»: apertura con la cifra + V/F en vez de opciones)
export function reelPregunta(p, tl, { modo = 'oficial', chip = null, serie = null, tema = null, numero = null } = {}) {
  const correcta = p.opciones.findIndex(o => o.correcta);
  const nOp = p.opciones.length;
  const cortas = p.opciones.every(o => o.texto.length <= 22);
  const enunciadoHtml = modo === 'trampa' ? marcarTrampa(p.enunciado) : escaparHtml(p.enunciado);
  const tamPregunta = p.enunciado.length > 170 ? 46 : (p.enunciado.length > 110 ? 52 : 58);
  const textoChip = chip ?? (modo === 'numero' ? 'EL NÚMERO' : modo === 'psico' ? 'PSICOTÉCNICO · CONTRARRELOJ'
    : modo === 'trampa' ? `PREGUNTA TRAMPA · EXAMEN ${p.anio_examen ?? 'OFICIAL'}`
    : `PREGUNTA REAL · EXAMEN ${p.anio_examen ?? 'OFICIAL'}`);
  const subChip = modo === 'trampa' ? 'Fíjate en la palabra marcada' : (modo === 'psico' ? `${tl.cronometro} segundos. Como en el examen.` : (tema ? `Tema ${tema}` : ''));

  const serieHtml = serie ? `<div class="serie">${serie.map(s => `<div class="caja">${escaparHtml(s)}</div>`).join('')}</div>` : '';

  const opciones = p.opciones.map((o, i) => `
    <div class="op" id="op${i}" data-ok="${o.correcta ? 1 : 0}">
      <span class="letra" id="letra${i}">${LETRAS[i]}</span><span class="txt">${escaparHtml(o.texto)}</span></div>`).join('');

  const explicacion = recortarFrase((p.explicacion ?? '').replace(/\*\*/g, ''), 170);
  const C = 2 * Math.PI * 62;

  const html = `<!doctype html><html><head><meta charset="utf-8"><style>
${CSS_BASE}
  .col { position:absolute; left:72px; right:72px; top:215px; bottom:330px; display:flex; flex-direction:column; justify-content:center; gap:26px; }
${CSS_CHIP}  .chipfila { display:flex; align-items:center; gap:22px; flex-wrap:wrap; }
  .pregunta { font-size:${tamPregunta}px; font-weight:800; line-height:1.2; letter-spacing:-.8px; padding:32px 38px; border-radius:28px;
    background:rgba(12,22,48,.78); border:2px solid rgba(96,165,250,.28); box-shadow:0 20px 60px rgba(0,0,0,.35); }
  .trampa { background:linear-gradient(180deg,#F59E0B,#D97706); color:#1a1200; padding:0 14px; border-radius:12px; }
  .serie { display:flex; gap:16px; flex-wrap:wrap; justify-content:center; }
  .serie .caja { min-width:118px; height:118px; padding:0 22px; border-radius:24px; display:flex; align-items:center; justify-content:center;
    font-size:50px; font-weight:800; background:rgba(30,58,138,.45); border:2px solid rgba(96,165,250,.4); }
  .serie .caja:last-child { background:rgba(245,158,11,.18); border-color:rgba(251,191,36,.7); color:#FDE68A; }
  .ops { display:${cortas ? 'grid' : 'flex'}; ${cortas ? 'grid-template-columns:1fr 1fr;' : 'flex-direction:column;'} gap:20px; }
  .op { display:flex; gap:22px; align-items:center; padding:${cortas ? '26px 28px' : '24px 30px'}; border-radius:22px; font-size:${cortas ? 40 : 34}px; font-weight:700; line-height:1.3;
    background:rgba(12,22,48,.80); border:2px solid rgba(96,165,250,.40); }
  .op .letra { flex:none; width:54px; height:54px; border-radius:15px; background:#1D4ED8; display:flex; align-items:center; justify-content:center; font-weight:800; font-size:30px; }
  .op.ok { background:linear-gradient(90deg,rgba(4,120,87,.70),rgba(16,185,129,.42)); border:3px solid #10B981; box-shadow:0 10px 44px rgba(16,185,129,.40); }
  .op.ok .letra { background:#059669; }
  .op.ko { opacity:.32; }
  .slot { position:relative; height:330px; }
  .crono { position:absolute; left:50%; top:16px; transform:translateX(-50%); width:160px; height:160px; }
  .crono svg { position:absolute; inset:0; transform:rotate(-90deg); }
  .crono .num { position:absolute; inset:0; display:flex; align-items:center; justify-content:center; font-size:66px; font-weight:800; letter-spacing:-2px; }
  .crono .pista { font-size:26px; font-weight:800; letter-spacing:3px; color:#93C5FD; position:absolute; top:178px; left:50%; transform:translateX(-50%); white-space:nowrap; }
  .expl { position:absolute; left:0; right:0; top:0; padding:28px 34px; border-radius:26px; background:rgba(30,64,175,.30); border-left:6px solid #60A5FA;
    font-size:28px; line-height:1.4; color:#DBEAFE; }
  .expl b { display:block; font-size:24px; letter-spacing:2.5px; color:#93C5FD; margin-bottom:10px; font-weight:800; }
${CSS_MARCA_FINAL}${numero ? CSS_HEROE + CSS_VF : ''}
  </style></head><body>
  <div class="orb" id="orb1"></div><div class="orb" id="orb2"></div><div class="rejilla"></div>
  <div class="col" id="col">
    <div class="chipfila anim" id="chip"><span class="chip ${modo === 'trampa' ? 'ambar' : ''}">${escaparHtml(textoChip)}</span>${subChip ? `<span class="sub">${escaparHtml(subChip)}</span>` : ''}</div>
    ${numero ? '<div id="herodest"></div>' : ''}
    <div class="pregunta anim" id="pregunta">${enunciadoHtml}${serieHtml}</div>
    ${numero ? htmlVF(numero) : `<div class="ops">${opciones}</div>`}
    <div class="slot">
      <div class="crono anim" id="crono">
        <svg viewBox="0 0 160 160"><circle cx="80" cy="80" r="62" fill="rgba(12,22,48,.85)" stroke="rgba(96,165,250,.22)" stroke-width="10"/>
          <circle id="arco" cx="80" cy="80" r="62" fill="none" stroke="#60A5FA" stroke-width="10" stroke-linecap="round" stroke-dasharray="${C.toFixed(2)}" stroke-dashoffset="0"/></svg>
        <div class="num" id="num">${tl.cronometro}</div>
        <div class="pista">${numero ? 'COMENTA V O F 👇' : 'COMENTA TU LETRA 👇'}</div>
      </div>
      <div class="expl anim" id="expl"><b>POR QUÉ</b>${escaparHtml(explicacion)}</div>
    </div>
  </div>
  ${numero ? htmlHeroe(numero.heroe) : ''}
  ${htmlMarca()}
  ${numero ? htmlFinal({ titular: '¿Lo <span>tenías</span>?', cta: 'Comenta V o F 👇<br>y mándaselo a quien oposita contigo' })
    : htmlFinal({ titular: '¿La has <span>acertado</span>?', cta: 'Comenta tu letra 👇<br>y mándaselo a quien oposita contigo' })}
  <script>
  const TL = ${JSON.stringify(tl)}; const C = ${C.toFixed(2)}; const CORRECTA = ${correcta}; const N = ${numero ? 0 : nOp};
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const easeOut = x => 1 - Math.pow(1 - x, 3);
  const prog = (t, ini, dur) => easeOut(clamp((t - ini) / dur, 0, 1));
  const entra = (el, t, ini, dur, dx, dy) => { const p = prog(t, ini, dur); el.style.opacity = p; el.style.transform = 'translate(' + (dx * (1 - p)) + 'px,' + (dy * (1 - p)) + 'px)'; };
  const $ = id => document.getElementById(id);
  ${numero ? jsHeroe(numero.heroe) + jsVF(numero) : ''}
  window.__setT = function (t) {
    // Fondo vivo: los dos focos de luz derivan muy despacio (movimiento, pero sin estridencias).
    $('orb1').style.transform = 'translate(' + (Math.sin(t * .35) * 70) + 'px,' + (Math.cos(t * .28) * 50) + 'px)';
    $('orb2').style.transform = 'translate(' + (Math.cos(t * .30) * 60) + 'px,' + (Math.sin(t * .24) * 45) + 'px)';
    const salida = 1 - prog(t, TL.tFin, 0.45);          // todo lo del cuerpo se va al final
    const col = $('col'); col.style.opacity = salida; col.style.transform = 'translateY(' + (-(1 - salida) * 40) + 'px)';
    ${numero ? 'heroe(t, salida); vf(t);' : ''}
    entra($('chip'), t, TL.tChip, 0.55, -70, 0);
    entra($('pregunta'), t, TL.tPregunta, 0.65, 0, 60);
    for (let i = 0; i < N; i++) {
      const op = $('op' + i); entra(op, t, TL.tOpciones[i], 0.5, 0, 36);
      op.classList.toggle('ok', t >= TL.tRespuesta && i === CORRECTA);
      const ko = t >= TL.tRespuesta && i !== CORRECTA;
      op.classList.toggle('ko', ko);
      // La opacidad la fija entra() en línea cada fotograma: las descartadas se atenúan aquí.
      if (ko) op.style.opacity = String(1 - 0.68 * prog(t, TL.tRespuesta, 0.4));
      $('letra' + i).textContent = (t >= TL.tRespuesta && i === CORRECTA) ? '✓' : 'ABCD'[i];
    }
    // Cronómetro: aparece, cuenta hacia atrás y se desvanece al revelar la respuesta.
    const crono = $('crono');
    const visCrono = prog(t, TL.tCrono - 0.4, 0.4) * (1 - prog(t, TL.tRespuesta, 0.3));
    crono.style.opacity = visCrono; crono.style.transform = 'translateX(-50%) translateY(' + ((1 - prog(t, TL.tCrono - 0.4, 0.4)) * 30) + 'px)';
    const restante = clamp(TL.cronometro - (t - TL.tCrono), 0, TL.cronometro);
    $('arco').setAttribute('stroke-dashoffset', (C * (1 - restante / TL.cronometro)).toFixed(2));
    const urgente = restante <= 3 && t >= TL.tCrono;
    $('arco').setAttribute('stroke', urgente ? '#F59E0B' : '#60A5FA');
    $('num').textContent = Math.ceil(restante);
    $('num').style.color = urgente ? '#FDE68A' : '#F2F6FF';
    entra($('expl'), t, TL.tExplicacion, 0.6, 0, 40);
    $('marca').style.opacity = prog(t, 0.2, 0.6) * salida;
    const fin = $('final'); const pf = prog(t, TL.tFin + 0.25, 0.7);
    fin.style.opacity = pf; fin.style.transform = 'translateY(' + ((1 - pf) * 50) + 'px)';
  };
  window.__setT(0);
  </script></body></html>`;
  return html;
}

// Texto que lee la voz: enunciado + opciones con su letra (la gente escucha sin mirar).
// Si el conjunto es largo, la voz lee solo el enunciado y las opciones se leen en pantalla:
// un reel de pregunta tiene que durar 25-40 s, no un minuto (la prueba del 8-oct con una
// pregunta de 400 caracteres leída entera salió de 58 s).
export const MAX_CHARS_VOZ_OPCIONES = 250;
export function textoVozPregunta(p, { conOpciones = null } = {}) {
  const enun = String(p.enunciado).replace(/_{2,}/g, 'qué').replace(/\s+/g, ' ').trim();
  const total = enun.length + p.opciones.reduce((n, o) => n + String(o.texto).length, 0);
  if (conOpciones === false || (conOpciones === null && total > MAX_CHARS_VOZ_OPCIONES)) return enun;
  const ops = p.opciones.map((o, i) => `${LETRAS[i]}: ${String(o.texto).replace(/\.$/, '')}.`).join(' ');
  return `${enun} ${ops}`;
}

export function textoVozExplicacion(p) {
  const correcta = p.opciones.findIndex(o => o.correcta);
  const expl = recortarFrase((p.explicacion ?? '').replace(/\*\*/g, ''), 170);
  return `La correcta es la ${LETRAS[correcta]}. ${expl}`;
}

// ═══════════════════════════════════════════════════════════════════════════
// Reel «EL NÚMERO» (tarde, días impares) — desde 2026-10-10
// Es el reel de pregunta con una apertura: la respuesta correcta (una cifra o un plazo, el
// «heroe») entra GIGANTE y centrada antes de enseñar la pregunta; luego sube y se encoge
// hasta un chip grande en la cabecera y entra el bloque de pregunta de siempre. Todo lo demás
// (CSS, orbes, marca, cronómetro, respuesta, pantalla final) es el de reelPregunta.
// ═══════════════════════════════════════════════════════════════════════════
const CSS_HEROE = `
  #herodest { align-self:center; flex:none; }
  #hbloque { position:absolute; left:60px; right:60px; top:215px; bottom:330px; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:40px; pointer-events:none; }
  #hero { position:relative; display:inline-block; isolation:isolate; font-weight:800; line-height:1; letter-spacing:-.03em; text-align:center; white-space:nowrap;
    filter:drop-shadow(0 0 .14em rgba(59,130,246,.65)); will-change:transform, opacity; opacity:0; }
  #htxt { position:relative; z-index:1; display:inline-block; padding:0 .04em .06em;
    background:linear-gradient(180deg,#F4F9FF 0%,#9CC7FF 52%,#4F8FF5 100%); -webkit-background-clip:text; background-clip:text; color:transparent; }
  #hpill { position:absolute; z-index:0; left:-.28em; right:-.28em; top:-.06em; bottom:-.06em; border-radius:999px; opacity:0;
    background:linear-gradient(90deg,rgba(29,78,216,.62),rgba(59,130,246,.38)); border:.018em solid rgba(147,197,253,.75); }
  #hsub { font-size:48px; font-weight:700; color:#AFC6F5; letter-spacing:-.3px; }
`;
const htmlHeroe = (heroe) => `<div id="hbloque">
    <div id="hero"><span id="hpill"></span><span id="htxt">${escaparHtml(heroe)}</span></div>
    <div id="hsub" class="anim">¿Sabes de qué va?</div>
  </div>`;
// JS de página (texto plano con un único dato, `pura`: la cifra es solo dígitos → 360 px).
const jsHeroe = (heroe) => `
  const HERO_PURA = ${JSON.stringify(/^[\d.]+$/.test(heroe))};
  let heroListo = false, HX = 0, HY = 0, HS = 1;
  const ajustarAncho = (el, anchoMax, max, min) => { for (let s = max; s >= min; s -= 2) { el.style.fontSize = s + 'px'; if (el.getBoundingClientRect().width <= anchoMax) break; } };
  function prepararHeroe() {
    const h = $('hero');
    // Número puro a 360 px; texto corto a 200 px. Si no cabe se estrecha (una línea hasta 130 px,
    // después en dos líneas).
    h.style.fontSize = '200px';
    if (HERO_PURA) ajustarAncho(h, 900, 360, 160);
    else {
      ajustarAncho(h, 900, 200, 130);
      if (h.getBoundingClientRect().width > 900) {
        h.style.whiteSpace = 'normal'; h.style.maxWidth = '900px';
        for (let s = 200; s >= 90; s -= 4) { h.style.fontSize = s + 'px'; if (h.getBoundingClientRect().height <= 440) break; }
      }
    }
    // Destino: un chip grande en la cabecera de la columna (el hueco #herodest), del tamaño del héroe encogido.
    const r = h.getBoundingClientRect(), em = parseFloat(h.style.fontSize);
    const wP = r.width + 0.56 * em, hP = r.height + 0.12 * em;      // con la píldora
    HS = Math.min(1, 150 / hP, 880 / wP);
    const d = $('herodest'); d.style.width = (wP * HS) + 'px'; d.style.height = (hP * HS) + 'px';
    const q = d.getBoundingClientRect();
    HX = (q.left + q.width / 2) - (r.left + r.width / 2); HY = (q.top + q.height / 2) - (r.top + r.height / 2);
    heroListo = true;
  }
  const suave = x => x * x * (3 - 2 * x);
  function heroe(t, salida) {
    if (!heroListo) prepararHeroe();
    const h = $('hero'), bloque = $('hbloque');
    const pIn = prog(t, TL.tHero, 0.35);
    const pT = suave(clamp((t - TL.tTrans) / 0.5, 0, 1));            // transición continua hacia el chip
    const esc = (1.08 - 0.08 * pIn) * (1 + (HS - 1) * pT);           // entra 1,08 → 1 y luego se encoge
    h.style.opacity = pIn;
    h.style.transform = 'translate(' + (HX * pT) + 'px,' + (HY * pT) + 'px) scale(' + esc + ')';
    $('hpill').style.opacity = pT;
    const ps = prog(t, TL.tSub, 0.45);
    $('hsub').style.opacity = ps * (1 - clamp((t - (TL.tTrans - 0.05)) / 0.25, 0, 1));
    $('hsub').style.transform = 'translateY(' + (24 * (1 - ps)) + 'px)';
    bloque.style.opacity = salida; bloque.style.transform = 'translateY(' + (-(1 - salida) * 40) + 'px)';
  }
`;

// Bloque V/F de «El número»: tarjeta «RESPUESTA PROPUESTA» + dos botones (+ «LA CORRECTA» si es falso).
const CSS_VF = `
  #vf { display:flex; flex-direction:column; gap:22px; }
  #prop { padding:20px 34px 24px; border-radius:26px; text-align:center; background:rgba(12,22,48,.86); border:3px solid rgba(251,191,36,.65); box-shadow:0 14px 44px rgba(0,0,0,.35); }
  #prop .et { font-size:24px; font-weight:800; letter-spacing:3px; color:#FBBF24; }
  #prop .val { margin-top:8px; font-size:54px; font-weight:800; letter-spacing:-.8px; color:#FDE68A; white-space:nowrap; }
  #proptxt { position:relative; display:inline-block; }
  #tach { position:absolute; left:-6px; top:54%; height:7px; border-radius:4px; width:0; background:#EF4444; box-shadow:0 0 14px rgba(239,68,68,.8); }
  #prop.ok { background:linear-gradient(90deg,rgba(4,120,87,.62),rgba(16,185,129,.34)); border-color:#10B981; box-shadow:0 10px 44px rgba(16,185,129,.4); }
  #prop.ok .et, #prop.ok .val { color:#A7F3D0; }
  #prop.ko { background:rgba(127,29,29,.34); border-color:#EF4444; }
  #prop.ko .et { color:#FCA5A5; } #prop.ko .val { color:#FCA5A5; }
  #vfb { display:grid; grid-template-columns:1fr 1fr; gap:22px; }
  .btn { display:flex; align-items:center; justify-content:center; gap:14px; padding:34px 8px; border-radius:24px; font-size:36px; font-weight:800; letter-spacing:.5px; white-space:nowrap; border:3px solid transparent; }
  .btn .k { width:54px; height:54px; border-radius:15px; background:rgba(0,0,0,.30); display:flex; align-items:center; justify-content:center; font-size:32px; }
  #bv { background:linear-gradient(90deg,#047857,#10B981); box-shadow:0 8px 30px rgba(16,185,129,.35); }
  #bf { background:linear-gradient(90deg,#B91C1C,#EF4444); box-shadow:0 8px 30px rgba(239,68,68,.35); }
  .btn.sel { border-color:#fff; box-shadow:0 0 0 6px rgba(255,255,255,.18), 0 10px 44px rgba(255,255,255,.28); }
  #lacorrecta { display:flex; justify-content:center; height:84px; align-items:center; }
  #lacorrecta .pil { max-width:960px; padding:18px 36px; border-radius:999px; font-size:34px; font-weight:800; white-space:nowrap; color:#fff;
    background:linear-gradient(90deg,#047857,#10B981); box-shadow:0 10px 38px rgba(16,185,129,.45); }
`;
const htmlVF = (n) => `<div id="vf">
      <div id="prop" class="anim"><div class="et" id="propet">RESPUESTA PROPUESTA</div><div class="val"><span id="proptxt">${escaparHtml(n.heroe)}<span id="tach"></span></span></div></div>
      <div id="vfb" class="anim"><div class="btn" id="bv"><span class="k">V</span>VERDADERO</div><div class="btn" id="bf"><span class="k">F</span>FALSO</div></div>
      ${n.esVerdadero ? '' : `<div id="lacorrecta" class="anim"><div class="pil"><span id="lcx">LA CORRECTA: ${escaparHtml(n.correctaTxt)}</span></div></div>`}
    </div>`;
const jsVF = (n) => `
  const ES_V = ${JSON.stringify(!!n.esVerdadero)};
  let vfListo = false;
  function vf(t) {
    if (!vfListo) { const lc = $('lcx'); if (lc) ajustarAncho(lc, 840, 34, 20); ajustarAncho($('proptxt'), 860, 54, 30); vfListo = true; }
    entra($('prop'), t, TL.tOpciones[0], 0.5, 0, 36);
    entra($('vfb'), t, TL.tOpciones[1], 0.5, 0, 36);
    const rev = t >= TL.tRespuesta, pr = prog(t, TL.tRespuesta, 0.4);
    const bv = $('bv'), bf = $('bf'), prop = $('prop');
    bv.classList.toggle('sel', rev && ES_V); bf.classList.toggle('sel', rev && !ES_V);
    (ES_V ? bf : bv).style.opacity = rev ? String(1 - 0.7 * pr) : '1';
    prop.classList.toggle('ok', rev && ES_V); prop.classList.toggle('ko', rev && !ES_V);
    $('propet').textContent = rev ? (ES_V ? '✓ VERDADERO' : '✗ FALSO') : 'RESPUESTA PROPUESTA';
    const w = $('proptxt').offsetWidth;
    $('tach').style.width = (!ES_V && rev ? (w + 12) * prog(t, TL.tRespuesta + 0.15, 0.4) : 0) + 'px';
    const lc = $('lacorrecta'); if (lc) entra(lc, t, TL.tRespuesta + 0.5, 0.5, 0, 30);
  }
`;

// Línea de tiempo: apertura (heroe) + la del reel de pregunta desplazada. La voz 0 dice
// «<heroe>. ¿Sabes de qué va?»; la transición empieza cuando acaba (mínimo 2,2 s de heroe en pantalla).
export function lineaDeTiempoNumero({ vozDur0 = 0, vozDur = 0, explDur = 0, cronometro = 6, nOpciones = 3 } = {}) {
  const tChip = 0.15, tHero = 0.4, tSub = 0.9, tVoz0 = tHero + 0.15;
  const tTrans = tHero + Math.max(vozDur0, 2.2) + 0.3;
  const b = lineaDeTiempo({ vozDur, explDur, cronometro, nOpciones });
  const o = tTrans;
  return { tChip, tHero, tSub, tVoz0, tTrans, tPregunta: b.tPregunta + o, tOpciones: b.tOpciones.map(t => t + o), tVoz: b.tVoz + o,
    tCrono: b.tCrono + o, cronometro, tRespuesta: b.tRespuesta + o, tExplicacion: b.tExplicacion + o, tVozExpl: b.tVozExpl + o,
    tFin: b.tFin + o, duracion: b.duracion + o, tPortada: tHero + 0.6 };
}

// ¿VERDADERO O FALSO?: se propone una cifra (la correcta o un distractor de la misma pregunta) y
// el espectador decide. correctaTxt: la respuesta correcta real (sale bajo la tarjeta si es falso).
export function reelNumero(p, tl, { heroe, esVerdadero, correctaTxt, tema = null } = {}) {
  return reelPregunta(p, tl, { modo: 'numero', chip: `¿VERDADERO O FALSO?${tema ? ` · TEMA ${tema}` : ''}`,
    numero: { heroe, esVerdadero, correctaTxt: String(correctaTxt).replace(/[.\s]+$/, '') } });
}

// Voz de la pregunta (sin opciones) y de la revelación.
export function textoVozPreguntaVF(p, heroe) {
  return `${textoVozPregunta(p, { conOpciones: false })} ¿Es ${heroe}? ¿Verdadero o falso?`;
}
export function textoVozRevelacionVF(p, { esVerdadero, correctaTxt }) {
  const expl = recortarFrase((p.explicacion ?? '').replace(/\*\*/g, ''), 170);
  const c = String(correctaTxt).replace(/[.\s]+$/, '');
  return `${esVerdadero ? 'Verdadero.' : `Falso. La correcta es ${c}.`} ${expl}`;
}

// ═══════════════════════════════════════════════════════════════════════════
// Reels «NO LO CONFUNDAS» (duelo, domingo) y «EL DATO» (jueves) — desde 2026-10-10
// Misma maquinaria que el reel de pregunta: fondo con orbes, texto que entra UNA vez con
// barrido suave (easeOut, sin rebotes ni latidos), marca arriba a la derecha, pantalla final
// compartida, y `window.__setT(t)` determinista (un fotograma por instante).
// ═══════════════════════════════════════════════════════════════════════════

// Utilidades de página comunes a los dos (texto plano: no lleva interpolaciones).
export const JS_UTIL = `
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const easeOut = x => 1 - Math.pow(1 - x, 3);
  const prog = (t, ini, dur) => easeOut(clamp((t - ini) / dur, 0, 1));
  const entra = (el, t, ini, dur, dx, dy) => { const p = prog(t, ini, dur); el.style.opacity = p; el.style.transform = 'translate(' + (dx * (1 - p)) + 'px,' + (dy * (1 - p)) + 'px)'; return p; };
  const $ = id => document.getElementById(id);
  const orbes = t => {
    $('orb1').style.transform = 'translate(' + (Math.sin(t * .35) * 70) + 'px,' + (Math.cos(t * .28) * 50) + 'px)';
    $('orb2').style.transform = 'translate(' + (Math.cos(t * .30) * 60) + 'px,' + (Math.sin(t * .24) * 45) + 'px)';
  };
  // Ajusta el cuerpo de letra de un elemento hasta que no desborde (alto y ancho). Se llama
  // una sola vez antes del primer fotograma: es determinista porque no depende de t.
  const ajustar = (el, max, min) => { for (let s = max; s >= min; s -= 2) { el.style.fontSize = s + 'px';
    if (el.scrollHeight <= el.clientHeight + 1 && el.scrollWidth <= el.clientWidth + 1) break; } };
  const ajustarAncho = (el, anchoMax, max, min) => { for (let s = max; s >= min; s -= 2) { el.style.fontSize = s + 'px'; if (el.getBoundingClientRect().width <= anchoMax) break; } };
  const salidaFin = (t, tFin) => 1 - prog(t, tFin, 0.45);
  const pantallaFinal = (t, tFin) => { const f = $('final'); const pf = prog(t, tFin + 0.25, 0.7); f.style.opacity = pf; f.style.transform = 'translateY(' + ((1 - pf) * 50) + 'px)'; };
`;

const limpiarVoz = (s) => String(s).replace(/[()]/g, ',')
  .replace(/\s*,\s*/g, (m, i, t) => (/\d/.test(t[i - 1] ?? '') && /\d/.test(t[i + m.length] ?? '') ? ',' : ', '))
  .replace(/,\s*$/, '').replace(/\s+/g, ' ').trim();
// "entre X y Y": la conjunción pasa a "e" ante palabra que empieza por "i"/"hi" sin diptongo.
const conjY = (siguiente) => (/^(h?i)(?![aeiouáéíóú])/i.test(siguiente.trim()) ? 'e' : 'y');

// ── Duelo ───────────────────────────────────────────────────────────────────
// d1: voz de entrada; dClaves[6]: voz de cada clave (orden A1,B1,A2,B2,A3,B3); d2: voz del
// quiz; d3: voz de la respuesta. Si una voz no existe (0), se usan tiempos de respaldo.
export function lineaDeTiempoDuelo({ d1 = 0, dClaves = [], d2 = 0, d3 = 0, cronometro = 5 } = {}) {
  const tChip = 0.15, tCards = 0.5, tVS = 1.3, tVoz1 = 1.55;
  const dur1 = d1 || 2.6;
  let fin = tVoz1 + dur1;
  const tClaves = [], durClaves = [];
  for (let k = 0; k < 6; k++) {
    const dur = dClaves[k] || 1.6;                     // respaldo sin voz: 1,6 s por clave
    const t = fin + (k === 0 ? 0.3 : 0.35);            // 0,35 s de aire entre claves
    tClaves.push(t); durClaves.push(dur); fin = t + dur;
  }
  const tQuiz = fin + 0.7;                             // las columnas suben, entra la tarjeta del quiz
  const tFrase = tQuiz + 0.35;
  const tVoz2 = tQuiz + 0.8;
  const tCrono = tVoz2 + (d2 || 3.2) + 0.3;
  const tRespuesta = tCrono + cronometro;
  const tVoz3 = tRespuesta + 0.4;
  const tFin = tVoz3 + (d3 || 1.6) + 1.5;
  const duracion = tFin + 3.4;
  return { tChip, tCards, tVS, tVoz1, dur1, tClaves, durClaves, tQuiz, tFrase, tVoz2, tCrono, cronometro,
    tRespuesta, tVoz3, tFin, duracion, tPortada: tQuiz - 0.15 };
}

// Textos que lee la voz (el que llama los sintetiza; aquí solo se componen).
export function textosVozDuelo(d, { swap = false } = {}) {
  const izq = swap ? d.b : d.a, der = swap ? d.a : d.b;
  const letraOk = (d.quiz.respuesta === 'a') === !swap ? 'A' : 'B';
  const ganadora = letraOk === 'A' ? izq : der;
  const nombreVoz = (x) => limpiarVoz(x.voz ?? x.nombre);
  return {
    intro: `¿Sabes la diferencia entre ${nombreVoz(izq)} ${conjY(nombreVoz(der))} ${nombreVoz(der)}? Atento.`,
    claves: [izq.claves[0], der.claves[0], izq.claves[1], der.claves[1], izq.claves[2], der.claves[2]].map(limpiarVoz),
    quiz: limpiarVoz(d.quiz.frase) + '. ¿A o B?',
    respuesta: `Era la ${letraOk}: ${nombreVoz(ganadora)}.`,
    letraOk,
  };
}

export function reelDuelo(d, tl, { swap = false } = {}) {
  const izq = swap ? d.b : d.a, der = swap ? d.a : d.b;
  const letraOk = (d.quiz.respuesta === 'a') === !swap ? 'A' : 'B';
  const nombreOk = (letraOk === 'A' ? izq : der).nombre;
  const C = 2 * Math.PI * 62;
  const cabecera = (x, lado, letra) => `
      <div class="cab anim" id="cab${lado}">
        <div class="cab-fila"><span class="ins">${letra}</span>${x.sub ? `<span class="subn">${escaparHtml(x.sub)}</span>` : ''}</div>
        <div class="nom" id="nom${lado}">${escaparHtml(x.nombre)}</div>
      </div>`;
  const claves = (x, lado) => x.claves.map((c, i) =>
    `<div class="cl anim" id="cl${lado}${i}"><div class="tx">${escaparHtml(c)}</div></div>`).join('');
  const SHIFT = 171;

  return `<!doctype html><html><head><meta charset="utf-8"><style>
${CSS_BASE}
${CSS_CHIP}${CSS_MARCA_FINAL}
  .chipfila { position:absolute; left:72px; top:215px; display:flex; align-items:center; gap:22px; }
  #cuerpo { position:absolute; inset:0; will-change:transform, opacity; }
  #cols { position:absolute; left:60px; top:471px; width:960px; height:922px; display:flex; gap:24px; will-change:transform; }
  .lado { width:468px; display:flex; flex-direction:column; gap:18px; }
  .cab { height:280px; border-radius:32px; padding:18px 30px 14px 30px; display:flex; flex-direction:column; gap:8px; }
  .cab-fila { height:50px; display:flex; align-items:center; gap:14px; }
  .ins { width:48px; height:48px; border-radius:50%; display:flex; align-items:center; justify-content:center; font-size:30px; font-weight:800; }
  .subn { font-size:26px; font-weight:700; letter-spacing:.5px; }
  .nom { flex:1; display:flex; align-items:center; justify-content:center; text-align:center; font-weight:800; line-height:1.05; letter-spacing:-1px;
    overflow:hidden; word-break:normal; overflow-wrap:normal; hyphens:none; }
  .L .cab { background:linear-gradient(160deg, rgba(30,64,175,.62), rgba(12,22,48,.88)); border:3px solid #3B82F6; box-shadow:0 18px 50px rgba(37,99,235,.32); padding-right:82px; }
  .R .cab { background:linear-gradient(200deg, rgba(107,33,168,.62), rgba(12,22,48,.88)); border:3px solid #A855F7; box-shadow:0 18px 50px rgba(147,51,234,.32); padding-left:82px; }
  .L .ins { background:#3B82F6; } .R .ins { background:#A855F7; }
  .L .subn { color:#9FC2FF; } .R .subn { color:#DDB8FF; }
  .cl { height:196px; border-radius:28px; padding:22px 26px; display:flex; align-items:center; background:rgba(12,22,48,.82); }
  .cl .tx { width:100%; max-height:152px; overflow:hidden; font-size:38px; font-weight:700; line-height:1.2; color:#EAF1FF; word-break:normal; overflow-wrap:normal; hyphens:none; }
  .L .cl { border:2px solid rgba(59,130,246,.38); border-left:8px solid #3B82F6; }
  .R .cl { border:2px solid rgba(168,85,247,.38); border-left:8px solid #A855F7; }
  .cl.activa { background:rgba(24,42,92,.95); box-shadow:0 12px 40px rgba(0,0,0,.45); }
  .L .cl.activa { border-color:#60A5FA; border-left-color:#60A5FA; } .R .cl.activa { border-color:#C084FC; border-left-color:#C084FC; }
  .lado.ok .cab { border-color:#10B981; box-shadow:0 18px 56px rgba(16,185,129,.5); background:linear-gradient(160deg, rgba(4,120,87,.62), rgba(12,22,48,.88)); }
  .lado.ok .ins { background:#059669; }
  #vs { position:absolute; left:405px; top:70px; width:150px; height:150px; border-radius:50%; z-index:5; display:flex; align-items:center; justify-content:center;
    font-size:62px; font-weight:900; letter-spacing:1px; color:#fff; background:radial-gradient(circle, rgba(255,255,255,.22), rgba(255,255,255,.06));
    border:4px solid rgba(255,255,255,.95); text-shadow:0 0 24px rgba(255,255,255,.95); box-shadow:0 0 50px rgba(255,255,255,.55), 0 0 110px rgba(147,197,253,.4); }
  #qcard { position:absolute; left:60px; top:700px; width:960px; padding:30px 38px 34px; border-radius:32px; background:rgba(12,22,48,.86);
    border:2px solid rgba(147,197,253,.4); box-shadow:0 20px 60px rgba(0,0,0,.4); display:flex; flex-direction:column; gap:18px; }
  #qcard .chip { align-self:flex-start; padding:12px 28px; font-size:28px; }
  #qfrase { max-height:200px; overflow:hidden; font-size:42px; font-weight:800; line-height:1.18; letter-spacing:-.6px; word-break:normal; overflow-wrap:normal; }
  #crono { position:absolute; left:445px; top:1090px; width:190px; height:190px; }
  #crono svg { position:absolute; inset:0; width:190px; height:190px; transform:rotate(-90deg); }
  #crono .num { position:absolute; inset:0; display:flex; align-items:center; justify-content:center; font-size:80px; font-weight:800; letter-spacing:-2px; }
  #pista { position:absolute; left:0; right:0; top:1305px; text-align:center; font-size:32px; font-weight:800; letter-spacing:3px; color:#93C5FD; }
  #resp { position:absolute; left:0; right:0; top:1115px; display:flex; justify-content:center; }
  #resp .pildora { display:inline-flex; align-items:center; max-width:960px; padding:26px 46px; border-radius:999px; font-weight:800; white-space:nowrap;
    background:linear-gradient(90deg,#047857,#10B981); box-shadow:0 12px 44px rgba(16,185,129,.5); }
  </style></head><body>
  <div class="orb" id="orb1"></div><div class="orb" id="orb2"></div><div class="rejilla"></div>
  <div id="cuerpo">
    <div class="chipfila anim" id="chip"><span class="chip">NO LO CONFUNDAS · TEMA ${d.tema}</span></div>
    <div id="cols">
      <div class="lado L" id="ladoL">${cabecera(izq, 'L', 'A')}${claves(izq, 'L')}</div>
      <div class="lado R" id="ladoR">${cabecera(der, 'R', 'B')}${claves(der, 'R')}</div>
      <div id="vs" class="anim">VS</div>
    </div>
    <div id="qcard" class="anim"><span class="chip">¿A O B?</span><div id="qfrase">${escaparHtml(d.quiz.frase)}</div></div>
    <div id="crono" class="anim">
      <svg viewBox="0 0 160 160" width="190" height="190"><circle cx="80" cy="80" r="62" fill="rgba(12,22,48,.85)" stroke="rgba(96,165,250,.22)" stroke-width="10"/>
        <circle id="arco" cx="80" cy="80" r="62" fill="none" stroke="#60A5FA" stroke-width="10" stroke-linecap="round" stroke-dasharray="${C.toFixed(2)}" stroke-dashoffset="0"/></svg>
      <div class="num" id="num">${tl.cronometro}</div>
    </div>
    <div id="pista" class="anim">COMENTA A O B 👇</div>
    <div id="resp" class="anim"><div class="pildora"><span id="resptxt">✓ Era la ${letraOk}: ${escaparHtml(nombreOk)}</span></div></div>
  </div>
  ${htmlMarca()}
  ${htmlFinal({ titular: '¿Lo tenías <span>claro</span>?', cta: 'Comenta A o B 👇<br>y mándaselo a quien oposita contigo' })}
  <script>
  ${JS_UTIL}
  const TL = ${JSON.stringify(tl)}; const C = ${C.toFixed(2)}; const SHIFT = ${SHIFT}; const OK = ${JSON.stringify(letraOk === 'A' ? 'L' : 'R')};
  const ORDEN = ['L','R','L','R','L','R'];
  let listo = false;
  function preparar() {
    ['L','R'].forEach(l => { ajustar($('nom' + l), 68, 40); for (let i = 0; i < 3; i++) ajustar(document.querySelector('#cl' + l + i + ' .tx'), 38, 28); });
    ajustar($('qfrase'), 42, 30);
    ajustarAncho($('resptxt'), 860, 52, 30);
    listo = true;
  }
  window.__setT = function (t) {
    if (!listo) preparar();
    orbes(t);
    const salida = salidaFin(t, TL.tFin);
    const cuerpo = $('cuerpo'); cuerpo.style.opacity = salida; cuerpo.style.transform = 'translateY(' + (-(1 - salida) * 40) + 'px)';
    entra($('chip'), t, TL.tChip, 0.55, -70, 0);
    entra($('cabL'), t, TL.tCards, 0.55, -150, 0);
    entra($('cabR'), t, TL.tCards, 0.55, 150, 0);
    // VS: aparece con escala 1,25 → 1 (con el golpe de boom.mp3), sin rebote.
    const pv = prog(t, TL.tVS, 0.35); const vs = $('vs'); vs.style.opacity = pv; vs.style.transform = 'scale(' + (1.25 - 0.25 * pv) + ')';
    for (let k = 0; k < 6; k++) {
      const lado = ORDEN[k], i = k >> 1, el = $('cl' + lado + i);
      const pcl = entra(el, t, TL.tClaves[k], 0.45, lado === 'L' ? -60 : 60, 0);
      // Al llegar el quiz las claves se desvanecen (dejan sitio a la pregunta); los nombres se quedan arriba.
      el.style.opacity = String(pcl * (1 - prog(t, TL.tQuiz, 0.4)));
      // La clave que suena se resalta (cambio de estado, no latido); al acabar vuelve a su sitio.
      el.classList.toggle('activa', t >= TL.tClaves[k] && t < TL.tClaves[k] + TL.durClaves[k]);
    }
    // Las columnas suben y entra el quiz.
    const ps = prog(t, TL.tQuiz, 0.6); $('cols').style.transform = 'translateY(' + (-SHIFT * ps) + 'px)';
    entra($('qcard'), t, TL.tFrase + 0.1, 0.55, 0, 50);
    // Cronómetro (mismo anillo que el reel de pregunta); se desvanece al revelar.
    const visC = prog(t, TL.tCrono - 0.4, 0.4) * (1 - prog(t, TL.tRespuesta, 0.3));
    const crono = $('crono'); crono.style.opacity = visC; crono.style.transform = 'translateY(' + ((1 - prog(t, TL.tCrono - 0.4, 0.4)) * 30) + 'px)';
    const rest = clamp(TL.cronometro - (t - TL.tCrono), 0, TL.cronometro);
    $('arco').setAttribute('stroke-dashoffset', (C * (1 - rest / TL.cronometro)).toFixed(2));
    const urgente = rest <= 3 && t >= TL.tCrono;
    $('arco').setAttribute('stroke', urgente ? '#F59E0B' : '#60A5FA');
    $('num').textContent = Math.ceil(rest); $('num').style.color = urgente ? '#FDE68A' : '#F2F6FF';
    $('pista').style.opacity = prog(t, TL.tCrono - 0.4, 0.4) * (1 - prog(t, TL.tRespuesta, 0.3));
    // Respuesta: se ilumina el lado correcto, el otro se atenúa.
    const rev = t >= TL.tRespuesta;
    ['L','R'].forEach(l => {
      const lado = $('lado' + l); lado.classList.toggle('ok', rev && l === OK);
      lado.style.opacity = (rev && l !== OK) ? String(1 - 0.7 * prog(t, TL.tRespuesta, 0.4)) : '1';
      document.querySelector('#lado' + l + ' .ins').textContent = (rev && l === OK) ? '✓' : (l === 'L' ? 'A' : 'B');
    });
    entra($('resp'), t, TL.tRespuesta + 0.2, 0.5, 0, 30);
    $('marca').style.opacity = prog(t, 0.2, 0.6) * salida;
    pantallaFinal(t, TL.tFin);
  };
  window.__setT(0);
  </script></body></html>`;
}

// ── Dato ────────────────────────────────────────────────────────────────────
const fmtNum = (n) => (Math.abs(n) >= 1000 ? String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.') : String(n));
const plural = (n, uno, varios) => (n === 1 ? uno : varios);
const coma = (x, dec = 1) => x.toFixed(dec).replace('.', ',').replace(/,0$/, '');
const cortar = (s, n) => { const t = String(s ?? '').trim(); return t.length <= n ? t : t.slice(0, n - 1).replace(/\s+\S*$/, '') + '…'; };

// Convierte lo que devuelve traerDatos(modo) (o un dato `publico` de datos_oposicion.mjs) en
// lo que pinta y lee el reel. Todas las cifras salen del banco: nada se inventa aquí.
export function prepararDato(d, publico = null) {
  const anios = d.anios ?? [];
  const nEx = anios.length;
  const rango = anios.length ? `${Math.min(...anios)}-${Math.max(...anios)}` : '';
  const chip = publico ? 'EL DATO · OPOSICIÓN POLICÍA NACIONAL' : `EL DATO · EXÁMENES OFICIALES ${rango}`;
  const fuente = publico ? `Fuente: ${publico.fuente}` : 'Fuente: exámenes oficiales de Escala Básica · blucop.es/examenes';
  if (publico) {
    const apoyo = (publico.apoyo ?? []).map(([big, cap]) => ({ big: String(big), cap: String(cap) }));
    // La voz lee los apoyos que son cifras limpias («2.163 turno libre, 541 militares…»); fórmulas como «A − E/2» no.
    const leibles = apoyo.filter(a => /^[\d.,]+$/.test(a.big));
    return { chip, fuente, cifra: publico.cifra, etiqueta: publico.unidad, sub: publico.sub ?? '', apoyo,
      voz1: limpiarVoz(`${publico.titular} ${publico.sub ?? ''}`),
      voz2: leibles.length >= 2 ? limpiarVoz(leibles.map(a => `${a.big} ${a.cap}`).join(', ')) + '.' : '' };
  }
  const preg = (n) => `${fmtNum(n)} ${plural(n, 'pregunta', 'preguntas')}`;
  if (d.modo === 'tema') {
    const N = Math.round(d.total / d.totalTema);
    const media = d.totalTema / Math.max(1, d.porAnio.length);
    return {
      chip, fuente, cifra: d.totalTema,
      etiqueta: `${plural(d.totalTema, 'pregunta', 'preguntas')} del Tema ${d.tema} en ${nEx} exámenes oficiales`,
      sub: d.titulo,
      apoyo: [
        { big: `${d.posicion}º`, cap: `de ${d.nTemas} temas por número de preguntas` },
        { big: fmtNum(d.totalBanco), cap: 'preguntas de este tema en el banco' },
        { big: coma(media), cap: 'preguntas por examen de media' },
      ],
      voz1: limpiarVoz(`${preg(d.totalTema)} del Tema ${d.tema}, ${d.titulo}, en ${nEx} exámenes oficiales.${N >= 2 ? ` Uno de cada ${N} del examen sale de este tema.` : ''}`),
      voz2: limpiarVoz(`Es el ${d.posicion}º de ${d.nTemas} temas por preguntas, con ${coma(media)} por examen de media.`),
    };
  }
  const [r0, ...resto] = d.ranking;
  const sig = resto.slice(0, 3);
  const N = Math.round(d.total / r0.n);
  const mas = d.modo === 'mas';
  const apoyo = sig.map(r => ({ big: fmtNum(r.n), cap: `Tema ${r.tema} · ${cortar(r.titulo, 24)}` }));
  const lista = sig.map(r => `el ${r.tema} con ${r.n}`);
  const listaTxt = lista.length > 1 ? `${lista.slice(0, -1).join(', ')} y ${lista.at(-1)}` : (lista[0] ?? '');
  return {
    chip, fuente, cifra: r0.n,
    etiqueta: `${plural(r0.n, 'pregunta', 'preguntas')} del Tema ${r0.tema}: el que ${mas ? 'MÁS' : 'MENOS'} cae`,
    sub: `${r0.titulo} · en ${nEx} exámenes oficiales`,
    apoyo,
    voz1: limpiarVoz(`El tema que ${mas ? 'más' : 'menos'} cae es el ${r0.tema}, ${r0.titulo}: ${preg(r0.n)} en ${nEx} exámenes oficiales.${mas && N >= 2 ? ` Uno de cada ${N} del examen sale de este tema.` : ''}`),
    voz2: limpiarVoz(`${mas ? 'Después,' : 'Le siguen'} ${listaTxt}.${mas ? '' : ' Cae poco, pero cae.'}`),
  };
}

export function lineaDeTiempoDato({ d1 = 0, d2 = 0, dFin = 0, nApoyo = 3 } = {}) {
  const tChip = 0.15, tCont = 0.9, roll = 1.6;
  const tEtq = tCont + 0.35;
  const tVoz = tCont + roll + 0.7;
  const end1 = tVoz + (d1 || 6);
  let tApoyo = [], tVoz2 = null, end2 = end1;
  if (nApoyo > 0) {
    const t0 = end1 + 0.45;
    tApoyo = Array.from({ length: nApoyo }, (_, i) => t0 + i * 0.3);
    tVoz2 = t0 + 0.55;
    end2 = tVoz2 + (d2 || 3.5);
  }
  const tPregunta = end2 + 0.9;
  const tRiser = tPregunta - 1.7;
  const tVozFin = tPregunta + 0.35;
  const tFin = tVozFin + (dFin || 1.8) + 1.5;
  const duracion = tFin + 3.4;
  return { tChip, tCont, roll, tEtq, tVoz, tApoyo, tVoz2, tPregunta, tRiser, tVozFin, tFin, duracion, tPortada: tPregunta + 0.6 };
}

export function reelDato(dato, tl) {
  const apoyo = dato.apoyo.map((a, i) => `
      <div class="ap anim" id="ap${i}"><div class="big">${escaparHtml(a.big)}</div><div class="cap">${escaparHtml(a.cap)}</div></div>`).join('');
  return `<!doctype html><html><head><meta charset="utf-8"><style>
${CSS_BASE}
${CSS_CHIP}${CSS_MARCA_FINAL}
  .chipfila { position:absolute; left:72px; top:215px; display:flex; align-items:center; gap:22px; }
  #cuerpo { position:absolute; inset:0; will-change:transform, opacity; }
  #bloque { position:absolute; left:60px; right:60px; top:290px; bottom:340px; display:flex; flex-direction:column; justify-content:center; gap:0; }
  #cifra { height:350px; display:flex; align-items:center; justify-content:center; white-space:nowrap;
    font-size:400px; font-weight:900; letter-spacing:-10px; line-height:1; font-variant-numeric:tabular-nums; font-feature-settings:"tnum";
    color:#F2F6FF; text-shadow:0 0 70px rgba(59,130,246,.55), 0 10px 40px rgba(0,0,0,.4); }
  #etq { margin:8px 20px 0; text-align:center; font-size:56px; font-weight:800; line-height:1.15; letter-spacing:-.8px; max-height:134px; overflow:hidden; }
  #sub { margin:12px 20px 0; text-align:center; font-size:36px; font-weight:700; color:#8FAEE8; max-height:92px; overflow:hidden; line-height:1.2; }
  #apoyo { margin-top:40px; height:250px; display:flex; gap:20px; }
  .ap { flex:1; border-radius:28px; padding:20px 20px; background:rgba(12,22,48,.84); border:2px solid rgba(96,165,250,.38); border-top:7px solid #3B82F6;
    display:flex; flex-direction:column; justify-content:center; align-items:center; text-align:center; gap:10px; }
  .ap .big { font-size:72px; font-weight:800; letter-spacing:-2px; line-height:1; font-variant-numeric:tabular-nums; }
  .ap .cap { font-size:28px; font-weight:700; line-height:1.2; color:#BCD3FF; max-height:104px; overflow:hidden; width:100%; }
  #preg { margin-top:32px; padding:28px 40px 32px; border-radius:34px; text-align:center;
    background:linear-gradient(160deg, rgba(30,64,175,.55), rgba(12,22,48,.9)); border:3px solid rgba(96,165,250,.7); box-shadow:0 20px 60px rgba(37,99,235,.35); }
  #preg .q { font-size:92px; font-weight:900; letter-spacing:-2.5px; line-height:1.05; }
  #preg .q span { color:#60A5FA; }
  #preg .c { margin-top:16px; display:inline-block; padding:14px 36px; border-radius:999px; font-size:38px; font-weight:800; letter-spacing:1px;
    background:linear-gradient(90deg,#1D4ED8,#3B82F6); box-shadow:0 8px 32px rgba(59,130,246,.45); }
  #fuente { margin-top:26px; text-align:center; font-size:26px; font-weight:700; color:#7F9BCB; }
  </style></head><body>
  <div class="orb" id="orb1"></div><div class="orb" id="orb2"></div><div class="rejilla"></div>
  <div id="cuerpo">
    <div class="chipfila anim" id="chip"><span class="chip">${escaparHtml(dato.chip)}</span></div>
    <div id="bloque">
      <div id="cifra" class="anim"><span id="cn">0</span></div>
      <div id="etq" class="anim">${escaparHtml(dato.etiqueta)}</div>
      <div id="sub" class="anim">${escaparHtml(dato.sub)}</div>
      <div id="apoyo">${apoyo}</div>
      <div id="preg" class="anim"><div class="q">¿Lo <span>llevas</span>?</div><div class="c">Comenta SÍ o NO 👇</div></div>
      <div id="fuente" class="anim">${escaparHtml(dato.fuente)}</div>
    </div>
  </div>
  ${htmlMarca()}
  ${htmlFinal({ titular: '¿Lo <span>llevas</span>?', cta: 'Comenta SÍ o NO 👇<br>y guárdalo para tu repaso' })}
  <script>
  ${JS_UTIL}
  const TL = ${JSON.stringify(tl)}; const CIFRA = ${JSON.stringify(dato.cifra)};
  const miles = n => (Math.abs(n) >= 1000 ? String(Math.round(n)).replace(/\\B(?=(\\d{3})+(?!\\d))/g, '.') : String(Math.round(n)));
  let listo = false;
  function preparar() {
    // Cifra gigante: 400 px; solo se estrecha si no cabe (cifras de 5-6 caracteres de datos públicos).
    $('cn').textContent = miles(CIFRA);
    ajustarAncho($('cn'), 940, 400, 200);
    ajustar($('etq'), 56, 38); ajustar($('sub'), 36, 26);
    document.querySelectorAll('.ap .cap').forEach(c => ajustar(c, 28, 20));
    listo = true;
  }
  window.__setT = function (t) {
    if (!listo) preparar();
    orbes(t);
    const salida = salidaFin(t, TL.tFin);
    const cuerpo = $('cuerpo'); cuerpo.style.opacity = salida; cuerpo.style.transform = 'translateY(' + (-(1 - salida) * 40) + 'px)';
    entra($('chip'), t, TL.tChip, 0.55, -70, 0);
    // Contador: rueda de 0 a la cifra en 'roll' segundos con easeOut (sin rebote).
    const pc = prog(t, TL.tCont, TL.roll);
    const cif = $('cifra'); $('cn').textContent = miles(CIFRA * pc);
    cif.style.opacity = clamp((t - TL.tCont + 0.25) / 0.3, 0, 1); cif.style.transform = 'translateY(' + ((1 - clamp((t - TL.tCont + 0.25) / 0.5, 0, 1)) * 40) + 'px)';
    entra($('etq'), t, TL.tEtq, 0.6, -70, 0);
    entra($('sub'), t, TL.tEtq + 0.25, 0.6, -70, 0);
    for (let i = 0; i < ${dato.apoyo.length}; i++) entra($('ap' + i), t, TL.tApoyo[i], 0.5, 0, 40);
    entra($('preg'), t, TL.tPregunta, 0.6, 0, 60);
    entra($('fuente'), t, TL.tChip + 0.4, 0.6, 0, 0);
    $('marca').style.opacity = prog(t, 0.2, 0.6) * salida;
    pantallaFinal(t, TL.tFin);
  };
  window.__setT(0);
  </script></body></html>`;
}

// ═══════════════════════════════════════════════════════════════════════════
// Reel «EL CONCEPTO DEL DÍA» (desde 2026-10-23). Copia del outlier de la cuenta (mediana
// de alcance ~130 y variantes de 416-483 del 18 al 22-oct, frente a 30-60 del resto): una
// tarjeta oscura con UNA cita literal de la ley, la frase clave subrayada y nada más. Sin
// voz, sin cronómetro, sin orbes: se lee de un vistazo y por eso se ve entera (y se repite).
// La cita sale de concepto.json (literal del BOE, validada contra ley_articulos).
// ═══════════════════════════════════════════════════════════════════════════
const SERIF = 'data:font/ttf;base64,' + readFileSync(path.join(RAIZ, 'marca', 'fuentes', 'PlayfairDisplay.ttf')).toString('base64');
const MASCOTA = 'data:image/png;base64,' + readFileSync(path.join(RAIZ, 'marca', 'mascota.png')).toString('base64');

// 8 s como el original para citas cortas; las largas ganan tiempo de lectura (máx. 11 s).
export function lineaDeTiempoConcepto(cita) {
  const tTarjeta = 0.15, tTexto = 0.35, tSubrayado = 1.1, durSubrayado = 0.9;
  const duracion = Math.min(11, Math.max(8, 4 + cita.length / 30));
  return { tTarjeta, tTexto, tSubrayado, durSubrayado, duracion, tPortada: tSubrayado + durSubrayado + 0.3 };
}

export function reelConcepto(c, tl) {
  const i = c.cita.indexOf(c.subrayado);
  const cuerpo = escaparHtml(c.cita.slice(0, i))
    + `<span class="sub-ok"><span id="txt-sub">${escaparHtml(c.subrayado)}</span></span>`
    + escaparHtml(c.cita.slice(i + c.subrayado.length));
  return `<!doctype html><html><head><meta charset="utf-8"><style>
  @font-face { font-family:"Playfair Display"; src:url(${SERIF}) format("truetype"); font-weight:400 900; }
  * { margin:0; padding:0; box-sizing:border-box; }
  html,body { width:1080px; height:1920px; overflow:hidden; }
  body { font-family:"Inter", -apple-system, "Helvetica Neue", "Noto Sans", sans-serif; color:#F2F6FF; background:#070B14; position:relative; }
  .etiqueta { position:absolute; left:72px; top:372px; font-size:27px; font-weight:600; letter-spacing:4px; color:#8A93A6; }
  .tarjeta { position:absolute; left:72px; right:72px; top:668px; padding:64px 64px 56px; border-radius:40px;
    background:#121A28; border:2px solid #1E2838; box-shadow:0 30px 80px rgba(0,0,0,.45); }
  .tarjeta .kicker { font-size:25px; font-weight:800; letter-spacing:4px; color:#3B82F6; margin-bottom:30px; }
  .tarjeta .cita { font-family:"Playfair Display", Georgia, serif; font-weight:400; font-size:66px; line-height:1.3; color:#F5F7FB; max-height:620px; overflow:hidden; }
  .sub-ok { position:relative; white-space:normal; }
  #txt-sub { background-image:linear-gradient(#3B82F6,#3B82F6); background-repeat:no-repeat; background-position:0 92%; background-size:0% 5px;
    -webkit-box-decoration-break:clone; box-decoration-break:clone; padding-bottom:4px; }
  .tarjeta .ref { margin-top:34px; font-size:25px; font-weight:500; color:#8A93A6; }
  .mascota { position:absolute; right:84px; top:560px; width:140px; height:140px; object-fit:contain; filter:drop-shadow(0 10px 30px rgba(59,130,246,.35)); }
  .pie { position:absolute; left:0; right:0; top:1480px; display:flex; justify-content:center; align-items:center; gap:14px; font-size:32px; color:#8A93A6; }
  .pie img { width:38px; height:38px; object-fit:contain; }
  .pie b { color:#F2F6FF; font-weight:800; } .pie b span { color:#3B82F6; }
  .anim { opacity:0; will-change:transform, opacity; }
</style></head><body>
  <div class="etiqueta anim" id="etq">CONCEPTOS CLAVE</div>
  <div class="tarjeta anim" id="tarjeta">
    <div class="kicker">EL CONCEPTO</div>
    <div class="cita" id="cita">${cuerpo}</div>
    <div class="ref">${escaparHtml(c.referencia)}</div>
  </div>
  <img class="mascota anim" id="masc" src="${MASCOTA}">
  <div class="pie anim" id="pie"><img src="${LOGO}"><b>Blu<span>Cop</span></b> · blucop.es</div>
<script>
${JS_UTIL}
  ajustar($('cita'), 66, 46);
  // La tarjeta crece con la cita: se centra en la zona segura y el resto se coloca a su alrededor.
  { const h = $('tarjeta').offsetHeight, top = Math.round(940 - h / 2);
    $('tarjeta').style.top = top + 'px'; $('masc').style.top = (top - 108) + 'px';
    $('etq').style.top = Math.max(250, top - 290) + 'px'; $('pie').style.top = Math.min(1560, top + h + 150) + 'px'; }
  const TL = ${JSON.stringify(tl)};
  window.__setT = t => {
    entra($('etq'), t, 0, 0.5, 0, 16);
    entra($('tarjeta'), t, TL.tTarjeta, 0.6, 0, 40);
    entra($('masc'), t, TL.tTexto, 0.6, 0, 24);
    entra($('pie'), t, TL.tTexto, 0.6, 0, 0);
    $('txt-sub').style.backgroundSize = (prog(t, TL.tSubrayado, TL.durSubrayado) * 100) + '% 5px';
  };
</script></body></html>`;
}

// ═══════════════════════════════════════════════════════════════════════════
// Reel «¿SABRÍAS DECIR QUÉ…?» (desde 2026-10-23). Nace del reel de armas del 18-oct («¿Sabrías
// decir qué pieza es?», 657 de alcance y 18 interacciones, la mejor interacción orgánica de la
// cuenta). Quiz VISUAL: la ilustración del Laboratorio de la web en una ficha clara, una pista,
// tres opciones, cronómetro y la respuesta con su base (literal o temario). Sin voz.
// Banco: que-es.json (tools/extraer-que-es.mts). Las imágenes llegan ya en base64 (`img`).
// ═══════════════════════════════════════════════════════════════════════════
export function lineaDeTiempoQueEs({ cronometro = 5, revelacion = '' } = {}) {
  const tChip = 0.1, tImagen = 0.35, tPista = 0.9, tOpciones = [1.4, 1.7, 2.0];
  const tCrono = 2.5, tRespuesta = tCrono + cronometro, tRevela = tRespuesta + 0.5;
  // La revelación necesita tiempo de lectura: ~14 caracteres por segundo, mínimo 3,5 s.
  const duracion = Math.round((tRevela + Math.max(3.5, revelacion.length / 14) + 0.6) * 10) / 10;
  return { tChip, tImagen, tPista, tOpciones, tCrono, cronometro, tRespuesta, tRevela, duracion, tPortada: tCrono + 0.3 };
}

export function reelQueEs(q, tl) {
  const ops = q.opciones.map((o, k) => `<div class="op anim" id="op${k}"><span class="l">${LETRAS[k]}</span><span class="t">${escaparHtml(o)}</span></div>`).join('');
  return `<!doctype html><html><head><meta charset="utf-8"><style>
${CSS_BASE}${CSS_CHIP}
  .cab { position:absolute; left:72px; right:230px; top:215px; display:flex; flex-direction:column; gap:22px; }
  .cab h1 { font-size:64px; font-weight:800; letter-spacing:-1.5px; line-height:1.05; }
  .cab h1 span { color:#60A5FA; }
  .ficha { position:absolute; left:50%; top:440px; width:700px; height:540px; margin-left:-350px; border-radius:36px; background:#FBFAF6;
    box-shadow:0 30px 90px rgba(0,0,0,.55), 0 0 0 8px rgba(96,165,250,.18); display:flex; align-items:center; justify-content:center; overflow:hidden; }
  .ficha img { width:92%; height:92%; object-fit:contain; }
  .pista { position:absolute; left:80px; right:80px; top:1005px; height:120px; text-align:center; font-size:36px; font-weight:600; line-height:1.3; color:#C9D6F2; display:flex; align-items:center; justify-content:center; }
  .ops { position:absolute; left:72px; right:72px; top:1145px; display:flex; flex-direction:column; gap:20px; }
  .op { display:flex; align-items:center; gap:24px; padding:22px 28px; border-radius:24px; background:rgba(255,255,255,.06); border:2px solid rgba(148,180,255,.22); min-height:104px; }
  .op .l { flex:0 0 60px; height:60px; border-radius:16px; display:flex; align-items:center; justify-content:center; font-size:32px; font-weight:800; background:rgba(96,165,250,.18); color:#93C5FD; }
  .op .t { font-size:34px; font-weight:700; line-height:1.2; }
  .op.ok { background:linear-gradient(90deg,rgba(4,120,87,.55),rgba(16,185,129,.28)); border-color:#10B981; }
  .op.ok .l { background:#10B981; color:#04130D; }
  .crono { position:absolute; right:72px; top:228px; width:120px; height:120px; border-radius:50%; display:flex; align-items:center; justify-content:center;
    font-size:58px; font-weight:800; background:conic-gradient(#F59E0B var(--p), rgba(255,255,255,.08) 0); }
  .crono b { width:96px; height:96px; border-radius:50%; background:#0A1430; display:flex; align-items:center; justify-content:center; }
  .revela { position:absolute; left:72px; right:72px; top:1145px; padding:34px 38px; border-radius:28px; background:rgba(16,185,129,.10); border:2px solid rgba(16,185,129,.45); }
  .revela .r { font-size:34px; font-weight:600; line-height:1.35; color:#E6FFF5; max-height:250px; overflow:hidden; }
  .revela .f { margin-top:18px; font-size:24px; font-weight:600; color:#7DD3B0; }
  .pie { position:absolute; left:0; right:0; top:1530px; text-align:center; font-size:32px; font-weight:800; color:#AFC6F5; }
</style></head><body>
  <div class="orb" id="orb1"></div><div class="orb" id="orb2"></div><div class="rejilla"></div>
  <div class="cab"><div><span class="chip anim" id="chip">${escaparHtml(q.kicker)}</span></div>
    <h1 class="anim" id="h1">¿Sabrías decir <span>${escaparHtml(q.pregunta.replace(/^¿/, '').replace(/^Qué /, 'qué ').replace(/^De quién/, 'de quién'))}</span></h1></div>
  <div class="crono anim" id="crono"><b id="cn">${tl.cronometro}</b></div>
  <div class="ficha anim" id="ficha"><img src="${q.img}"></div>
  <div class="pista anim" id="pista">${escaparHtml(q.pista)}</div>
  <div class="ops" id="ops">${ops}</div>
  <div class="revela anim" id="revela"><div class="r" id="rtxt">${escaparHtml(q.revelacion)}</div><div class="f">${escaparHtml(q.fuente)}</div></div>
  <div class="pie anim" id="pie">¿La sabías? Comenta tu letra 👇</div>
<script>
${JS_UTIL}
  ajustar($('pista'), 36, 26); document.querySelectorAll('.op .t').forEach(t => ajustar(t, 34, 26)); ajustar($('rtxt'), 34, 26);
  const TL = ${JSON.stringify(tl)}, OK = ${q.correcta};
  window.__setT = t => {
    orbes(t);
    entra($('chip'), t, TL.tChip, 0.5, -60, 0);
    entra($('h1'), t, TL.tChip + 0.1, 0.55, -60, 0);
    entra($('ficha'), t, TL.tImagen, 0.6, 0, 50);
    entra($('pista'), t, TL.tPista, 0.5, 0, 20);
    const resp = t >= TL.tRespuesta, sale = prog(t, TL.tRespuesta + 0.2, 0.4);
    for (let k = 0; k < 3; k++) {
      const el = $('op' + k); entra(el, t, TL.tOpciones[k], 0.45, 70, 0);
      el.classList.toggle('ok', resp && k === OK);
      // Tras la respuesta, solo queda la correcta: sube al primer hueco y las otras se van.
      if (resp) { el.style.opacity = k === OK ? 1 : 1 - sale; el.style.transform = k === OK ? 'translateY(' + (-k * 124 * sale) + 'px)' : 'translateX(' + (60 * sale) + 'px)'; }
    }
    const rv = $('revela'); const pr = prog(t, TL.tRevela, 0.5); rv.style.opacity = pr; rv.style.transform = 'translateY(' + (130 + (1 - pr) * 40) + 'px)';
    const c = $('crono'); const enCrono = t >= TL.tCrono && t < TL.tRespuesta;
    c.style.opacity = t < TL.tCrono ? prog(t, TL.tCrono - 0.4, 0.4) : (t < TL.tRespuesta ? 1 : 1 - prog(t, TL.tRespuesta, 0.3));
    const resto = Math.max(0, TL.cronometro - (t - TL.tCrono));
    $('cn').textContent = enCrono ? Math.ceil(resto) : (t < TL.tCrono ? TL.cronometro : 0);
    c.style.setProperty('--p', (enCrono ? (resto / TL.cronometro) * 100 : (t < TL.tCrono ? 100 : 0)) + '%');
    entra($('pie'), t, TL.tOpciones[2] + 0.3, 0.5, 0, 20);
    if (t >= TL.tRevela) $('pie').style.opacity = 1 - pr;   // la revelación ocupa su sitio
  };
  window.__setT(0);
</script></body></html>`;
}

// ═══════════════════════════════════════════════════════════════════════════
// Reel «LA DUDA DEL OPOSITOR» (desde 2026-10-23). Sale de mirar lo que más se ve en TikTok en
// este nicho (no de nuestros reels): los vídeos de 130K-800K responden dudas reales sobre la
// policía y la oposición («¿se puede grabar a la policía?», «¿Policía Nacional o Guardia Civil?»,
// «¿cobran todos lo mismo?»). Estética de TikTok, no de plantilla: la duda en un bocadillo de
// comentario, un sello con el veredicto y la explicación en subtítulos grandes al ritmo de la
// voz. Cierra con la cita literal (la voz no la lee) y pide la siguiente duda en comentarios.
// Banco: dudas.json (validado contra ley_articulos con validar-dudas.mjs).
// ═══════════════════════════════════════════════════════════════════════════

// Trozos de subtítulo de 3-7 palabras, cortando en la puntuación cuando se puede.
export function trocearSubtitulos(texto) {
  const palabras = texto.split(/\s+/).filter(Boolean);
  const trozos = []; let act = [];
  for (const p of palabras) {
    act.push(p);
    const cierra = /[.,;:?!]$/.test(p);
    if ((cierra && act.length >= 3) || act.length >= 7) { trozos.push(act.join(' ')); act = []; }
  }
  if (act.length) { if (act.length < 3 && trozos.length) trozos[trozos.length - 1] += ' ' + act.join(' '); else trozos.push(act.join(' ')); }
  return trozos;
}

export function lineaDeTiempoDuda({ d1 = 0, d2 = 0, d = {} } = {}) {
  const tBocadillo = 0.15, tVoz1 = 0.45;
  const dur1 = d1 || Math.max(2.2, d.pregunta.length / 14);
  const tSello = tVoz1 + dur1 + 0.15;
  const tVoz2 = tSello + 0.75;
  const dur2 = d2 || Math.max(8, d.explicacion.length / 15);
  // Cada trozo de subtítulo entra en el instante proporcional a los caracteres ya leídos.
  const trozos = trocearSubtitulos(d.explicacion);
  const total = trozos.reduce((s, t) => s + t.length + 1, 0);
  let acum = 0;
  const tTrozos = trozos.map(t => { const ti = tVoz2 + (acum / total) * dur2; acum += t.length + 1; return Math.round(ti * 100) / 100; });
  const tCita = tVoz2 + dur2 + 0.35;
  const duracion = Math.round((tCita + 4.6) * 10) / 10;
  return { tBocadillo, tVoz1, tSello, tVoz2, tTrozos, tCita, duracion, tPortada: tSello + 0.5 };
}

const COLOR_VEREDICTO = v => /^NO|NUNCA/.test(v) ? ['#EF4444', '#FEE2E2'] : /^SÍ$|^SI$|^SIEMPRE/.test(v) ? ['#10B981', '#D1FAE5'] : ['#F59E0B', '#FEF3C7'];

export function reelDuda(d, tl) {
  const trozos = trocearSubtitulos(d.explicacion);
  const [col] = COLOR_VEREDICTO(d.veredicto);
  const i = d.cita.indexOf(d.subrayado);
  const cita = escaparHtml(d.cita.slice(0, i)) + `<mark>${escaparHtml(d.subrayado)}</mark>` + escaparHtml(d.cita.slice(i + d.subrayado.length));
  return `<!doctype html><html><head><meta charset="utf-8"><style>
  @font-face { font-family:"Playfair Display"; src:url(${SERIF}) format("truetype"); font-weight:400 900; }
  * { margin:0; padding:0; box-sizing:border-box; }
  html,body { width:1080px; height:1920px; overflow:hidden; }
  body { font-family:"Inter", -apple-system, "Helvetica Neue", "Noto Sans", sans-serif; color:#fff;
    background: radial-gradient(1200px 900px at 50% 30%, #13254D 0%, #08101F 60%, #050A14 100%); position:relative; }
  .anim { opacity:0; will-change:transform, opacity; }
  .bocadillo { position:absolute; left:80px; right:80px; top:300px; background:#fff; color:#0B1220; border-radius:44px; padding:34px 40px 40px;
    box-shadow:0 24px 70px rgba(0,0,0,.45); transform-origin:20% 100%; }
  .bocadillo:after { content:""; position:absolute; left:70px; bottom:-26px; border:28px solid transparent; border-top-color:#fff; border-bottom:0; }
  .bocadillo .quien { display:flex; align-items:center; gap:16px; font-size:27px; font-weight:700; color:#5B6475; margin-bottom:16px; }
  .bocadillo .quien i { width:46px; height:46px; border-radius:50%; background:linear-gradient(135deg,#60A5FA,#1D4ED8); display:block; }
  .bocadillo .q { font-size:62px; font-weight:800; line-height:1.12; letter-spacing:-1px; }
  .sello { position:absolute; left:50%; top:760px; transform-origin:center; padding:18px 54px; border:10px solid ${col}; color:${col}; border-radius:26px;
    font-size:120px; font-weight:900; letter-spacing:2px; white-space:nowrap; background:rgba(5,10,20,.55); }
  .subs { position:absolute; left:70px; right:70px; top:1060px; height:420px; display:flex; align-items:center; justify-content:center; text-align:center; }
  .sub { position:absolute; left:0; right:0; font-size:80px; font-weight:900; line-height:1.15; letter-spacing:-.5px;
    text-shadow:0 4px 0 rgba(0,0,0,.55), 0 0 30px rgba(0,0,0,.6); }
  .sub b { color:#FDE047; }
  .cita { position:absolute; left:72px; right:72px; top:1010px; background:#121A28; border:2px solid #1E2838; border-radius:36px; padding:44px 48px; }
  .cita .k { font-size:24px; font-weight:800; letter-spacing:4px; color:#60A5FA; margin-bottom:18px; }
  .cita .t { font-family:"Playfair Display", Georgia, serif; font-size:46px; line-height:1.3; color:#F5F7FB; max-height:360px; overflow:hidden; }
  .cita mark { background:none; color:inherit; box-shadow: inset 0 -8px 0 rgba(59,130,246,.75); }
  .cita .r { margin-top:20px; font-size:24px; color:#8A93A6; font-weight:600; }
  .cta { position:absolute; left:0; right:0; top:1500px; text-align:center; font-size:38px; font-weight:800; color:#AFC6F5; }
  .marca { position:absolute; left:0; right:0; top:200px; display:flex; justify-content:center; align-items:center; gap:12px; font-size:28px; font-weight:800; color:#AFC6F5; letter-spacing:1px; }
  .marca img { width:40px; height:40px; object-fit:contain; }
</style></head><body>
  <div class="marca anim" id="marca"><img src="${LOGO}">LA DUDA DEL OPOSITOR</div>
  <div class="bocadillo anim" id="boc"><div class="quien"><i></i>Pregunta de un opositor</div><div class="q" id="q">${escaparHtml(d.pregunta)}</div></div>
  <div class="sello anim" id="sello">${escaparHtml(d.veredicto)}</div>
  <div class="subs">${trozos.map((t, k) => `<div class="sub anim" id="s${k}">${escaparHtml(t)}</div>`).join('')}</div>
  <div class="cita anim" id="cita"><div class="k">LO QUE DICE LA LEY</div><div class="t" id="ct">${cita}</div><div class="r">${escaparHtml(d.referencia)}</div></div>
  <div class="cta anim" id="cta">¿Tienes otra duda? Déjala en comentarios 👇</div>
<script>
${JS_UTIL}
  ajustar($('q'), 62, 44); ajustar($('ct'), 46, 32);
  const TL = ${JSON.stringify(tl)}, N = ${trozos.length};
  window.__setT = t => {
    entra($('marca'), t, 0, 0.5, 0, -20);
    // El bocadillo entra con un pequeño «pop» y sube a la cabecera cuando llega el sello.
    const pb = prog(t, TL.tBocadillo, 0.35); const b = $('boc');
    const sube = prog(t, TL.tSello + 0.25, 0.5);
    b.style.opacity = pb; b.style.transform = 'scale(' + (0.86 + 0.14 * pb) + ') translateY(' + (-sube * 10) + 'px)';
    // Sello: cae grande, golpea y se queda torcido.
    const s = $('sello'); const ps = clamp((t - TL.tSello) / 0.22, 0, 1);
    s.style.opacity = ps; s.style.transform = 'translateX(-50%) rotate(-7deg) scale(' + (2.2 - 1.2 * easeOut(ps)) + ')';
    // Subtítulos: uno cada vez; el que entra sube un poco y desaparece el anterior.
    for (let k = 0; k < N; k++) {
      const el = $('s' + k); const ini = TL.tTrozos[k], fin = k < N - 1 ? TL.tTrozos[k + 1] : TL.tCita;
      const vis = t >= ini && t < fin; const p = prog(t, ini, 0.16);
      el.style.opacity = vis ? p : 0; el.style.transform = 'translateY(' + ((1 - p) * 24) + 'px) scale(' + (0.94 + 0.06 * p) + ')';
    }
    // Cita literal al final: los subtítulos ceden el sitio.
    const pc = prog(t, TL.tCita, 0.5); $('cita').style.opacity = pc; $('cita').style.transform = 'translateY(' + ((1 - pc) * 50) + 'px)';
    entra($('cta'), t, TL.tCita + 0.8, 0.5, 0, 20);
  };
  window.__setT(0);
</script></body></html>`;
}

// ═══════════════════════════════════════════════════════════════════════════
// Reel «LA POLICÍA POR DENTRO» (desde 2026-10-23). También sale de lo que más se ve en TikTok
// en el nicho: «Descubre los vehículos de la UIP», «el GOIT y su furgón», «así es la Escuela de
// Ávila» (124K-360K). Una unidad o centro por reel: ilustración a sangre con un zoom lento, el
// gancho leído, el nombre de la unidad, tres datos que se clavan sobre la imagen mientras la voz
// explica (con subtítulos) y la cita literal de la Orden al final. Banco: dentro.json; imágenes
// en marca/policia-dentro/ (tools/policia-dentro/generar.sh, gratis en local).
// ═══════════════════════════════════════════════════════════════════════════
export function lineaDeTiempoDentro({ d1 = 0, d2 = 0, p }) {
  const tVoz1 = 0.5;
  const dur1 = d1 || Math.max(2, p.gancho.length / 14);
  const tTitulo = tVoz1 + dur1 + 0.1;
  const tVoz2 = tTitulo + 0.6;
  const dur2 = d2 || Math.max(9, p.explicacion.length / 15);
  const trozos = trocearSubtitulos(p.explicacion);
  const total = trozos.reduce((s, t) => s + t.length + 1, 0);
  let acum = 0;
  const tTrozos = trozos.map(t => { const ti = tVoz2 + (acum / total) * dur2; acum += t.length + 1; return Math.round(ti * 100) / 100; });
  const tDatos = [0.12, 0.42, 0.72].map(f => Math.round((tVoz2 + f * dur2) * 100) / 100);
  const tCita = tVoz2 + dur2 + 0.35;
  return { tVoz1, tTitulo, tVoz2, tTrozos, tDatos, tCita, duracion: Math.round((tCita + 4.8) * 10) / 10, tPortada: tTitulo + 0.6 };
}

export function reelDentro(p, tl) {
  const trozos = trocearSubtitulos(p.explicacion);
  const i = p.cita.indexOf(p.subrayado);
  const cita = escaparHtml(p.cita.slice(0, i)) + `<mark>${escaparHtml(p.subrayado)}</mark>` + escaparHtml(p.cita.slice(i + p.subrayado.length));
  return `<!doctype html><html><head><meta charset="utf-8"><style>
  @font-face { font-family:"Playfair Display"; src:url(${SERIF}) format("truetype"); font-weight:400 900; }
  * { margin:0; padding:0; box-sizing:border-box; }
  html,body { width:1080px; height:1920px; overflow:hidden; }
  body { font-family:"Inter", -apple-system, "Helvetica Neue", "Noto Sans", sans-serif; color:#fff; background:#060B16; position:relative; }
  .anim { opacity:0; will-change:transform, opacity; }
  .foto { position:absolute; left:0; top:0; width:1080px; height:1240px; overflow:hidden; }
  .foto img { position:absolute; left:0; top:0; width:1080px; height:1350px; object-fit:cover; transform-origin:50% 40%; }
  .foto:after { content:""; position:absolute; inset:0; background:linear-gradient(180deg, rgba(6,11,22,.55) 0%, rgba(6,11,22,0) 22%, rgba(6,11,22,0) 58%, #060B16 100%); }
  .kicker { position:absolute; left:72px; top:190px; display:flex; align-items:center; gap:12px; font-size:27px; font-weight:800; letter-spacing:3px; color:#DCE7FF; text-shadow:0 2px 12px rgba(0,0,0,.6); }
  .kicker img { width:38px; height:38px; object-fit:contain; }
  .gancho { position:absolute; left:72px; right:72px; top:270px; font-size:76px; font-weight:900; line-height:1.08; letter-spacing:-1px; text-shadow:0 4px 24px rgba(0,0,0,.75); }
  .titulo { position:absolute; left:72px; right:72px; top:1010px; font-size:74px; font-weight:900; line-height:1.05; letter-spacing:-1.5px; }
  .titulo span { display:block; width:120px; height:8px; border-radius:4px; background:#3B82F6; margin-bottom:22px; }
  .dato { position:absolute; left:72px; max-width:820px; padding:18px 26px; border-radius:20px; background:rgba(8,16,34,.86); border:2px solid rgba(96,165,250,.55);
    font-size:34px; font-weight:800; line-height:1.2; box-shadow:0 14px 40px rgba(0,0,0,.45); }
  .dato b { color:#60A5FA; margin-right:10px; }
  #dt0 { top:440px; } #dt1 { top:580px; } #dt2 { top:720px; }
  .subs { position:absolute; left:70px; right:70px; top:1250px; height:250px; }
  .sub { position:absolute; left:0; right:0; text-align:center; font-size:62px; font-weight:900; line-height:1.15; text-shadow:0 4px 0 rgba(0,0,0,.55); }
  .cita { position:absolute; left:72px; right:72px; top:1180px; background:#121A28; border:2px solid #1E2838; border-radius:34px; padding:40px 46px; }
  .cita .k { font-size:24px; font-weight:800; letter-spacing:4px; color:#60A5FA; margin-bottom:16px; }
  .cita .t { font-family:"Playfair Display", Georgia, serif; font-size:42px; line-height:1.3; color:#F5F7FB; max-height:290px; overflow:hidden; }
  .cita mark { background:none; color:inherit; box-shadow: inset 0 -8px 0 rgba(59,130,246,.75); }
  .cita .r { margin-top:16px; font-size:24px; color:#8A93A6; font-weight:600; }
  .cta { position:absolute; left:0; right:0; top:1560px; text-align:center; font-size:36px; font-weight:800; color:#AFC6F5; }
</style></head><body>
  <div class="foto"><img id="img" src="${p.img}"></div>
  <div class="kicker anim" id="kick"><img src="${LOGO}">LA POLICÍA POR DENTRO</div>
  <div class="gancho anim" id="gan">${escaparHtml(p.gancho)}</div>
  ${p.datos.map((d, k) => `<div class="dato anim" id="dt${k}"><b>${k + 1}</b>${escaparHtml(d)}</div>`).join('')}
  <div class="titulo anim" id="tit"><span></span>${escaparHtml(p.unidad)}</div>
  <div class="subs">${trozos.map((t, k) => `<div class="sub anim" id="s${k}">${escaparHtml(t)}</div>`).join('')}</div>
  <div class="cita anim" id="cita"><div class="k">LO QUE DICE LA NORMA</div><div class="t" id="ct">${cita}</div><div class="r">${escaparHtml(p.referencia)}</div></div>
  <div class="cta anim" id="cta">¿Qué unidad quieres ver? Comenta 👇</div>
<script>
${JS_UTIL}
  ajustar($('gan'), 76, 54); ajustar($('ct'), 42, 30);
  document.querySelectorAll('.dato').forEach(d => ajustarAncho(d, 936, 34, 26));
  const TL = ${JSON.stringify(tl)}, N = ${trozos.length};
  window.__setT = t => {
    // Zoom lento de 1 a 1,12 en todo el reel (tipo «Ken Burns»): la imagen nunca está quieta.
    $('img').style.transform = 'scale(' + (1 + 0.12 * clamp(t / TL.duracion, 0, 1)) + ')';
    entra($('kick'), t, 0.1, 0.5, 0, -16);
    // El gancho se va cuando entra el nombre de la unidad; los datos ocupan su sitio.
    const g = $('gan'); entra(g, t, 0.25, 0.5, 0, 30); if (t > TL.tTitulo) g.style.opacity = 1 - prog(t, TL.tTitulo, 0.35);
    entra($('tit'), t, TL.tTitulo, 0.55, 0, 40);
    for (let k = 0; k < 3; k++) entra($('dt' + k), t, TL.tDatos[k], 0.45, -80, 0);
    for (let k = 0; k < N; k++) {
      const el = $('s' + k); const ini = TL.tTrozos[k], fin = k < N - 1 ? TL.tTrozos[k + 1] : TL.tCita;
      const p = prog(t, ini, 0.16); el.style.opacity = t >= ini && t < fin ? p : 0; el.style.transform = 'translateY(' + ((1 - p) * 20) + 'px)';
    }
    const pc = prog(t, TL.tCita, 0.5); $('cita').style.opacity = pc; $('cita').style.transform = 'translateY(' + ((1 - pc) * 50) + 'px)';
    if (t > TL.tCita) $('tit').style.opacity = 1 - pc;
    entra($('cta'), t, TL.tCita + 0.8, 0.5, 0, 20);
  };
  window.__setT(0);
</script></body></html>`;
}
