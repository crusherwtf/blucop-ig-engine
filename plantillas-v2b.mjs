// Plantillas v2, segunda tanda (dic-2026): el resto de formatos con las reglas de plantillas-v2.mjs
// (gancho a pantalla completa en el fotograma 0, letra enorme, color pleno, unos 10 s, sin voz).
// El CONTENIDO no cambia: sale de los mismos bancos ya validados (preguntas oficiales, duelos.mjs,
// conceptos.json, que-es.json, dentro.json). Aquí no se redacta nada: solo se pinta.
import { escaparHtml } from './lib/util.mjs';
import { COLORES, CSS_V2, JS_V2, LOGO, blu, resaltar } from './plantillas-v2.mjs';

const MORADO = '#7C5CFF', TURQUESA = '#0EA5A3';
const mayus1 = x => x.charAt(0).toUpperCase() + x.slice(1);
const entre = (x, a, b) => Math.max(a, Math.min(b, x));

const CSS_X = `
  .ref { position:absolute; left:0; right:0; text-align:center; font-size:34px; font-weight:600; opacity:0; }
  .ref span { display:inline-block; padding:14px 28px; border-radius:999px; background:rgba(11,15,26,.9); }
  #pista { position:absolute; left:0; right:0; top:1432px; text-align:center; font-size:42px; opacity:0; }
  #pista b { color:${COLORES.amarillo}; }
  .pie { top:1420px; }
  #cuenta { position:absolute; width:150px; height:150px; border-radius:50%; background:${COLORES.noche}; color:${COLORES.amarillo};
    display:flex; align-items:center; justify-content:center; font-size:100px; border:8px solid #fff; opacity:0; }
`;
const JS_X = `
  const encoge = (el, max, min) => { for (let s = max; s >= min; s -= 2) { el.style.fontSize = s + 'px'; if (el.scrollHeight <= el.clientHeight + 1 && el.scrollWidth <= el.clientWidth + 1) break; } };
  const VERDE = '${COLORES.verde}', ROJO = '${COLORES.rojo}', NOCHE = '${COLORES.noche}', AMARILLO = '${COLORES.amarillo}';
`;
const pagina = (css, cuerpo, js) => `<!doctype html><html><head><meta charset="utf-8"><style>${CSS_V2}${CSS_X}${css}</style></head><body>${cuerpo}<script>${JS_V2}${JS_X}
// Se mide dos veces: al cargar y cuando la letra ya está lista (si no, se mide con otra letra y los textos no encajan).
function __montar() {${js}}
__montar(); document.fonts.ready.then(__montar);</script></body></html>`;
const MARCA = `<div class="marca"><img src="${LOGO}">@blucop_app</div>`;
const FONDO = (a = 520, b = 1340) => `<div id="fondo"><div class="rayo" style="top:${a}px"></div><div class="rayo" style="top:${b}px"></div><div id="onda"></div></div>`;

// ═════════════════════════════════════════════════════════════════════════
// PREGUNTA DE EXAMEN — sirve para la oficial, la de trampa, el psicotécnico y «¿qué es?».
// La pregunta y las opciones están desde el principio, una barra se agota, la buena sube arriba
// en verde y las demás salen volando. p = { enunciado, opciones:[{texto, correcta}] }
// ═════════════════════════════════════════════════════════════════════════
export function lineaDeTiempoTest(p, { extra = null } = {}) {
  const letras = p.enunciado.length + p.opciones.reduce((s, o) => s + o.texto.length, 0);
  const tRev = 0.4 + entre(2.4 + letras / 42, 4.2, 7.6);
  const tPie = tRev + (extra ? entre(2.2 + extra.length / 60, 2.6, 4.8) : 2.3);
  return { tOps: 0.35, pasoOp: 0.13, tRev, tPie, duracion: Math.round((tPie + 1.9) * 10) / 10, tPortada: 1.3 };
}

