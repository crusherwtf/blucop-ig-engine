// Reel ESPECIAL (fuera del calendario): la nota de corte de Escala Básica 2026.
// 1080x1920, 24 fps, con voz (ElevenLabs; edge-tts de respaldo) y música. NO publica nada ni toca el estado de
// Supabase (no usa leerEstado/guardarEstado): esta pieza no consume bancos.
//
//   node generar-nota-corte.mjs            → deja el reel en cola/especial-nota-corte-<fecha>/
//   node publicar.mjs cola/especial-nota-corte-<fecha>      (a mano, cuando toque)
//
// La carpeta NO empieza por la fecha a propósito (igual que los demás especiales): el candado
// de mediodía cuenta como «ya publicado hoy» todo lo que empiece por la fecha.
//
// DATOS VERIFICADOS (no usar otras cifras):
//   · 7,05 = nota del último aspirante convocado a físicas en conocimientos (Acuerdo del
//     Tribunal Calificador de la promoción 43, reunión del 15-10-2026, Portal del Aspirante).
//   · 1,75 aspirantes convocados a físicas por plaza convocada (mismo acuerdo); 2.704 plazas.
//   · Fórmula (BOE): nota = (aciertos − errores/2) · 10 / 100 con 100 preguntas de 3 opciones
//     → una décima = una pregunta acertada (7,05 ≡ 70,5 netos; 6,95 ≡ 69,5).
//   · Examen del 26-09-2026, resuelto en blucop.es/examenes.
// La voz NUNCA lee referencias de normas ni números de BOE (vozSegura lo garantiza además).
import { writeFileSync, rmSync } from 'node:fs';
import path from 'node:path';
import { RAIZ, hoyMadrid, asegurarDir } from './lib/util.mjs';
import { sintetizarSecuencia, duracionAudio, capturarFotogramas, montarReel, audio } from './lib/reel.mjs';
import { CSS_BASE, CSS_CHIP, CSS_MARCA_FINAL, JS_UTIL, htmlMarca, htmlFinal } from './plantillas-reel.mjs';
import { CTAS, ctaFundadores } from './copys.mjs';

const fecha = process.argv[2] ?? hoyMadrid();
const dir = asegurarDir(path.join(RAIZ, 'cola', `especial-nota-corte-${fecha}`));

// ── Locución (cada clip es un plano; los números, en letra para que la voz los diga bien) ──
const LOCUCION = {
  uno: 'Siete con cero cinco. Ya está la nota de corte.',
  dosA: 'Por encima: enhorabuena, ahora tocan las físicas.',
  dosB: 'Por debajo: quédate un segundo.',
  tresA: 'En este examen cada décima es una pregunta. Una.',
  tresB: 'Un seis noventa y cinco se quedó a una pregunta de pasar.',
  cuatroA: 'Esa pregunta ya sabes cuál es: la que fallaste.',
  cuatroB: 'El examen del veintiséis de septiembre, resuelto pregunta a pregunta, en BluCop.',
  cinco: 'Y un banco que te dice en qué temas fallas antes de que lo haga el tribunal.',
  seis: 'La nota de corte no te define. Lo que hagas hasta la próxima, sí. BluCop.',
};
// Duración de respaldo (s) si no hay voz (edge-tts a veces da 403): el reel sale mudo y más corto.
const NOMINAL = { uno: 2.6, dosA: 3.4, dosB: 2.4, tresA: 2.8, tresB: 4.0, cuatroA: 3.0, cuatroB: 4.8, cinco: 4.6, seis: 4.2 };

const claves = Object.keys(LOCUCION);
const ficheros = {};
// +20 %: un punto más rápido que los reels del calendario para que la pieza quede en ~40 s.
// Una sola toma para todo el guion (la entonación encadena de un plano al siguiente).
sintetizarSecuencia(claves.map(k => LOCUCION[k]), claves.map(k => path.join(dir, `voz-${k}.mp3`)), { rate: '+20%' })
  .forEach((f, i) => { ficheros[claves[i]] = f; });
const conVoz = claves.every(k => ficheros[k]);
const D = Object.fromEntries(claves.map(k => [k, conVoz ? duracionAudio(ficheros[k]) : NOMINAL[k]]));
if (!conVoz) console.error('Aviso: no hay voz completa; el reel sale sin voz (con_voz:false).');
if (!conVoz) for (const k of claves) rmSync(path.join(dir, `voz-${k}.mp3`), { force: true });   // restos vacíos del 403

