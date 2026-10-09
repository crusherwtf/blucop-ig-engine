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
// modo: 'oficial' | 'trampa' | 'psico'
export function reelPregunta(p, tl, { modo = 'oficial', chip = null, serie = null, tema = null } = {}) {
  const correcta = p.opciones.findIndex(o => o.correcta);
  const nOp = p.opciones.length;
  const cortas = p.opciones.every(o => o.texto.length <= 22);
  const enunciadoHtml = modo === 'trampa' ? marcarTrampa(p.enunciado) : escaparHtml(p.enunciado);
  const tamPregunta = p.enunciado.length > 170 ? 46 : (p.enunciado.length > 110 ? 52 : 58);
  const textoChip = chip ?? (modo === 'psico' ? 'PSICOTÉCNICO · CONTRARRELOJ'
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
  * { margin:0; padding:0; box-sizing:border-box; }
  html,body { width:1080px; height:1920px; overflow:hidden; }
  body { font-family: -apple-system, "SF Pro Display", "Helvetica Neue", "Inter", "Noto Sans", sans-serif; color:#F2F6FF;
    background: linear-gradient(165deg, #060B1C 0%, #0A1430 52%, #070E24 100%); position:relative; }
  .orb { position:absolute; border-radius:50%; filter:blur(70px); will-change:transform; }
  #orb1 { width:760px; height:760px; left:520px; top:-260px; background:radial-gradient(circle, rgba(59,130,246,.40), transparent 65%); }
  #orb2 { width:680px; height:680px; left:-300px; top:1240px; background:radial-gradient(circle, rgba(37,99,235,.32), transparent 65%); }
  .rejilla { position:absolute; inset:0; opacity:.30; background-image: radial-gradient(rgba(148,180,255,.14) 1.4px, transparent 1.4px); background-size: 44px 44px; }
  .col { position:absolute; left:72px; right:72px; top:215px; bottom:330px; display:flex; flex-direction:column; justify-content:center; gap:26px; }
  .anim { opacity:0; will-change:transform, opacity; }
  .chipfila { display:flex; align-items:center; gap:22px; flex-wrap:wrap; }
  .chip { display:inline-block; padding:14px 28px; border-radius:999px; font-size:26px; font-weight:800; letter-spacing:2px; white-space:nowrap;
    background:linear-gradient(90deg,#1D4ED8,#3B82F6); box-shadow:0 8px 32px rgba(59,130,246,.45); }
  .chip.ambar { background:linear-gradient(90deg,#B45309,#F59E0B); box-shadow:0 8px 32px rgba(245,158,11,.4); }
  .chip.verde { background:linear-gradient(90deg,#047857,#10B981); box-shadow:0 8px 32px rgba(16,185,129,.4); }
  .sub { font-size:28px; font-weight:700; color:#8FAEE8; }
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
  .marca { position:absolute; right:72px; top:150px; display:flex; align-items:center; gap:12px; font-size:25px; font-weight:800; color:#AFC6F5; }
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
  </style></head><body>
  <div class="orb" id="orb1"></div><div class="orb" id="orb2"></div><div class="rejilla"></div>
  <div class="col" id="col">
    <div class="chipfila anim" id="chip"><span class="chip ${modo === 'trampa' ? 'ambar' : ''}">${escaparHtml(textoChip)}</span>${subChip ? `<span class="sub">${escaparHtml(subChip)}</span>` : ''}</div>
    <div class="pregunta anim" id="pregunta">${enunciadoHtml}${serieHtml}</div>
    <div class="ops">${opciones}</div>
    <div class="slot">
      <div class="crono anim" id="crono">
        <svg viewBox="0 0 160 160"><circle cx="80" cy="80" r="62" fill="rgba(12,22,48,.85)" stroke="rgba(96,165,250,.22)" stroke-width="10"/>
          <circle id="arco" cx="80" cy="80" r="62" fill="none" stroke="#60A5FA" stroke-width="10" stroke-linecap="round" stroke-dasharray="${C.toFixed(2)}" stroke-dashoffset="0"/></svg>
        <div class="num" id="num">${tl.cronometro}</div>
        <div class="pista">COMENTA TU LETRA 👇</div>
      </div>
      <div class="expl anim" id="expl"><b>POR QUÉ</b>${escaparHtml(explicacion)}</div>
    </div>
  </div>
  <div class="marca anim" id="marca"><img src="${LOGO}"><span>@blucop_app · blucop.es</span></div>
  <div class="final anim" id="final">
    <img src="${LOGO}">
    <h1>¿La has <span>acertado</span>?</h1>
    <div class="cta">Comenta tu letra 👇<br>y mándaselo a quien oposita contigo</div>
    <div class="dato">60.070 preguntas reales, temario y psicos<br>en <strong style="color:#7CB1FF">blucop.es</strong> · link en la bio</div>
    <div class="prueba"><span>🎁</span><span>${ofertaActual().reel}</span></div>
  </div>
  <script>
  const TL = ${JSON.stringify(tl)}; const C = ${C.toFixed(2)}; const CORRECTA = ${correcta}; const N = ${nOp};
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const easeOut = x => 1 - Math.pow(1 - x, 3);
  const prog = (t, ini, dur) => easeOut(clamp((t - ini) / dur, 0, 1));
  const entra = (el, t, ini, dur, dx, dy) => { const p = prog(t, ini, dur); el.style.opacity = p; el.style.transform = 'translate(' + (dx * (1 - p)) + 'px,' + (dy * (1 - p)) + 'px)'; };
  const $ = id => document.getElementById(id);
  window.__setT = function (t) {
    // Fondo vivo: los dos focos de luz derivan muy despacio (movimiento, pero sin estridencias).
    $('orb1').style.transform = 'translate(' + (Math.sin(t * .35) * 70) + 'px,' + (Math.cos(t * .28) * 50) + 'px)';
    $('orb2').style.transform = 'translate(' + (Math.cos(t * .30) * 60) + 'px,' + (Math.sin(t * .24) * 45) + 'px)';
    const salida = 1 - prog(t, TL.tFin, 0.45);          // todo lo del cuerpo se va al final
    const col = $('col'); col.style.opacity = salida; col.style.transform = 'translateY(' + (-(1 - salida) * 40) + 'px)';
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