export function reelTest(p, tl, { chip = 'EXAMEN OFICIAL', fondo = COLORES.azul, clave = null, imagen = null, pista = null, extra = null, serie = null } = {}) {
  const n = p.opciones.length, ok = p.opciones.findIndex(o => o.correcta);
  const opsTop = imagen ? 965 : 820, fin = 1385, hueco = n === 3 ? 24 : 16;
  const alto = Math.floor((fin - opsTop - hueco * (n - 1)) / n);
  const resTop = opsTop + alto + 30;
  return pagina(`
  body { background:${fondo}; }
  #onda { background:${COLORES.verde}; top:${opsTop + alto / 2}px; }
  #q { top:${imagen ? 742 : 370}px; height:${imagen ? 116 : 420}px; ${imagen ? 'justify-content:center; text-align:center;' : ''} }
  #foto { position:absolute; left:64px; right:64px; top:352px; height:376px; border-radius:40px; background:#fff; overflow:hidden; box-shadow:0 16px 0 rgba(0,0,0,.2);
    display:flex; align-items:center; justify-content:center; }
  #foto img { max-width:100%; max-height:100%; object-fit:contain; }
  #sub { position:absolute; left:64px; right:64px; top:862px; height:88px; font-size:34px; font-weight:600; line-height:1.15; text-align:center; display:flex;
    align-items:center; justify-content:center; opacity:.95; }
  .op { position:absolute; left:64px; right:64px; height:${alto}px; border-radius:34px; background:#fff; color:${COLORES.noche}; display:flex; align-items:center;
    gap:24px; padding:0 30px 0 22px; box-shadow:0 12px 0 rgba(0,0,0,.2); opacity:0; }
  .op small { flex:none; width:${alto > 120 ? 78 : 60}px; height:${alto > 120 ? 78 : 60}px; border-radius:50%; background:${COLORES.noche}; color:#fff;
    font-size:${alto > 120 ? 40 : 32}px; display:flex; align-items:center; justify-content:center; }
  .op .tx { flex:1; height:${alto - 16}px; display:flex; align-items:center; font-size:48px; line-height:1.08; }
  #barra { position:absolute; left:64px; right:64px; top:1402px; height:14px; border-radius:7px; background:rgba(255,255,255,.25); overflow:hidden; }
  #bi { display:block; height:100%; width:100%; background:${COLORES.amarillo}; }
  #res { position:absolute; left:64px; right:64px; top:${resTop}px; height:${1400 - resTop}px; display:flex; flex-direction:column; align-items:center;
    justify-content:${extra ? 'center' : 'flex-start'}; text-align:center; opacity:0; }
  #res .big { font-size:104px; letter-spacing:-3px; color:${COLORES.amarillo}; text-shadow:0 6px 0 rgba(0,0,0,.16); }
  #res .ex { width:100%; height:100%; display:flex; align-items:center; justify-content:center; font-size:52px; font-weight:600; line-height:1.16; }
  #blu1 { left:410px; top:1500px; width:260px; } #blu2 { left:420px; top:${resTop + 122}px; width:240px; opacity:0; }
`, `
  ${FONDO()}
  <div class="chip" id="chip">${escaparHtml(chip)}</div>${MARCA}
  ${imagen ? `<div id="foto"><img src="${imagen}"></div>` : ''}
  <div id="q"><div>${resaltar(p.enunciado, clave)}${serie ? `<br><b>${escaparHtml(serie.join('  ·  '))}</b>` : ''}</div></div>
  ${pista ? `<div id="sub"><div>${escaparHtml(pista)}</div></div>` : ''}
  ${p.opciones.map((o, i) => `<div class="op" id="o${i}" style="top:${opsTop + i * (alto + hueco)}px"><small>${'ABCD'[i]}</small><div class="tx"><div>${escaparHtml(o.texto)}</div></div></div>`).join('')}
  <div id="barra"><i id="bi"></i></div>
  <div id="pista"></div>
  <div id="res">${extra ? `<div class="ex"><div>${escaparHtml(extra)}</div></div>` : '<div class="big">¿ACERTASTE?</div>'}</div>
  <img class="blu" id="blu1" src="${blu('pensando')}">${extra ? '' : `<img class="blu" id="blu2" src="${blu('ok')}">`}
  <div class="pie" id="pie"><span>${extra ? 'Más como esta en' : 'Comenta tu letra. Más en'} <b style="color:${COLORES.amarillo}">@blucop_app</b></span></div>
`, `
  const TL = ${JSON.stringify(tl)}, N = ${n}, OK = ${ok}, PASO = ${alto + hueco}, LETRAS = '${n === 3 ? 'A, B o C' : 'A, B, C o D'}';
  ajustar($('q'), ${imagen ? 76 : 104}, ${imagen ? 36 : 40});
  for (let i = 0; i < N; i++) ajustar($('o' + i).querySelector('.tx'), 62, 22);
  { const e = document.querySelector('#res .ex'); if (e) ajustar(e, 56, 26); const s = $('sub'); if (s) ajustar(s, 36, 22); }
  window.__setT = t => {
    const rev = t >= TL.tRev, kRev = p(t, TL.tRev, 0.45);
    const tx = temblor(t, TL.tRev, 0.5, 14);
    document.body.style.transform = 'translate(' + tx + 'px,' + (tx * 0.4) + 'px)';
    golpe($('q'), t, 0, 0.32); golpe($('chip'), t, 0.05, 0.3);
    for (let i = 0; i < N; i++) {
      const el = $('o' + i); salta(el, t, TL.tOps + i * TL.pasoOp, 0.4, 90);
      el.style.background = rev && i === OK ? VERDE : '#fff'; el.style.color = rev && i === OK ? '#fff' : NOCHE;
      if (rev && i === OK) el.style.transform = 'translateY(' + (-i * PASO * out3(kRev)) + 'px) scale(' + (1 + 0.05 * Math.sin(kRev * Math.PI)) + ')';
      else if (rev) { el.style.opacity = 1 - kRev; el.style.transform = 'translateX(' + (kRev * (i % 2 ? 900 : -900)) + 'px) rotate(' + (kRev * (i % 2 ? 10 : -10)) + 'deg)'; }
      else if (t > TL.tRev - 3) el.style.transform += ' rotate(' + (Math.sin(t * 9 + i * 2) * 0.7) + 'deg)';
    }
    $('bi').style.width = ((1 - p(t, 0.9, TL.tRev - 0.9)) * 100) + '%'; $('bi').style.background = t > TL.tRev - 3 ? ROJO : AMARILLO;
    $('barra').style.opacity = rev ? 0 : 1;
    const seg = Math.ceil(TL.tRev - t);
    $('pista').innerHTML = (!rev && seg <= 3 ? '<b>⏱ ' + seg + '</b> · ' : '') + 'Comenta ' + LETRAS + ' 👇';
    $('pista').style.opacity = rev ? 0 : p(t, TL.tOps + 0.6, 0.3);
    $('onda').style.transform = 'scale(' + (out3(kRev) * 46) + ')'; $('onda').style.opacity = 0.4 * (1 - p(t, TL.tRev + 0.2, 0.6));
    salta($('res'), t, TL.tRev + 0.35, 0.4, 60);
    $('blu1').style.transform = 'translateY(' + (Math.sin(t * 5) * 10) + 'px)'; $('blu1').style.opacity = rev ? 0 : 1;
    if ($('blu2')) salta($('blu2'), t, TL.tRev + 0.55, 0.45, 160);
    salta($('pie'), t, TL.tPie, 0.4, 40);
  };
`);
}