// ── Línea de tiempo (se ajusta a la duración real de cada audio) ───────────
const tl = {};
tl.tChip = 0.15; tl.tNum = 0.35;
tl.v1 = 0.75;
tl.end1 = Math.max(3.4, tl.v1 + D.uno + 0.3);
// 2 · por encima / por debajo
tl.s2 = tl.end1 + 0.1;
tl.rowA = tl.s2 + 0.15; tl.vA2 = tl.s2 + 0.35;
tl.rowB = tl.vA2 + D.dosA + 0.15; tl.vB2 = tl.rowB + 0.1;
tl.end2 = tl.vB2 + D.dosB + 0.25;
// 3 · una décima = una pregunta
tl.s3 = tl.end2 + 0.1;
tl.head3 = tl.s3 + 0.15; tl.vA3 = tl.s3 + 0.35;
tl.card1 = tl.vA3 + 1.2;
tl.vB3 = tl.vA3 + D.tresA + 0.15;
tl.card2 = tl.vB3 + 0.05;
tl.pill = tl.vB3 + D.tresB * 0.6;
tl.end3 = tl.vB3 + D.tresB + 0.3;
// 4 · la que fallaste / examen resuelto
tl.s4 = tl.end3 + 0.1;
tl.blqA = tl.s4 + 0.15; tl.vA4 = tl.s4 + 0.35;
tl.blqB = tl.vA4 + D.cuatroA + 0.15; tl.vB4 = tl.blqB + 0.1;
tl.end4 = tl.vB4 + D.cuatroB + 0.3;
// 5 · BluCop te dice dónde fallas
tl.s5 = tl.end4 + 0.1;
tl.l1 = tl.s5 + 0.15; tl.v5 = tl.s5 + 0.35;
tl.l2 = tl.v5 + D.cinco * 0.5;
tl.end5 = tl.v5 + D.cinco + 0.3;
// 6 · cierre
tl.tFin = tl.end5;
tl.v6 = tl.tFin + 0.5;
tl.duracion = Math.round((tl.v6 + D.seis + 1.7) * 100) / 100;
tl.portada = 1.5;

