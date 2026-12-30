// Plantillas v2 (dic-2026): reels cortos (unos 10 s) que ENTRAN YA EMPEZADOS.
// Por qué: la medición del 30-dic-2026 dio 4 s de visionado medio en reels de 20 a 45 s que
// arrancaban con la pantalla casi negra y la letra pequeña. Reglas de esta casa:
//   1. El fotograma 0 ya lleva el gancho a pantalla completa (nada de aparecer poco a poco).
//   2. Letra enorme, color pleno, Blu grande. La mitad inferior nunca queda vacía.
//   3. Entre 9 y 12 segundos, sin pantalla final larga: tiene que apetecer verlo otra vez.
//   4. Zona segura: nada importante por encima de 250 px ni por debajo de 1.500 px.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { RAIZ, escaparHtml } from './lib/util.mjs';

const b64 = (...p) => readFileSync(path.join(RAIZ, 'marca', ...p)).toString('base64');
const F800 = `data:font/ttf;base64,${b64('fuentes', 'Inter-800.ttf')}`;
const F600 = `data:font/ttf;base64,${b64('fuentes', 'Inter-600.ttf')}`;
const LOGO = `data:image/png;base64,${b64('logo.png')}`;
const blu = (pose) => `data:image/webp;base64,${b64('blu', `${pose}.webp`)}`;

export const COLORES = { azul: '#1A56F0', verde: '#0E9F6E', rojo: '#E5484D', ambar: '#F59E0B', noche: '#0B0F1A', amarillo: '#FFD60A' };

const CSS = `
  @font-face { font-family:"Inter"; src:url(${F800}) format("truetype"); font-weight:800; }
  @font-face { font-family:"Inter"; src:url(${F600}) format("truetype"); font-weight:600; }
  * { margin:0; padding:0; box-sizing:border-box; }
  html,body { width:1080px; height:1920px; overflow:hidden; }
  body { font-family:"Inter",sans-serif; font-weight:800; color:#fff; background:${COLORES.azul}; position:relative; }
  #fondo { position:absolute; inset:0; overflow:hidden; }
  .rayo { position:absolute; left:-200px; width:1500px; height:520px; background:rgba(255,255,255,.07); transform:rotate(-14deg); }
  #onda { position:absolute; left:540px; top:1180px; width:20px; height:20px; margin:-10px; border-radius:50%; transform:scale(0); }
  .chip { position:absolute; left:64px; top:262px; padding:16px 30px 16px 26px; border-radius:18px; background:${COLORES.noche}; color:${COLORES.amarillo};
    font-size:36px; letter-spacing:1px; transform-origin:left center; }
  .marca { position:absolute; right:64px; top:270px; display:flex; align-items:center; gap:12px; font-size:27px; opacity:.92; }
  .marca img { width:46px; height:46px; object-fit:contain; }
  #q { position:absolute; left:64px; right:64px; top:380px; height:520px; display:flex; align-items:center; font-size:128px; line-height:1.02;
    letter-spacing:-4px; text-shadow:0 6px 0 rgba(0,0,0,.14); transform-origin:left center; }
  #q b { color:${COLORES.amarillo}; font-weight:800; }
  .pie { position:absolute; left:0; right:0; top:1490px; text-align:center; font-size:40px; opacity:0; }
  .pie span { display:inline-block; padding:18px 34px; border-radius:999px; background:rgba(11,15,26,.88); }
  .blu { position:absolute; width:400px; height:auto; filter:drop-shadow(0 22px 0 rgba(0,0,0,.16)); }
`;