// ═════════════════════════════════════════════════════════════════════════
// «¿VERDADERO O FALSO?» — la pregunta arriba, la cifra propuesta gigante en una losa amarilla,
// dos botones, cuenta atrás y veredicto a pantalla completa con la respuesta buena.
// ═════════════════════════════════════════════════════════════════════════
export function lineaDeTiempoVF(p) {
  const tCuenta = 0.4 + entre(1.2 + p.enunciado.length / 38, 2.0, 4.4), paso = 0.85;
  const tRev = tCuenta + paso * 3;
  return { tBotones: 0.35, tCuenta, paso, tRev, tRazon: tRev + 0.65, tRef: tRev + 1.15, tPie: tRev + 3.4, duracion: Math.round((tRev + 5.2) * 10) / 10, tPortada: 0.9 };
}

export function reelVF(p, tl, { heroe, esVerdadero, correctaTxt, ref = '' } = {}) {
  const color = esVerdadero ? COLORES.verde : COLORES.rojo;
  return pagina(`
  #onda { background:${color}; }
  #q { top:358px; height:300px; }
  #tag { position:absolute; left:64px; top:676px; padding:10px 22px; border-radius:14px; background:${COLORES.noche}; color:#fff; font-size:30px; letter-spacing:1px; }
  #losa { position:absolute; left:64px; right:64px; top:742px; height:214px; border-radius:40px; background:${COLORES.amarillo}; color:${COLORES.noche}; display:flex;
    align-items:center; justify-content:center; box-shadow:0 16px 0 rgba(0,0,0,.22); overflow:hidden; }
  #he { font-size:170px; letter-spacing:-6px; white-space:nowrap; }
  .bot { position:absolute; top:1010px; width:460px; height:196px; border-radius:44px; background:#fff; color:${COLORES.noche}; display:flex; align-items:center;
    justify-content:center; font-size:66px; letter-spacing:-2px; box-shadow:0 16px 0 rgba(0,0,0,.22); opacity:0; }
  #bv { left:64px; } #bf { right:64px; }
  #cuenta { left:465px; top:1238px; }
  #pista { top:1410px; }
  #vered { position:absolute; left:40px; right:40px; top:985px; height:230px; display:flex; align-items:center; justify-content:center; font-size:200px;
    letter-spacing:-7px; opacity:0; text-shadow:0 10px 0 rgba(0,0,0,.18); white-space:nowrap; }
  #razon { position:absolute; left:64px; right:64px; top:1226px; text-align:center; font-size:76px; line-height:1.12; letter-spacing:-1px; opacity:0; }
  #razon small { display:block; font-size:30px; font-weight:600; letter-spacing:2px; opacity:.9; margin-bottom:8px; }
  #blu1 { left:410px; top:1520px; width:260px; } #blu2 { left:400px; top:1570px; width:280px; opacity:0; }
`, `
  ${FONDO()}
  <div class="chip" id="chip">¿VERDADERO O FALSO?</div>${MARCA}
  <div id="q"><div>${escaparHtml(p.enunciado)}</div></div>
  <div id="tag">¿LA RESPUESTA ES…?</div>
  <div id="losa"><div id="he">${escaparHtml(heroe)}</div></div>
  <div class="bot" id="bv">VERDADERO</div><div class="bot" id="bf">FALSO</div>
  <div id="cuenta">3</div>
  <div id="pista">Comenta <b>V</b> o <b>F</b> antes de que acabe 👇</div>
  <div id="vered">${esVerdadero ? 'VERDADERO' : 'FALSO'}</div>
  <div id="razon"><small>LA RESPUESTA CORRECTA</small>${escaparHtml(correctaTxt)}</div>
  <div class="ref" id="ref"><span>📖 ${escaparHtml(ref)}</span></div>
  <img class="blu" id="blu1" src="${blu('pensando')}"><img class="blu" id="blu2" src="${blu('ok')}">
  <div class="pie" id="pie"><span>¿Acertaste? Otro mañana en <b style="color:${COLORES.amarillo}">@blucop_app</b></span></div>
`, `
  const TL = ${JSON.stringify(tl)}, VERDAD = ${!!esVerdadero}, CON_REF = ${ref ? 'true' : 'false'};
  ajustar($('q'), 86, 40);
  { const h = $('he'); for (let s = 170; s >= 56; s -= 6) { h.style.fontSize = s + 'px'; h.style.letterSpacing = (-s / 28) + 'px'; if (h.scrollWidth <= 880) break; } }
  { const r = $('razon'); for (let s = 76; s >= 38; s -= 2) { r.style.fontSize = s + 'px'; if (r.offsetHeight <= 190) break; }
    const y = r.offsetTop + r.offsetHeight + 24; $('ref').style.top = y + 'px'; $('pie').style.top = y + 'px'; }
  window.__setT = t => {
    const rev = t >= TL.tRev, kRev = p(t, TL.tRev, 0.42);
    const tx = temblor(t, TL.tRev, 0.5, 16);
    document.body.style.transform = 'translate(' + tx + 'px,' + (tx * 0.4) + 'px)';
    golpe($('q'), t, 0, 0.32); golpe($('chip'), t, 0.05, 0.3);
    $('onda').style.transform = 'scale(' + (out3(kRev) * 260) + ')';
    const l = $('losa'); l.style.transform = 'rotate(-2deg) scale(' + (1.12 - 0.12 * rebote(p(t, 0.08, 0.4))) + ')';
    $('he').style.textDecoration = rev && !VERDAD ? 'line-through' : 'none'; l.style.opacity = rev && !VERDAD ? 1 - 0.45 * kRev : 1;
    $('tag').style.opacity = rev ? 0 : 1;
    for (const [id, i] of [['bv', 0], ['bf', 1]]) {
      const el = $(id); salta(el, t, TL.tBotones + i * 0.12, 0.4, 120);
      if (rev) { el.style.opacity = 1 - kRev; el.style.transform = 'translateY(' + (kRev * 500) + 'px) rotate(' + (kRev * (i ? 18 : -18)) + 'deg)'; }
      else if (t > TL.tCuenta) el.style.transform += ' rotate(' + (Math.sin(t * 9 + i * 3) * 1.4) + 'deg)';
    }
    const n = Math.floor((t - TL.tCuenta) / TL.paso), enCuenta = t >= TL.tCuenta && !rev;
    const c = $('cuenta'); c.style.opacity = enCuenta ? 1 : 0;
    if (enCuenta) { c.textContent = String(3 - clamp(n, 0, 2)); c.style.transform = 'scale(' + (1.5 - 0.5 * rebote(p(t, TL.tCuenta + clamp(n, 0, 2) * TL.paso, 0.25))) + ')'; }
    $('pista').style.opacity = rev ? 0 : p(t, TL.tBotones + 0.5, 0.3);
    const v = $('vered'); v.style.opacity = rev ? 1 : 0; v.style.transform = 'scale(' + (rev ? 2.2 - 1.2 * rebote(p(t, TL.tRev, 0.4)) : 1) + ') rotate(-3deg)';
    salta($('razon'), t, TL.tRazon, 0.4, 60);
    if (CON_REF) salta($('ref'), t, TL.tRef, 0.4, 40);
    $('blu1').style.transform = 'translateY(' + (Math.sin(t * 5) * 10) + 'px)'; $('blu1').style.opacity = rev ? 0 : 1;
    salta($('blu2'), t, TL.tRev + 0.3, 0.45, 200);
    $('pie').style.opacity = 0;
    if (t >= TL.tPie) { $('ref').style.opacity = CON_REF ? 1 - p(t, TL.tPie, 0.3) : 0; salta($('pie'), t, TL.tPie + 0.15, 0.4, 40); }
  };
  { const v = $('vered'); for (let s = 200; s >= 110; s -= 10) { v.style.fontSize = s + 'px'; v.style.letterSpacing = (-s / 28) + 'px'; if (v.scrollWidth <= v.clientWidth + 2) break; } }
`);
}