// ── HTML ───────────────────────────────────────────────────────────────────
const html = `<!doctype html><html><head><meta charset="utf-8"><style>
${CSS_BASE}
${CSS_CHIP}${CSS_MARCA_FINAL}
  .final h1 { font-size:94px; line-height:1.04; }
  #cuerpo { position:absolute; inset:0; will-change:transform, opacity; }
  .esc { position:absolute; left:72px; right:72px; top:215px; bottom:340px; display:none; flex-direction:column; justify-content:center; align-items:center; gap:30px; text-align:center; }
  .blq { position:absolute; inset:0; display:flex; flex-direction:column; justify-content:center; align-items:center; gap:30px; }
  .chipfila { align-self:flex-start; }
  #flash { position:absolute; left:50%; top:760px; width:1100px; height:1100px; margin:-550px 0 0 -550px; border-radius:50%;
    background:radial-gradient(circle, rgba(147,197,253,.55), transparent 62%); opacity:0; pointer-events:none; }
  /* 1 */
  #cifra { white-space:nowrap; font-size:400px; font-weight:900; letter-spacing:-10px; line-height:1; font-variant-numeric:tabular-nums; font-feature-settings:"tnum";
    color:#F2F6FF; text-shadow:0 0 80px rgba(59,130,246,.65), 0 10px 40px rgba(0,0,0,.4); }
  .acuerdo { font-size:40px; font-weight:800; color:#BCD3FF; }
  .ultimo { font-size:30px; font-weight:700; color:#8FAEE8; }
  /* 2 */
  .fila { width:100%; text-align:left; padding:40px 46px 44px; border-radius:30px; border-left:12px solid; }
  .fila .et { font-size:34px; font-weight:800; letter-spacing:2.5px; text-transform:uppercase; margin-bottom:14px; }
  .fila .tx { font-size:78px; font-weight:900; letter-spacing:-1.8px; line-height:1.06; }
  .fila.verde { background:linear-gradient(90deg,rgba(4,120,87,.55),rgba(16,185,129,.22)); border-color:#10B981; box-shadow:0 14px 50px rgba(16,185,129,.28); }
  .fila.verde .et { color:#6EE7B7; }
  .fila.ambar { background:linear-gradient(90deg,rgba(180,83,9,.50),rgba(245,158,11,.18)); border-color:#F59E0B; box-shadow:0 14px 50px rgba(245,158,11,.26); }
  .fila.ambar .et { color:#FCD34D; }
  /* 3 */
  .titulo { font-size:116px; font-weight:900; letter-spacing:-3.5px; line-height:1.0; }
  .titulo span { color:#60A5FA; }
  .vs { width:100%; display:flex; flex-direction:column; align-items:center; gap:16px; margin-top:18px; }
  .nota { width:100%; display:flex; align-items:center; justify-content:space-between; gap:20px; padding:22px 44px; border-radius:28px;
    background:rgba(12,22,48,.84); border:2px solid rgba(96,165,250,.45); }
  .nota .v { font-size:130px; font-weight:900; letter-spacing:-4px; line-height:1; font-variant-numeric:tabular-nums; }
  .nota .e { font-size:30px; font-weight:800; letter-spacing:2px; text-align:right; color:#93C5FD; line-height:1.25; }
  .nota.b { border-color:rgba(245,158,11,.7); background:rgba(120,53,15,.35); }
  .nota.b .e { color:#FCD34D; }
  .pill { padding:16px 44px; border-radius:999px; font-size:50px; font-weight:900; letter-spacing:1px; color:#1a1200;
    background:linear-gradient(90deg,#F59E0B,#FBBF24); box-shadow:0 8px 36px rgba(245,158,11,.5); }
  /* 4 */
  .peque { font-size:58px; font-weight:800; color:#BCD3FF; line-height:1.15; letter-spacing:-1px; }
  .grande { font-size:150px; font-weight:900; color:#60A5FA; line-height:1.0; letter-spacing:-4px; text-shadow:0 0 70px rgba(59,130,246,.5); }
  .exa { font-size:86px; font-weight:900; letter-spacing:-2.5px; line-height:1.08; }
  .exa span { color:#60A5FA; }
  .chip.grande2 { font-size:46px; padding:22px 48px; letter-spacing:1px; }
  /* 5 */
  .l1 { font-size:88px; font-weight:900; letter-spacing:-2.5px; line-height:1.08; }
  .l2 { font-size:80px; font-weight:900; letter-spacing:-2.2px; line-height:1.08; padding:34px 44px; border-radius:30px;
    background:linear-gradient(160deg,rgba(30,64,175,.6),rgba(12,22,48,.9)); border:3px solid rgba(96,165,250,.7); box-shadow:0 20px 60px rgba(37,99,235,.35); }
  .l2 span { color:#93C5FD; }
  </style></head><body>
  <div class="orb" id="orb1"></div><div class="orb" id="orb2"></div><div class="rejilla"></div>
  <div id="flash"></div>
  <div id="cuerpo">
    <div class="esc" id="e1">
      <div class="chipfila anim" id="chip"><span class="chip">NOTA DE CORTE · ESCALA BÁSICA 2026</span></div>
      <div id="cifra" class="anim"><span id="cn">7,05</span></div>
      <div class="acuerdo anim" id="acuerdo">Acuerdo del Tribunal · 15 de octubre</div>
      <div class="ultimo anim" id="ultimo">Último aspirante convocado a físicas</div>
    </div>
    <div class="esc" id="e2">
      <div class="fila verde anim" id="rowA"><div class="et">¿Por encima?</div><div class="tx">Enhorabuena.<br>Ahora, físicas.</div></div>
      <div class="fila ambar anim" id="rowB"><div class="et">¿Por debajo?</div><div class="tx">Quédate un segundo.</div></div>
    </div>
    <div class="esc" id="e3">
      <div class="titulo anim" id="head3">Una décima =<br><span>UNA</span> pregunta.</div>
      <div class="vs">
        <div class="nota anim" id="card1"><div class="v">7,05</div><div class="e">ÚLTIMO<br>CONVOCADO</div></div>
        <div class="pill anim" id="pill">1 pregunta</div>
        <div class="nota b anim" id="card2"><div class="v">6,95</div><div class="e">A UNA<br>PREGUNTA</div></div>
      </div>
    </div>
    <div class="esc" id="e4">
      <div class="blq" id="blqA">
        <div class="peque anim" id="peqA">Y esa pregunta ya sabes cuál es:</div>
        <div class="grande anim" id="granA">la que fallaste.</div>
      </div>
      <div class="blq" id="blqB">
        <div class="exa anim" id="exaB">El examen del <span>26-S</span>, resuelto pregunta a pregunta.</div>
        <div class="anim" id="chipB"><span class="chip grande2">blucop.es/examenes</span></div>
      </div>
    </div>
    <div class="esc" id="e5">
      <div class="l1 anim" id="l1">BluCop te dice en qué temas fallas…</div>
      <div class="l2 anim" id="l2">antes de que lo haga <span>el tribunal.</span></div>
    </div>
  </div>
  ${htmlMarca()}
  ${htmlFinal({ titular: 'La nota de corte<br>no te <span>define</span>', cta: 'Lo que hagas hasta la próxima, <strong style="color:#FBBF24">sí</strong>.' })}
  <script>
  ${JS_UTIL}
  const TL = ${JSON.stringify(tl)};
  const ESC = [['e1', 0, TL.end1], ['e2', TL.s2, TL.end2], ['e3', TL.s3, TL.end3], ['e4', TL.s4, TL.end4], ['e5', TL.s5, TL.end5]];
  let listo = false;
  function preparar() { ajustarAncho($('cn'), 920, 400, 200); listo = true; }
  window.__setT = function (t) {
    if (!listo) preparar();
    orbes(t);
    const salida = salidaFin(t, TL.tFin);
    const cuerpo = $('cuerpo'); cuerpo.style.opacity = salida; cuerpo.style.transform = 'translateY(' + (-(1 - salida) * 40) + 'px)';
    // Cada escena: visible entre su inicio y su fin (con salida suave de 0,3 s al terminar).
    for (const [id, ini, fin] of ESC) {
      const el = $(id); const visible = t >= ini - 0.01 && t <= fin + 0.35;
      el.style.display = visible ? 'flex' : 'none';
      el.style.opacity = visible ? 1 - prog(t, fin, 0.3) : 0;
    }
    // 1 · número con golpe (entra grande y se asienta, sin rebote) + destello
    entra($('chip'), t, TL.tChip, 0.55, -70, 0);
    const pn = clamp((t - TL.tNum) / 0.28, 0, 1), en = easeOut(pn);
    const cif = $('cifra'); cif.style.opacity = clamp((t - TL.tNum) / 0.08, 0, 1);
    cif.style.transform = 'scale(' + (1 + 0.55 * (1 - en)) + ')';
    const fl = t >= TL.tNum ? Math.max(0, 1 - (t - TL.tNum) / 0.5) : 0; $('flash').style.opacity = fl * 0.55;
    entra($('acuerdo'), t, TL.tNum + 0.5, 0.55, 0, 30);
    entra($('ultimo'), t, TL.tNum + 0.75, 0.55, 0, 30);
    // 2
    entra($('rowA'), t, TL.rowA, 0.55, -90, 0);
    entra($('rowB'), t, TL.rowB, 0.55, -90, 0);
    // 3
    entra($('head3'), t, TL.head3, 0.6, 0, 50);
    entra($('card1'), t, TL.card1, 0.5, 0, 40);
    entra($('card2'), t, TL.card2, 0.5, 0, 40);
    entra($('pill'), t, TL.pill, 0.4, 0, 20);
    // 4 · el plano A se va cuando entra el B
    const sa = 1 - prog(t, TL.blqB - 0.05, 0.3);
    $('blqA').style.display = t < TL.blqB + 0.3 ? 'flex' : 'none';
    entra($('peqA'), t, TL.blqA, 0.55, 0, 40); entra($('granA'), t, TL.blqA + 0.2, 0.6, 0, 50);
    $('blqA').style.opacity = sa;
    $('blqB').style.display = t >= TL.blqB - 0.02 ? 'flex' : 'none';
    entra($('exaB'), t, TL.blqB, 0.6, 0, 50); entra($('chipB'), t, TL.blqB + 0.45, 0.5, 0, 30);
    // 5
    entra($('l1'), t, TL.l1, 0.6, -60, 0); entra($('l2'), t, TL.l2, 0.6, 0, 50);
    $('marca').style.opacity = prog(t, 0.2, 0.6) * salida;
    pantallaFinal(t, TL.tFin);
  };
  window.__setT(0);
  </script></body></html>`;