const JS = `
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const out3 = x => 1 - Math.pow(1 - x, 3);
  const rebote = x => { const c = 1.70158 * 1.6; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
  const p = (t, ini, dur) => clamp((t - ini) / dur, 0, 1);
  const $ = id => document.getElementById(id);
  const ajustar = (el, max, min) => { for (let s = max; s >= min; s -= 4) { el.style.fontSize = s + 'px'; el.style.letterSpacing = (-s / 32) + 'px';
    const h = el.firstElementChild || el; if (h.offsetHeight <= el.clientHeight + 2 && el.scrollWidth <= el.clientWidth + 2) break; } };
  // Golpe de entrada: visible desde el fotograma 0, solo encoge de 1,14 a 1.
  const golpe = (el, t, ini, dur) => { const k = rebote(p(t, ini, dur)); el.style.transform = 'scale(' + (1.06 - 0.06 * k) + ')'; };
  const salta = (el, t, ini, dur, dy) => { const k = p(t, ini, dur); el.style.opacity = k > 0 ? 1 : 0; el.style.transform = 'translateY(' + ((1 - rebote(k)) * dy) + 'px) scale(' + (0.7 + 0.3 * rebote(k)) + ')'; };
  const temblor = (t, ini, dur, fuerza) => { const k = 1 - p(t, ini, dur); return (t >= ini && k > 0) ? Math.sin((t - ini) * 70) * fuerza * k : 0; };
`;

const resaltar = (texto, clave) => {
  const i = clave ? texto.toLowerCase().indexOf(clave.toLowerCase()) : -1;
  if (i < 0) return escaparHtml(texto);
  return escaparHtml(texto.slice(0, i)) + `<b>${escaparHtml(texto.slice(i, i + clave.length))}</b>` + escaparHtml(texto.slice(i + clave.length));
};

export { CSS as CSS_V2, JS as JS_V2, LOGO, blu, resaltar, fraseCorta };
const colorDe = (veredicto) => (/^S[IÍ]/i.test(veredicto) ? COLORES.verde : /^(NO|NUNCA)/i.test(veredicto) ? COLORES.rojo : COLORES.ambar);
const fraseCorta = (texto, max = 84) => {
  const partes = texto.split(/(?<=[.!?])\s+/).filter(x => x.replace(/\W/g, '').length > 3);
  let s = partes.find(x => x.length >= 28 && x.length <= max) ?? partes[0] ?? texto;
  return s.length <= max ? s : s.slice(0, s.lastIndexOf(' ', max - 1)).replace(/[,;:]$/, '') + '…';
};

// ═════════════════════════════════════════════════════════════════════════
// «¿SÍ O NO?» — una duda de la calle, dos botones gigantes, cuenta atrás y veredicto a
// pantalla completa. Banco: dudas.json (ya verificado). `clave` = palabras a resaltar.
// ═════════════════════════════════════════════════════════════════════════
export function lineaDeTiempoSiNo() {
  return { tBotones: 0.35, tCuenta: 1.3, paso: 0.85, tRev: 3.85, tRazon: 4.55, tRef: 5.1, tPie: 7.6, duracion: 10, tPortada: 0.6 };
}