// ═════════════════════════════════════════════════════════════════════════
// «NO LO CONFUNDAS» — la pantalla partida en dos colores (A arriba, B abajo), una frase en medio
// y hay que decir de cuál es. Gana una mitad a pantalla completa y cierra con la chuleta de las
// dos, que es la que se guarda. d = entrada de duelos.mjs.
// ═════════════════════════════════════════════════════════════════════════
export function lineaDeTiempoDuelo2() {
  return { tCarta: 0.9, tCuenta: 2.7, paso: 0.8, tRev: 5.1, tChuleta: 6.9, duracion: 12, tPortada: 8.2 };
}

export function reelDuelo2(d, tl, { swap = false } = {}) {
  const A = swap ? d.b : d.a, B = swap ? d.a : d.b;
  const ganaA = (d.quiz.respuesta === 'a') === !swap;
  const tarjeta = (x, letra, color, top) => `<div class="cc" style="top:${top}px; background:${color}"><h3><small>${letra}</small>${escaparHtml(x.nombre)}</h3>
    <ul>${x.claves.map(c => `<li>${escaparHtml(c)}</li>`).join('')}</ul></div>`;
  return pagina(`
  body { background:${COLORES.azul}; }
  #pa, #pb { position:absolute; left:0; right:0; } #pa { top:0; height:900px; background:${COLORES.azul}; } #pb { top:900px; height:1020px; background:${MORADO}; }
  .chip { background:${COLORES.amarillo}; color:${COLORES.noche}; }
  .lado { position:absolute; left:64px; right:64px; height:290px; display:flex; align-items:center; gap:26px; }
  .lado small { flex:none; width:110px; height:110px; border-radius:50%; background:#fff; color:${COLORES.noche}; font-size:64px; display:flex; align-items:center; justify-content:center; }
  .lado .nom { flex:1; height:100%; display:flex; align-items:center; font-size:120px; line-height:1; letter-spacing:-4px; text-shadow:0 6px 0 rgba(0,0,0,.16); }
  #la { top:372px; } #lb { top:1118px; }
  #vs { position:absolute; left:465px; top:825px; width:150px; height:150px; border-radius:50%; background:${COLORES.noche}; color:${COLORES.amarillo}; font-size:64px;
    display:flex; align-items:center; justify-content:center; border:8px solid #fff; }
  #carta { position:absolute; left:64px; right:64px; top:694px; height:412px; border-radius:48px; background:#fff; color:${COLORES.noche}; padding:34px 40px;
    box-shadow:0 20px 0 rgba(0,0,0,.25); opacity:0; }
  #carta small { display:block; font-size:34px; letter-spacing:2px; color:${COLORES.azul}; }
  #fr { height:292px; margin-top:10px; display:flex; align-items:center; font-size:66px; line-height:1.08; letter-spacing:-1.5px; }
  #cuenta { left:880px; top:612px; width:136px; height:136px; font-size:88px; }
  #pista { top:1428px; }
  #gana { position:absolute; inset:0; background:${COLORES.verde}; opacity:0; display:flex; flex-direction:column; align-items:center; justify-content:center;
    text-align:center; padding:0 64px 260px; }
  #gana small { font-size:54px; letter-spacing:2px; } #gn { font-size:150px; line-height:1; letter-spacing:-5px; margin:26px 0 40px; text-shadow:0 8px 0 rgba(0,0,0,.16); }
  #gf { font-size:50px; font-weight:600; line-height:1.15; }
  #chu { position:absolute; inset:0; background:${COLORES.noche}; opacity:0; }
  #chu .chip { background:${COLORES.amarillo}; }
  .cc { position:absolute; left:64px; right:64px; height:512px; border-radius:44px; padding:30px 38px; overflow:hidden; }
  .cc h3 { font-size:58px; letter-spacing:-1.5px; color:${COLORES.amarillo}; display:flex; align-items:center; gap:18px; margin-bottom:14px; }
  .cc h3 small { flex:none; width:70px; height:70px; border-radius:50%; background:#fff; color:${COLORES.noche}; font-size:40px; display:flex; align-items:center; justify-content:center; }
  .cc ul { list-style:none; font-size:42px; font-weight:600; line-height:1.14; }
  .cc li { padding:10px 0 10px 40px; position:relative; } .cc li::before { content:"›"; position:absolute; left:6px; color:${COLORES.amarillo}; font-weight:800; }
  #chu .pie { opacity:1; }
`, `
  <div id="pa"></div><div id="pb"></div>
  <div class="chip" id="chip">⚔️ NO LO CONFUNDAS</div>${MARCA}
  <div class="lado" id="la"><small>A</small><div class="nom"><div>${escaparHtml(A.nombre)}</div></div></div>
  <div class="lado" id="lb"><small>B</small><div class="nom"><div>${escaparHtml(B.nombre)}</div></div></div>
  <div id="vs">VS</div>
  <div id="carta"><small>¿DE CUÁL ES?</small><div id="fr"><div>«${escaparHtml(d.quiz.frase)}»</div></div></div>
  <div id="cuenta">3</div>
  <div id="pista">Comenta <b>A</b> o <b>B</b> antes de que acabe 👇</div>
  <div id="gana"><small>ERA LA ${ganaA ? 'A' : 'B'}</small><div id="gn">${escaparHtml((ganaA ? A : B).nombre)}</div><div id="gf">«${escaparHtml(d.quiz.frase)}»</div></div>
  <div id="chu"><div class="chip">📌 GUÁRDALO · TEMA ${d.tema}</div>${MARCA}
    ${tarjeta(A, 'A', COLORES.azul, 362)}${tarjeta(B, 'B', MORADO, 896)}
    <div class="pie"><span>¿Lo confundías? Más en <b style="color:${COLORES.amarillo}">@blucop_app</b></span></div></div>
`, `
  const TL = ${JSON.stringify(tl)}, GANA_A = ${ganaA};
  for (const id of ['la', 'lb']) ajustar($(id).querySelector('.nom'), 124, 52);
  ajustar($('fr'), 70, 36);
  { const g = $('gn'); for (let s = 150; s >= 70; s -= 6) { g.style.fontSize = s + 'px'; g.style.letterSpacing = (-s / 30) + 'px'; if (g.offsetHeight <= 330 && g.scrollWidth <= 952) break; } }
  for (const c of document.querySelectorAll('.cc')) { const u = c.querySelector('ul'); for (let s = 42; s >= 28; s -= 2) { u.style.fontSize = s + 'px'; if (c.scrollHeight <= c.clientHeight + 1) break; } }
  window.__setT = t => {
    const rev = t >= TL.tRev, kRev = p(t, TL.tRev, 0.4), chu = p(t, TL.tChuleta, 0.45);
    const tx = temblor(t, 0.25, 0.4, 12) + temblor(t, TL.tRev, 0.5, 16);
    document.body.style.transform = 'translate(' + tx + 'px,' + (tx * 0.4) + 'px)';
    $('la').style.transform = 'translateX(' + ((1 - rebote(p(t, 0, 0.3))) * -160) + 'px)';
    $('lb').style.transform = 'translateX(' + ((1 - rebote(p(t, 0.08, 0.3))) * 160) + 'px)';
    const kc = p(t, TL.tCarta, 0.4);
    $('vs').style.transform = 'scale(' + ((1.6 - 0.6 * rebote(p(t, 0.2, 0.35))) * (1 - kc)) + ') rotate(' + (Math.sin(t * 6) * 5) + 'deg)';
    const c = $('carta'); salta(c, t, TL.tCarta, 0.4, 0);
    if (!rev) c.style.transform += ' rotate(' + (Math.sin(t * 3) * 0.8 - 1) + 'deg)'; else { c.style.opacity = 1 - kRev; c.style.transform = 'scale(' + (1 - 0.5 * kRev) + ')'; }
    const n = Math.floor((t - TL.tCuenta) / TL.paso), enCuenta = t >= TL.tCuenta && !rev;
    const cu = $('cuenta'); cu.style.opacity = enCuenta ? 1 : 0;
    if (enCuenta) { cu.textContent = String(3 - clamp(n, 0, 2)); cu.style.transform = 'scale(' + (1.5 - 0.5 * rebote(p(t, TL.tCuenta + clamp(n, 0, 2) * TL.paso, 0.25))) + ')'; }
    $('pista').style.opacity = rev ? 0 : p(t, TL.tCarta + 0.4, 0.3);
    const g = $('gana'); g.style.opacity = rev ? Math.min(1, kRev * 2) : 0;
    g.style.clipPath = 'circle(' + (out3(kRev) * 150) + '% at 50% ' + (GANA_A ? 28 : 68) + '%)';
    $('gn').style.transform = 'scale(' + (rev ? 1.8 - 0.8 * rebote(p(t, TL.tRev + 0.05, 0.4)) : 1) + ') rotate(-3deg)';
    const u = $('chu'); u.style.opacity = chu > 0 ? 1 : 0; u.style.transform = 'translateY(' + ((1 - out3(chu)) * 1920) + 'px)';
    document.querySelectorAll('.cc').forEach((el, i) => { const k = rebote(p(t, TL.tChuleta + 0.25 + i * 0.18, 0.4)); el.style.transform = 'scale(' + (0.86 + 0.14 * k) + ')'; el.style.opacity = p(t, TL.tChuleta + 0.25 + i * 0.18, 0.2); });
  };
`);
}