const frames = await capturarFotogramas(html, { duracion: tl.duracion, fps: 24, dir });

const pistas = [
  { fichero: audio('boom.mp3'), t: tl.tNum, volumen: 0.8 },
  { fichero: audio('whoosh.mp3'), t: Math.max(0, tl.rowA - 0.1), volumen: 0.45 },
  { fichero: audio('pop.mp3'), t: tl.rowA + 0.1, volumen: 0.8 },
  { fichero: audio('pop.mp3'), t: tl.rowB + 0.1, volumen: 0.8 },
  { fichero: audio('whoosh.mp3'), t: Math.max(0, tl.head3 - 0.1), volumen: 0.45 },
  // tics suaves de cronómetro al enfrentar las dos notas
  { fichero: audio('tap.mp3'), t: tl.card1, volumen: 0.4 },
  { fichero: audio('tap.mp3'), t: tl.card2, volumen: 0.4 },
  { fichero: audio('pop.mp3'), t: tl.pill, volumen: 0.85 },
  { fichero: audio('whoosh.mp3'), t: Math.max(0, tl.blqA - 0.1), volumen: 0.45 },
  { fichero: audio('pop.mp3'), t: tl.blqB + 0.45, volumen: 0.8 },
  { fichero: audio('whoosh.mp3'), t: Math.max(0, tl.l1 - 0.1), volumen: 0.4 },
  { fichero: audio('correct_answer.mp3'), t: tl.l2, volumen: 0.5 },
  { fichero: audio('riser.mp3'), t: Math.max(0, tl.tFin - 1.4), volumen: 0.5 },
  { fichero: audio('boom.mp3'), t: tl.tFin + 0.2, volumen: 0.45 },
];
const tVoces = { uno: tl.v1, dosA: tl.vA2, dosB: tl.vB2, tresA: tl.vA3, tresB: tl.vB3, cuatroA: tl.vA4, cuatroB: tl.vB4, cinco: tl.v5, seis: tl.v6 };
if (conVoz) for (const k of claves) pistas.push({ fichero: ficheros[k], t: tVoces[k], volumen: 1 });
// Música: el golpe de «Tap into Tomorrow» está a los 16,36 s del fichero → cae con el boom del 7,05.
const musica = { fichero: audio('musica-tap.mp3'), desde: 16.0, volumen: 0.15 };
montarReel({ dirFrames: frames, fps: 24, duracion: tl.duracion, salida: path.join(dir, 'reel.mp4'), musica, pistas,
  vozRango: conVoz ? [tl.v1, tl.v6 + D.seis] : null });