export function reelSiNo(d, tl, { clave = d.clave ?? null, chip = '¿SÍ O NO?', razon = null } = {}) {
  const color = colorDe(d.veredicto);
  const binario = /^(S[IÍ]|NO|NUNCA)/i.test(d.veredicto);
  const gana = /^S[IÍ]/i.test(d.veredicto) ? 'bs' : 'bn';
  return `<!doctype html><html><head><meta charset="utf-8"><style>${CSS}
  #onda { background:${color}; }
  .bot { position:absolute; top:960px; width:460px; height:300px; border-radius:48px; background:#fff; color:${COLORES.noche}; display:flex; align-items:center;
    justify-content:center; font-size:170px; letter-spacing:-6px; box-shadow:0 18px 0 rgba(0,0,0,.22); opacity:0; }
  #bs { left:64px; } #bn { right:64px; }
  .bot small { position:absolute; left:28px; top:22px; font-size:34px; letter-spacing:0; width:64px; height:64px; border-radius:50%; background:${COLORES.noche};
    color:#fff; display:flex; align-items:center; justify-content:center; }
  #cuenta { position:absolute; left:440px; top:1010px; width:200px; height:200px; border-radius:50%; background:${COLORES.noche}; color:${COLORES.amarillo};
    display:flex; align-items:center; justify-content:center; font-size:130px; border:10px solid #fff; opacity:0; }
  #pista { position:absolute; left:0; right:0; top:1300px; text-align:center; font-size:46px; opacity:0; }
  #vered { position:absolute; left:40px; right:40px; top:935px; height:330px; display:flex; align-items:center; justify-content:center; text-align:center;
    font-size:330px; line-height:.9; letter-spacing:-12px; opacity:0; text-shadow:0 12px 0 rgba(0,0,0,.18); white-space:nowrap; }
  #razon { position:absolute; left:64px; right:64px; top:1275px; text-align:center; font-size:54px; line-height:1.16; letter-spacing:-1px; opacity:0; }
  #ref { position:absolute; left:0; right:0; top:1440px; text-align:center; font-size:34px; font-weight:600; opacity:0; }
  #ref span { display:inline-block; padding:14px 28px; border-radius:999px; background:rgba(11,15,26,.9); }
  #blu1 { left:395px; top:1390px; width:290px; } #blu2 { left:390px; top:1560px; width:300px; opacity:0; }
</style></head><body>
  <div id="fondo"><div class="rayo" style="top:520px"></div><div class="rayo" style="top:1340px"></div><div id="onda"></div></div>
  <div class="chip" id="chip">${escaparHtml(chip)}</div>
  <div class="marca"><img src="${LOGO}">@blucop_app</div>
  <div id="q"><div>${resaltar(d.pregunta, clave)}</div></div>
  ${binario ? `<div class="bot" id="bs"><small>A</small>SÍ</div><div class="bot" id="bn"><small>B</small>NO</div>` : ''}
  <div id="cuenta">3</div>
  <div id="pista">${binario ? 'Comenta A o B antes de que acabe 👇' : '¿Lo sabes? Dilo antes de que acabe 👇'}</div>
  <div id="vered">${escaparHtml(d.veredicto)}</div>
  <div id="razon">${escaparHtml(razon ?? d.razon ?? fraseCorta(d.explicacion.replace(/^(S[ií]|No)\.\s+/, '')).replace(/^Y (\w)/, (m, c) => c.toUpperCase()))}</div>
  <div id="ref"><span>📖 ${escaparHtml(d.referencia)}</span></div>
  <img class="blu" id="blu1" src="${blu('pensando')}">
  <img class="blu" id="blu2" src="${blu('ok')}">
  <div class="pie" id="pie"><span>¿Acertaste? Más cada día en <b style="color:${COLORES.amarillo}">@blucop_app</b></span></div>
<script>${JS}
function __montar() {
  const TL = ${JSON.stringify(tl)}, BIN = ${binario}, GANA = '${gana}';
  ajustar($('q'), 150, 68);
  { const v = $('vered'); for (let s = 330; s >= 80; s -= 10) { v.style.fontSize = s + 'px'; v.style.letterSpacing = (-s / 28) + 'px'; if (v.scrollWidth <= v.clientWidth + 2) break; } }
  { const y = $('razon').offsetTop + $('razon').offsetHeight + 28; $('ref').style.top = y + 'px'; $('pie').style.top = y + 'px'; $('blu2').style.top = Math.max(1560, y + 96) + 'px'; }
  window.__setT = t => {
    const rev = t >= TL.tRev, kRev = p(t, TL.tRev, 0.42);
    const tx = temblor(t, TL.tRev, 0.5, 16);
    document.body.style.transform = 'translate(' + tx + 'px,' + (tx * 0.4) + 'px)';
    golpe($('q'), t, 0, 0.32); golpe($('chip'), t, 0.05, 0.3);
    $('onda').style.transform = 'scale(' + (out3(kRev) * 260) + ')';
    $('blu1').style.transform = 'translateY(' + (Math.sin(t * 5) * 12) + 'px) rotate(' + (Math.sin(t * 2.5) * 4) + 'deg)';
    $('blu1').style.opacity = rev ? 0 : 1;
    salta($('blu2'), t, TL.tRev + 0.3, 0.45, 200);
    if (BIN) for (const [id, i] of [['bs', 0], ['bn', 1]]) {
      const el = $(id); salta(el, t, TL.tBotones + i * 0.12, 0.4, 120);
      if (rev) { const g = id === GANA; el.style.opacity = g ? 0 : 1 - kRev; el.style.transform = 'translateY(' + (kRev * 500) + 'px) rotate(' + (kRev * (i ? 18 : -18)) + 'deg)'; if (g) el.style.opacity = 0; }
      else if (t > TL.tCuenta) el.style.transform += ' rotate(' + (Math.sin(t * 9 + i * 3) * 1.6) + 'deg)';
    }
    const n = Math.floor((t - TL.tCuenta) / TL.paso), enCuenta = t >= TL.tCuenta && !rev;
    const c = $('cuenta'); c.style.opacity = enCuenta ? 1 : 0;
    if (enCuenta) { c.textContent = String(3 - clamp(n, 0, 2)); const k = p(t, TL.tCuenta + clamp(n, 0, 2) * TL.paso, 0.25); c.style.transform = 'scale(' + (1.5 - 0.5 * rebote(k)) + ')'; }
    $('pista').style.opacity = rev ? 0 : p(t, TL.tBotones + 0.5, 0.3);
    const v = $('vered'); v.style.opacity = rev ? 1 : 0; v.style.transform = 'scale(' + (rev ? 2.2 - 1.2 * rebote(p(t, TL.tRev, 0.4)) : 1) + ') rotate(-4deg)';
    salta($('razon'), t, TL.tRazon, 0.4, 60); salta($('ref'), t, TL.tRef, 0.4, 40);
    $('pie').style.opacity = 0;
    if (t >= TL.tPie) { $('ref').style.opacity = 1 - p(t, TL.tPie, 0.3); salta($('pie'), t, TL.tPie + 0.15, 0.4, 40); }
  };
}
__montar(); document.fonts.ready.then(__montar);</script></body></html>`;
}