// ═════════════════════════════════════════════════════════════════════════
// «EL DATO» — la cifra gigante ya rodando en el fotograma 0, qué significa, tres cifras de apoyo
// y «¿lo llevas?». dato = salida de prepararDato() (plantillas-reel.mjs).
// ═════════════════════════════════════════════════════════════════════════
export function lineaDeTiempoDato2({ nApoyo = 3 } = {}) {
  const tApoyo = Array.from({ length: nApoyo }, (_, i) => 2.0 + i * 0.6);
  const tPista = 2.0 + nApoyo * 0.6 + 0.5;
  return { roll: 0.9, tEtq: 0.35, tApoyo, tPista, duracion: Math.round((tPista + 4.2) * 10) / 10, tPortada: 1.3 };
}

export function reelDato2(dato, tl) {
  const num = Number(dato.cifra), rueda = Number.isFinite(num) && Number.isInteger(num) && typeof dato.cifra !== 'string';
  return pagina(`
  body { background:${COLORES.noche}; }
  .rayo { background:rgba(26,86,240,.24); }
  .chip { background:${COLORES.amarillo}; color:${COLORES.noche}; font-size:30px; }
  #num { position:absolute; left:40px; right:40px; top:352px; height:400px; display:flex; align-items:center; justify-content:center; font-size:420px; letter-spacing:-16px;
    color:${COLORES.amarillo}; text-shadow:0 14px 0 rgba(26,86,240,.55); white-space:nowrap; }
  #nn { flex:none; }
  #etq { position:absolute; left:64px; right:64px; top:762px; height:170px; display:flex; align-items:center; justify-content:center; text-align:center; font-size:64px;
    line-height:1.05; letter-spacing:-1.5px; opacity:0; }
  #sub { position:absolute; left:64px; right:64px; top:938px; height:84px; display:flex; align-items:center; justify-content:center; text-align:center; font-size:34px;
    font-weight:600; line-height:1.15; opacity:0; color:#C9D6F5; }
  .ap { position:absolute; left:64px; right:64px; height:112px; border-radius:30px; background:${COLORES.azul}; display:flex; align-items:center; gap:26px; padding:0 30px;
    box-shadow:0 10px 0 rgba(0,0,0,.35); opacity:0; }
  .ap b { flex:none; min-width:170px; text-align:center; font-size:66px; letter-spacing:-2px; color:${COLORES.amarillo}; white-space:nowrap; }
  .ap .cp { flex:1; height:96px; display:flex; align-items:center; font-size:38px; font-weight:600; line-height:1.1; }
  #pista { top:1428px; font-size:50px; }
  #blu1 { left:410px; top:1530px; width:260px; }
`, `
  ${FONDO(430, 1380)}
  <div class="chip" id="chip">📊 ${escaparHtml(dato.chip)}</div>
  <div id="num"><span id="nn">${escaparHtml(String(dato.cifra))}</span></div>
  <div id="etq"><div>${escaparHtml(dato.etiqueta)}</div></div>
  <div id="sub"><div>${escaparHtml(dato.sub ?? '')}</div></div>
  ${dato.apoyo.slice(0, 3).map((a, i) => `<div class="ap" id="a${i}" style="top:${1040 + i * 126}px"><b>${escaparHtml(a.big)}</b><div class="cp"><div>${escaparHtml(a.cap)}</div></div></div>`).join('')}
  <div id="pista">¿Lo llevas? Comenta <b>SÍ</b> o <b>NO</b> 👇</div>
  <img class="blu" id="blu1" src="${blu('lupa')}">
`, `
  const TL = ${JSON.stringify(tl)}, RUEDA = ${rueda}, CIFRA = ${rueda ? num : 0}, TXT = ${JSON.stringify(String(dato.cifra))}, NA = ${Math.min(3, dato.apoyo.length)};
  const fmt = n => String(n).replace(/\\B(?=(\\d{3})+(?!\\d))/g, '.');
  { const e = $('num'), n = $('nn'); n.textContent = RUEDA ? fmt(CIFRA) : TXT; for (let s = 420; s >= 120; s -= 10) { e.style.fontSize = s + 'px'; e.style.letterSpacing = (-s / 26) + 'px'; if (n.offsetWidth <= 950) break; } }
  ajustar($('etq'), 66, 36); ajustar($('sub'), 36, 24);
  for (let i = 0; i < NA; i++) { ajustar($('a' + i).querySelector('.cp'), 48, 24); const b = $('a' + i).querySelector('b'); for (let s = 66; s >= 34; s -= 4) { b.style.fontSize = s + 'px'; if (b.offsetWidth <= 300) break; } }
  window.__setT = t => {
    const k = p(t, 0, TL.roll);
    if (RUEDA) $('nn').textContent = fmt(Math.round(CIFRA * (0.3 + 0.7 * out3(k))));
    const tx = temblor(t, TL.roll, 0.4, 12);
    document.body.style.transform = 'translate(' + tx + 'px,' + (tx * 0.4) + 'px)';
    $('num').style.transform = 'scale(' + (k < 1 ? 1 + 0.04 * Math.sin(t * 40) : 1.25 - 0.25 * rebote(p(t, TL.roll, 0.35))) + ') rotate(-3deg)';
    golpe($('chip'), t, 0.05, 0.3);
    salta($('etq'), t, TL.tEtq, 0.4, 50); salta($('sub'), t, TL.tEtq + 0.3, 0.4, 40);
    for (let i = 0; i < NA; i++) { const el = $('a' + i), kk = p(t, TL.tApoyo[i], 0.4); el.style.opacity = kk > 0 ? 1 : 0; el.style.transform = 'translateX(' + ((1 - rebote(kk)) * (i % 2 ? 500 : -500)) + 'px)'; }
    const ps = $('pista'); salta(ps, t, TL.tPista, 0.4, 50); if (t > TL.tPista + 0.4) ps.style.transform = 'scale(' + (1 + Math.sin(t * 7) * 0.03) + ')';
    $('blu1').style.transform = 'translateY(' + (Math.sin(t * 5) * 10) + 'px)';
  };
`);
}