// ── Caption (mismo esqueleto que los demás reels) ──────────────────────────
// gancho ≤45 car. · contexto · pregunta + CTA guardar/enviar · CTA producto + oferta vigente · hashtags
const nPreguntas = (CTAS[0].match(/[\d.]+(?= preguntas)/) ?? ['60.070'])[0];
const gancho = '7,05. Y ahora, ¿qué?';
if (gancho.length > 45) throw new Error('Gancho de más de 45 caracteres');
const caption = [
  gancho,
  'La nota de corte de Escala Básica 2026 ya es oficial: 7,05 (acuerdo del Tribunal del 15 de octubre, 1,75 aspirantes por plaza). En este examen una décima es una pregunta: un 6,95 se quedó a UNA pregunta.',
  [
    '💬 ¿Por cuánto te has quedado? Cuéntalo, que aquí nadie se ríe de nadie.',
    '📤 Mándaselo a quien esté hoy hundido. 🔖 Guárdalo para el día que te entre la pereza.',
  ].join('\n'),
  [
    `📲 El examen del 26-S resuelto pregunta a pregunta + ${nPreguntas} preguntas que te dicen dónde fallas, en BluCop → link en bio`,
    ctaFundadores(null),
    '',
    '#oposicionespolicianacional #policianacional #notadecorte #opositores #escalabasica',
  ].join('\n'),
].join('\n\n');

writeFileSync(path.join(dir, 'caption.txt'), caption);
writeFileSync(path.join(dir, 'meta.json'), JSON.stringify({
  fecha, tipo: 'nota_corte', formato: 'reel', video: 'reel.mp4',
  duracion: Math.round(tl.duracion * 10) / 10,
  // Portada: el 7,05 ya asentado en pantalla.
  portada_ms: Math.round(tl.portada * 1000),
  con_voz: conVoz, caption,
}, null, 2));
console.log(`OK: ${dir}`);
console.log(`Duración: ${tl.duracion.toFixed(1)} s · con_voz: ${conVoz}`);