// ═════════════════════════════════════════════════════════════════════════
// «PÁRALO EN LA CORRECTA» — interactivo: las respuestas giran muy rápido y hay que pausar
// el vídeo en la buena. Después frena solo y cae en la correcta. Quien falla, repite.
// r = { pregunta, opciones:[…], correcta:índice, razon, referencia, clave? }
// ═════════════════════════════════════════════════════════════════════════
export function lineaDeTiempoRuleta() {
  return { tRuleta: 0.5, tFreno: 5.0, tRev: 6.6, tRazon: 7.2, tRef: 7.7, tPie: 9.4, duracion: 11.5, tPortada: 0.8, vel: 13 };
}

export function reelRuleta(r, tl) {
  return `<!doctype html><html><head><meta charset="utf-8"><style>${CSS}
  body { background:${COLORES.noche}; }
  .rayo { background:rgba(26,86,240,.22); }
  #onda { background:${COLORES.verde}; top:1120px; }
  .chip { background:${COLORES.amarillo}; color:${COLORES.noche}; }
  #q { top:370px; height:400px; }
  #caja { position:absolute; left:64px; right:64px; top:830px; height:420px; border-radius:56px; background:${COLORES.azul}; border:12px solid #fff; overflow:hidden;
    box-shadow:0 22px 0 rgba(0,0,0,.35); display:flex; align-items:center; justify-content:center; }
  #op { font-size:190px; letter-spacing:-7px; white-space:nowrap; text-align:center; }
  #mano { position:absolute; left:0; right:0; top:1290px; text-align:center; font-size:62px; letter-spacing:-1px; color:${COLORES.amarillo}; }
  #mano small { display:block; margin-top:10px; font-size:38px; font-weight:600; color:#fff; letter-spacing:0; }
  #razon { position:absolute; left:64px; right:64px; top:1290px; text-align:center; font-size:54px; line-height:1.16; letter-spacing:-1px; opacity:0; }
  #ref { position:absolute; left:0; right:0; top:1450px; text-align:center; font-size:34px; font-weight:600; opacity:0; }
  #ref span { display:inline-block; padding:14px 28px; border-radius:999px; background:rgba(11,15,26,.9); }
  #blu1 { left:410px; top:1480px; width:260px; }
  .flecha { position:absolute; top:990px; width:0; height:0; border:44px solid transparent; }
  #f1 { left:6px; border-left-color:${COLORES.amarillo}; } #f2 { right:6px; border-right-color:${COLORES.amarillo}; }
</style></head><body>
  <div id="fondo"><div class="rayo" style="top:420px"></div><div class="rayo" style="top:1420px"></div><div id="onda"></div></div>
  <div class="chip" id="chip">✋ PÁRALO EN LA CORRECTA</div>
  <div class="marca"><img src="${LOGO}">@blucop_app</div>
  <div id="q"><div>${resaltar(r.pregunta, r.clave)}</div></div>
  <div id="caja"><div id="op"></div></div>
  <div class="flecha" id="f1"></div><div class="flecha" id="f2"></div>
  <div id="mano">PAUSA EL VÍDEO<small>¿A la primera? Comenta cuántos intentos 👇</small></div>
  <div id="razon">${escaparHtml(r.razon)}</div>
  <div id="ref"><span>📖 ${escaparHtml(r.referencia)}</span></div>
  <img class="blu" id="blu1" src="${blu('lupa')}">
  <div class="pie" id="pie"><span>¿Lo paraste bien? Otro mañana en <b style="color:${COLORES.amarillo}">@blucop_app</b></span></div>
<script>${JS}
function __montar() {
  const TL = ${JSON.stringify(tl)}, OPS = ${JSON.stringify(r.opciones)}, OK = ${r.correcta};
  ajustar($('q'), 132, 80);
  { const o = $('op'); let s = 190; for (const txt of OPS) { o.textContent = txt; for (; s >= 80; s -= 6) { o.style.fontSize = s + 'px'; o.style.letterSpacing = (-s / 28) + 'px'; if (o.scrollWidth <= 780) break; } } }
  // Pasos totales hasta el freno: se elige para que el último sea SIEMPRE la correcta.
  const giro = (TL.tFreno - TL.tRuleta) * TL.vel, frenada = (TL.tRev - TL.tFreno) * TL.vel / 2;
  const total = Math.ceil(giro + frenada), desfase = ((OK - total) % OPS.length + OPS.length) % OPS.length;
  const pasoEn = t => { if (t <= TL.tRuleta) return 0; if (t <= TL.tFreno) return (t - TL.tRuleta) * TL.vel;
    const k = p(t, TL.tFreno, TL.tRev - TL.tFreno); return giro + (total - giro) * (1 - Math.pow(1 - k, 2)); };
  { const y = $('razon').offsetTop + $('razon').offsetHeight + 28; $('ref').style.top = y + 'px'; $('pie').style.top = y + 'px'; }
  window.__setT = t => {
    const rev = t >= TL.tRev, kRev = p(t, TL.tRev, 0.42);
    const tx = temblor(t, TL.tRev, 0.5, 16);
    document.body.style.transform = 'translate(' + tx + 'px,' + (tx * 0.4) + 'px)';
    golpe($('q'), t, 0, 0.32); golpe($('chip'), t, 0.05, 0.3);
    const paso = Math.min(total, pasoEn(t)), i = (Math.floor(paso) + desfase) % OPS.length, frac = paso - Math.floor(paso);
    const o = $('op'); o.textContent = OPS[rev ? OK : i];
    o.style.transform = rev ? 'scale(' + (1.5 - 0.5 * rebote(kRev)) + ')' : 'translateY(' + ((frac - 0.5) * (t < TL.tFreno ? 70 : 24)) + 'px)';
    o.style.filter = (!rev && t > TL.tRuleta && t < TL.tFreno + 0.6) ? 'blur(2.5px)' : 'none';
    $('caja').style.background = rev ? '${COLORES.verde}' : '${COLORES.azul}';
    $('onda').style.transform = 'scale(' + (out3(kRev) * 40) + ')'; $('onda').style.opacity = 0.35 * (1 - p(t, TL.tRev + 0.2, 0.6));
    const late = 1 + Math.sin(t * 8) * 0.04; $('mano').style.opacity = rev ? 0 : 1; $('mano').style.transform = 'scale(' + late + ')';
    for (const id of ['f1', 'f2']) { $(id).style.opacity = rev ? 0 : 1; $(id).style.transform = 'translateX(' + (Math.sin(t * 10) * (id === 'f1' ? 10 : -10)) + 'px)'; }
    $('blu1').style.transform = 'translateY(' + (Math.sin(t * 5) * 10) + 'px)'; $('blu1').style.opacity = rev ? 0 : 1;
    salta($('razon'), t, TL.tRazon, 0.4, 60); salta($('ref'), t, TL.tRef, 0.4, 40);
    $('pie').style.opacity = 0;
    if (t >= TL.tPie) { $('ref').style.opacity = 1 - p(t, TL.tPie, 0.3); salta($('pie'), t, TL.tPie + 0.15, 0.4, 40); }
  };
}
__montar(); document.fonts.ready.then(__montar);</script></body></html>`;
}