// ═════════════════════════════════════════════════════════════════════════
// «EL CONCEPTO DEL DÍA» — el titular enorme, la cita literal en una tarjeta blanca y el
// rotulador amarillo pasando por la parte que cae. c = entrada de conceptos.json.
// ═════════════════════════════════════════════════════════════════════════
export function lineaDeTiempoConcepto2(c) {
  const tSub = 0.5 + entre(c.cita.length / 60, 1.1, 2.8);
  const tPie = tSub + 1.6;
  return { tCita: 0.4, tSub, tRef: tSub + 0.6, tPie, duracion: Math.round(entre(tPie + 3.6, 8.5, 12.5) * 10) / 10, tPortada: tSub + 0.9 };
}

export function reelConcepto2(c, tl) {
  const i = c.subrayado ? c.cita.indexOf(c.subrayado) : -1;
  const cita = i < 0 ? escaparHtml(c.cita)
    : escaparHtml(c.cita.slice(0, i)) + `<mark id="mk">${escaparHtml(c.subrayado)}</mark>` + escaparHtml(c.cita.slice(i + c.subrayado.length));
  return pagina(`
  #q { top:352px; height:300px; }
  #cita { position:absolute; left:64px; right:64px; top:690px; border-radius:44px; background:#fff; color:${COLORES.noche}; padding:64px 44px 40px;
    font-size:54px; font-weight:600; line-height:1.2; letter-spacing:-.5px; box-shadow:0 18px 0 rgba(0,0,0,.22); opacity:0; }
  #cita::before { content:"“"; position:absolute; left:30px; top:-64px; font-size:190px; font-weight:800; color:${COLORES.amarillo}; text-shadow:0 5px 0 ${COLORES.noche}; }
  mark { color:inherit; font-weight:800; background:linear-gradient(${COLORES.amarillo},${COLORES.amarillo}) no-repeat 0 88% / 0% 42%; -webkit-box-decoration-break:clone;
    box-decoration-break:clone; }
  #preg { position:absolute; left:64px; right:64px; text-align:center; font-size:48px; line-height:1.12; letter-spacing:-1px; color:${COLORES.amarillo}; opacity:0; }
  #blu1 { left:410px; top:1540px; width:260px; }
`, `
  ${FONDO()}
  <div class="chip" id="chip">🧠 EL CONCEPTO DEL DÍA</div>${MARCA}
  <div id="q"><div>${escaparHtml(mayus1(c.titular))}</div></div>
  <div id="cita">${cita}</div>
  <div class="ref" id="ref"><span>📖 ${escaparHtml(c.referencia)}</span></div>
  <div id="preg">${escaparHtml(c.pregunta)} 👇</div>
  <img class="blu" id="blu1" src="${blu('lupa')}">
`, `
  const TL = ${JSON.stringify(tl)};
  ajustar($('q'), 132, 60);
  { const c = $('cita'); for (let s = 64; s >= 30; s -= 2) { c.style.fontSize = s + 'px'; if (c.offsetHeight <= 580) break; }
    const y = c.offsetTop + c.offsetHeight + 34; $('ref').style.top = y + 'px'; $('preg').style.top = (y + 96) + 'px'; }
  window.__setT = t => {
    golpe($('q'), t, 0, 0.32); golpe($('chip'), t, 0.05, 0.3);
    const c = $('cita'); salta(c, t, TL.tCita, 0.45, 120); c.style.transform += ' rotate(-1deg)';
    const m = $('mk'); if (m) m.style.backgroundSize = (out3(p(t, TL.tSub, 0.7)) * 100) + '% 42%';
    salta($('ref'), t, TL.tRef, 0.4, 40);
    const q = $('preg'); salta(q, t, TL.tPie, 0.4, 50); if (t > TL.tPie + 0.4) q.style.transform = 'scale(' + (1 + Math.sin(t * 7) * 0.025) + ')';
    $('blu1').style.transform = 'translateY(' + (Math.sin(t * 5) * 10) + 'px)';
  };
`);
}

// ═════════════════════════════════════════════════════════════════════════
// «LA POLICÍA POR DENTRO» — la ilustración a toda pantalla con la pregunta encima, el nombre de
// la unidad cae en una losa amarilla y tres datos entran de uno en uno. u = entrada de dentro.json.
// ═════════════════════════════════════════════════════════════════════════
export function lineaDeTiempoDentro2() {
  return { tUnidad: 1.5, tDatos: [2.5, 3.5, 4.5], tRef: 5.4, tPie: 8.4, duracion: 10.8, tPortada: 2.0 };
}

export function reelDentro2(u, tl) {
  return pagina(`
  body { background:${COLORES.noche}; }
  #img { position:absolute; left:0; top:0; width:1080px; height:1350px; object-fit:cover; transform-origin:50% 35%; }
  #velo { position:absolute; inset:0; background:linear-gradient(180deg, rgba(11,15,26,.72) 0px, rgba(11,15,26,.38) 330px, rgba(11,15,26,.5) 640px, ${COLORES.noche} 1010px); }
  .chip { background:${COLORES.amarillo}; color:${COLORES.noche}; }
  #q { top:360px; height:330px; text-shadow:0 6px 0 rgba(0,0,0,.45), 0 0 40px rgba(0,0,0,.6); }
  #losa { position:absolute; left:64px; right:64px; top:716px; height:150px; border-radius:30px; background:${COLORES.amarillo}; color:${COLORES.noche}; display:flex;
    align-items:center; justify-content:center; text-align:center; padding:0 26px; font-size:74px; letter-spacing:-2px; line-height:1; box-shadow:0 14px 0 rgba(0,0,0,.4); opacity:0; }
  .dt { position:absolute; left:64px; right:64px; height:136px; border-radius:30px; background:#fff; color:${COLORES.noche}; display:flex; align-items:center; gap:24px;
    padding:0 28px 0 22px; box-shadow:0 10px 0 rgba(0,0,0,.4); opacity:0; }
  .dt small { flex:none; width:70px; height:70px; border-radius:50%; background:${COLORES.azul}; color:#fff; font-size:38px; display:flex; align-items:center; justify-content:center; }
  .dt .tx { flex:1; height:120px; display:flex; align-items:center; font-size:44px; line-height:1.08; }
  #ref, .pie { top:1392px; }
`, `
  <img id="img" src="${u.img}"><div id="velo"></div>
  <div class="chip" id="chip">👮 LA POLICÍA POR DENTRO</div>${MARCA}
  <div id="q"><div>${escaparHtml(u.gancho)}</div></div>
  <div id="losa"><div>${escaparHtml(u.unidad)}</div></div>
  ${u.datos.slice(0, 3).map((d, i) => `<div class="dt" id="d${i}" style="top:${900 + i * 156}px"><small>${i + 1}</small><div class="tx"><div>${escaparHtml(d)}</div></div></div>`).join('')}
  <div class="ref" id="ref"><span>📖 ${escaparHtml(u.referencia)}</span></div>
  <div class="pie" id="pie"><span>¿Qué unidad quieres ver? Dilo 👇 <b style="color:${COLORES.amarillo}">@blucop_app</b></span></div>
`, `
  const TL = ${JSON.stringify(tl)}, ND = ${Math.min(3, u.datos.length)};
  ajustar($('q'), 124, 60);
  { const l = $('losa'); for (let s = 74; s >= 38; s -= 4) { l.style.fontSize = s + 'px'; if (l.firstElementChild.offsetHeight <= 130 && l.scrollWidth <= l.clientWidth + 1) break; } }
  for (let i = 0; i < ND; i++) ajustar($('d' + i).querySelector('.tx'), 46, 26);
  window.__setT = t => {
    $('img').style.transform = 'scale(' + (1.02 + 0.012 * t) + ')';
    const tx = temblor(t, TL.tUnidad, 0.4, 12);
    document.body.style.transform = 'translate(' + tx + 'px,' + (tx * 0.4) + 'px)';
    golpe($('q'), t, 0, 0.32); golpe($('chip'), t, 0.05, 0.3);
    const l = $('losa'), kl = p(t, TL.tUnidad, 0.4); l.style.opacity = kl > 0 ? 1 : 0; l.style.transform = 'rotate(-2deg) scale(' + (1.9 - 0.9 * rebote(kl)) + ')';
    for (let i = 0; i < ND; i++) { const el = $('d' + i), k = p(t, TL.tDatos[i], 0.4); el.style.opacity = k > 0 ? 1 : 0; el.style.transform = 'translateX(' + ((1 - rebote(k)) * (i % 2 ? 500 : -500)) + 'px)'; }
    salta($('ref'), t, TL.tRef, 0.4, 40);
    $('pie').style.opacity = 0;
    if (t >= TL.tPie) { $('ref').style.opacity = 1 - p(t, TL.tPie, 0.3); salta($('pie'), t, TL.tPie + 0.15, 0.4, 40); }
  };
`);
}
