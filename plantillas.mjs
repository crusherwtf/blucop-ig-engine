// Plantillas HTML → PNG/JPG de las publicaciones. Identidad: azul BluCop sobre navy oscuro,
// tipografía de sistema en pesos altos, mucho aire. Nada de párrafos legales densos.
import { RAIZ, escaparHtml, mdMini } from './lib/util.mjs';
import { ofertaActual } from './copys.mjs';
import { readFileSync } from 'node:fs';
import path from 'node:path';

// Línea de la oferta vigente (ver `ofertaActual` en copys.mjs).
function lineaOferta(tam) {
  const [a, num, b, c] = ofertaActual().slide;
  return `${a} <span style="font-size:${tam}px; color:#FBBF24; font-weight:800;">${num}</span> ${b}<br><strong style="color:#FBBF24">${c}</strong> en blucop.es`;
}


// Incrustadas en base64: Chromium no carga file:// desde páginas montadas con setContent.
const b64 = f => 'data:image/png;base64,' + readFileSync(path.join(RAIZ, 'marca', f)).toString('base64');
const LOGO = b64('logo.png');
const MASCOTA = b64('mascota.png');

function shell(cuerpo, { alto = 1350, transparente = false } = {}) {
  return `<!doctype html><html><head><meta charset="utf-8"><style>
  * { margin:0; padding:0; box-sizing:border-box; }
  html,body { width:1080px; height:${alto}px; overflow:hidden; }
  body {
    /* Inter va detrás de la de Apple a propósito: en el Mac manda SF, y en Linux (GitHub
       Actions) Inter es lo más parecido. Sin ella, Chromium caería a DejaVu y el render
       cambiaría de un sitio a otro. */
    font-family: -apple-system, "SF Pro Display", "Helvetica Neue", "Inter", "Noto Sans", sans-serif;
    ${transparente ? 'background:transparent;' : `background:
      radial-gradient(ellipse 900px 600px at 85% -10%, rgba(59,130,246,.28), transparent 60%),
      radial-gradient(ellipse 700px 500px at 0% 110%, rgba(37,99,235,.20), transparent 60%),
      linear-gradient(160deg, #070D1F 0%, #0A1430 55%, #081026 100%);`}
    color:#F2F6FF; position:relative;
  }
  .rejilla { position:absolute; inset:0; opacity:.35;
    background-image: radial-gradient(rgba(148,180,255,.13) 1.4px, transparent 1.4px);
    background-size: 44px 44px; }
  .lienzo { position:relative; height:100%; padding:64px 72px; display:flex; flex-direction:column; }
  .cabecera { display:flex; align-items:center; justify-content:space-between; }
  .cabecera img { width:96px; height:96px; object-fit:contain; filter: drop-shadow(0 6px 24px rgba(59,130,246,.5)); }
  .cabecera .marca { display:flex; align-items:center; gap:20px; font-size:40px; font-weight:800; letter-spacing:-.5px; }
  .cabecera .arroba { font-size:28px; font-weight:600; color:#8FAEE8; }
  .insignia { align-self:flex-start; margin-top:56px; padding:14px 28px; border-radius:999px;
    background:linear-gradient(90deg,#1D4ED8,#3B82F6); font-size:27px; font-weight:800;
    letter-spacing:2.5px; text-transform:uppercase; box-shadow:0 8px 32px rgba(59,130,246,.45); }
  .insignia.ambar { background:linear-gradient(90deg,#B45309,#F59E0B); box-shadow:0 8px 32px rgba(245,158,11,.4); }
  .insignia.verde { background:linear-gradient(90deg,#047857,#10B981); box-shadow:0 8px 32px rgba(16,185,129,.4); }
  .titulo { font-size:62px; font-weight:800; line-height:1.18; letter-spacing:-1px; margin-top:36px; }
  .titulo .azul { color:#60A5FA; }
  .pie { margin-top:auto; display:flex; align-items:center; justify-content:space-between;
    padding-top:36px; border-top:2px solid rgba(96,165,250,.25); font-size:29px; font-weight:700; color:#AFC6F5; }
  .pie strong { color:#fff; }
  .desliza { display:flex; align-items:center; gap:14px; color:#60A5FA; font-weight:800; }
  strong { color:#7CB1FF; font-weight:800; }
  </style></head><body>
  ${transparente ? '' : '<div class="rejilla"></div>'}
  <div class="lienzo">${cuerpo}</div>
  </body></html>`;
}

const cabecera = () => `<div class="cabecera">
  <div class="marca"><img src="${LOGO}"><span>BluCop</span></div>
  <span class="arroba">@blucop_app</span></div>`;

const pie = (izq, desliza = null) => `<div class="pie"><span>${izq}</span>
  ${desliza ? `<span class="desliza">${desliza} <span style="font-size:40px">→</span></span>` : ''}</div>`;

const LETRAS = ['A', 'B', 'C', 'D'];

// ── Pregunta de examen (carrusel de 2) ─────────────────────────────────────
export function slidePregunta(p, { dificil = false, insigniaOverride = null } = {}) {
  const insignia = insigniaOverride ?? (p.es_examen_oficial
    ? `PREGUNTA REAL DE EXAMEN${p.anio_examen ? ' · ' + p.anio_examen : ''}`
    : (dificil ? 'NIVEL DIFÍCIL' : 'TEST DEL DÍA'));
  const ops = p.opciones.map((o, i) => `
    <div style="display:flex; gap:24px; align-items:center; padding:26px 32px; border-radius:22px;
      background:rgba(30,58,138,.35); border:2px solid rgba(96,165,250,.3); font-size:34px; font-weight:600; line-height:1.3;">
      <span style="min-width:56px;height:56px;border-radius:16px;background:#1D4ED8;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:30px;">${LETRAS[i]}</span>
      <span>${escaparHtml(o.texto)}</span></div>`).join('');
  return shell(`${cabecera()}
    <div style="flex:1; display:flex; flex-direction:column; justify-content:center;">
      <div class="insignia ${dificil ? 'ambar' : ''}" style="margin-top:0;">${insignia}</div>
      <div class="titulo" style="font-size:${p.enunciado.length > 130 ? 46 : 54}px">${escaparHtml(p.enunciado)}</div>
      <div style="display:flex; flex-direction:column; gap:22px; margin-top:44px;">${ops}</div>
    </div>
    ${pie('Comenta tu respuesta 👇', 'La respuesta')}`);
}

export function slideRespuesta(p) {
  const ops = p.opciones.map((o, i) => `
    <div style="display:flex; gap:24px; align-items:center; padding:24px 32px; border-radius:22px; font-size:32px; font-weight:600; line-height:1.3;
      ${o.correcta
        ? 'background:linear-gradient(90deg,rgba(4,120,87,.55),rgba(16,185,129,.35)); border:3px solid #10B981; box-shadow:0 8px 40px rgba(16,185,129,.35);'
        : 'background:rgba(15,23,42,.5); border:2px solid rgba(96,165,250,.12); opacity:.45;'}">
      <span style="min-width:56px;height:56px;border-radius:16px;background:${o.correcta ? '#059669' : '#1E293B'};display:flex;align-items:center;justify-content:center;font-weight:800;font-size:30px;">${o.correcta ? '✓' : LETRAS[i]}</span>
      <span>${escaparHtml(o.texto)}</span></div>`).join('');
  const exp = p.explicacion ? `<div style="margin-top:40px; padding:34px 38px; border-radius:24px; background:rgba(30,64,175,.28);
      border-left:6px solid #60A5FA; font-size:30px; line-height:1.45; color:#DBEAFE;">
      <div style="font-weight:800; color:#93C5FD; font-size:26px; letter-spacing:2px; margin-bottom:14px;">POR QUÉ</div>
      ${mdMini(recortar(p.explicacion, 320))}</div>` : '';
  return shell(`${cabecera()}
    <div class="insignia verde">RESPUESTA</div>
    <div class="titulo" style="font-size:42px; color:#C7D8F8;">${escaparHtml(recortar(p.enunciado, 140))}</div>
    <div style="display:flex; flex-direction:column; gap:18px; margin-top:36px;">${ops}</div>
    ${exp}
    ${pie('<strong>+45.000 preguntas</strong> como esta en blucop.es')}`);
}

// ── ¿Sabías que…? ──────────────────────────────────────────────────────────
export function slideSabias(dato) {
  return shell(`${cabecera()}
    <div style="flex:1; display:flex; flex-direction:column; justify-content:center;">
      <div class="insignia" style="margin-top:0;">¿SABÍAS QUE…?</div>
      <div class="titulo" style="font-size:${dato.texto.length > 160 ? 54 : 66}px; margin-top:48px;">${mdMini(dato.texto)}</div>
      <div style="margin-top:44px; font-size:31px; font-weight:700; color:#8FAEE8;">📚 ${escaparHtml(dato.tema)}</div>
    </div>
    ${pie('Esto <strong>cae en examen</strong>. Guárdalo 🔖')}`);
}

// ── Psicotécnico ───────────────────────────────────────────────────────────
export function slidePsico(reto) {
  const cajas = reto.serie.map(v => `
    <div style="min-width:150px; height:150px; border-radius:28px; display:flex; align-items:center; justify-content:center;
      font-size:56px; font-weight:800; background:rgba(30,58,138,.45); border:2px solid rgba(96,165,250,.4); padding:0 20px;">${v}</div>`).join('');
  return shell(`${cabecera()}
    <div style="flex:1; display:flex; flex-direction:column; justify-content:center;">
    <div class="insignia" style="margin-top:0;">PSICOTÉCNICO EXPRÉS ⚡</div>
    <div class="titulo">${escaparHtml(reto.enunciado)}</div>
    <div style="display:flex; gap:26px; flex-wrap:wrap; margin-top:64px; justify-content:center;">${cajas}
      <div style="min-width:150px; height:150px; border-radius:28px; display:flex; align-items:center; justify-content:center;
        font-size:64px; font-weight:800; background:linear-gradient(135deg,#1D4ED8,#3B82F6); box-shadow:0 10px 44px rgba(59,130,246,.5);">?</div></div>
    <div style="margin-top:56px; text-align:center; font-size:32px; color:#AFC6F5; font-weight:700;">⏱️ La media del examen: <strong>20 segundos</strong></div>
    </div>
    ${pie('Comenta tu tiempo', 'Solución')}`);
}

export function slidePsicoSolucion(reto) {
  return shell(`${cabecera()}
    <div class="insignia verde">SOLUCIÓN: ${escaparHtml(String(reto.solucion))}</div>
    <div class="titulo" style="margin-top:52px;">${escaparHtml(reto.regla)}</div>
    <div style="margin-top:56px; padding:36px 42px; border-radius:26px; background:rgba(30,64,175,.28); border-left:6px solid #60A5FA;
      font-size:34px; line-height:1.5; color:#DBEAFE;">${escaparHtml(reto.desarrollo)}</div>
    ${pie('<strong>10.586 psicotécnicos</strong> con explicación en blucop.es')}`);
}

// ── Esquema (BluKey) ───────────────────────────────────────────────────────
export function slideEsquema(esq) {
  // Tope duro para que el pie nunca se salga del lienzo.
  const puntos = esq.puntos.slice(0, 5).map(t => recortar(t, 110));
  const carga = puntos.join('').length;
  const fuente = carga > 420 ? 28 : 33;
  const nodos = puntos.map((t, i) => `
    <div style="display:flex; gap:26px; align-items:flex-start;">
      <div style="min-width:52px; height:52px; border-radius:50%; background:linear-gradient(135deg,#1D4ED8,#3B82F6);
        display:flex; align-items:center; justify-content:center; font-weight:800; font-size:26px; margin-top:4px;">${i + 1}</div>
      <div style="font-size:${fuente}px; font-weight:600; line-height:1.4; padding-bottom:24px;">${escaparHtml(t)}</div></div>`).join('');
  return shell(`${cabecera()}
    <div class="insignia">ESQUEMA EN 30 SEGUNDOS</div>
    <div class="titulo">${escaparHtml(esq.titulo)} <span class="azul">· lo esencial</span></div>
    <div style="display:flex; flex-direction:column; margin-top:52px; gap:8px;">${nodos}</div>
    ${pie('🔖 Guárdalo · <strong>330 esquemas más</strong> en blucop.es')}`);
}

// ── Concepto (flashcard): tapa el móvil y defínelo ─────────────────────────
// Dos slides con la misma estructura a propósito: el ojo ya sabe dónde mirar en la
// segunda y la comparación pregunta/respuesta es inmediata.
export function slideConcepto(c) {
  return shell(`${cabecera()}
    <div style="flex:1; display:flex; flex-direction:column; justify-content:center;">
      <div class="insignia" style="margin-top:0;">DEFÍNELO SIN MIRAR 🤔</div>
      <div class="titulo" style="font-size:${c.titulo.length > 52 ? 60 : 72}px; margin-top:48px;">${escaparHtml(c.titulo)}</div>
      <div style="margin-top:52px; font-size:31px; font-weight:700; color:#8FAEE8;">📚 Tema ${c.tema}${c.norma ? ` · ${escaparHtml(recortar(c.norma, 46))}` : ''}</div>
    </div>
    ${pie('Piénsalo 5 segundos', 'Respuesta')}`);
}

export function slideConceptoRespuesta(c) {
  const t = c.respuesta;
  return shell(`${cabecera()}
    <div class="insignia verde">LA RESPUESTA</div>
    <div class="titulo" style="font-size:${c.titulo.length > 52 ? 50 : 58}px; margin-top:40px;">${escaparHtml(c.titulo)}</div>
    <div style="margin-top:44px; padding:38px 42px; border-radius:26px; background:rgba(30,64,175,.28); border-left:6px solid #60A5FA;
      font-size:${t.length > 260 ? 30 : 35}px; line-height:1.5; color:#DBEAFE; font-weight:600;">${escaparHtml(t)}</div>
    ${pie('<strong>3.891 conceptos</strong> como este en blucop.es')}`);
}

// ── Tres claves de un tema ─────────────────────────────────────────────────
export function slideTresClaves(t) {
  // Tope duro de longitud: tres bloques de texto largo se salen del lienzo.
  const carga = t.claves.reduce((n, c) => n + c.titulo.length + c.respuesta.length, 0);
  const fTit = carga > 700 ? 32 : 37;
  const fTxt = carga > 700 ? 26 : 29;
  const filas = t.claves.map((c, i) => `
    <div style="display:flex; gap:24px; align-items:flex-start; padding-bottom:30px;">
      <div style="min-width:56px; height:56px; border-radius:50%; background:linear-gradient(135deg,#1D4ED8,#3B82F6);
        display:flex; align-items:center; justify-content:center; font-weight:800; font-size:28px; margin-top:2px;">${i + 1}</div>
      <div>
        <div style="font-size:${fTit}px; font-weight:800; line-height:1.3;">${escaparHtml(c.titulo)}</div>
        <div style="font-size:${fTxt}px; font-weight:600; line-height:1.45; color:#C7D8F8; margin-top:10px;">${escaparHtml(c.respuesta)}</div>
      </div></div>`).join('');
  return shell(`${cabecera()}
    <div class="insignia">3 CLAVES DEL TEMA ${t.tema} 📌</div>
    <div class="titulo" style="font-size:58px;">${escaparHtml(t.titulo)}</div>
    <div style="display:flex; flex-direction:column; margin-top:44px;">${filas}</div>
    ${pie('🔖 Guárdalo · <strong>temario completo</strong> en blucop.es')}`);
}

// ── Reto del domingo (antes con plazas de Fundador) ──────────────────────────────────────────────
export function slideReto(plazas) {
  return shell(`${cabecera()}
    <div class="insignia ambar">RETO DEL DOMINGO 🎯</div>
    <div class="titulo" style="font-size:70px;">¿Cuánto sacarías <span class="azul">HOY</span> en un examen real?</div>
    <div style="margin-top:52px; font-size:36px; line-height:1.6; color:#DBEAFE; font-weight:600;">
      1️⃣ Entra en blucop.es/test-policia-nacional<br>2️⃣ Haz el test gratis de un tema<br>3️⃣ Comenta tu nota /10 aquí abajo</div>
    <div style="margin-top:56px; display:flex; align-items:center; gap:30px; padding:34px 40px; border-radius:28px;
      background:linear-gradient(90deg,rgba(180,83,9,.35),rgba(245,158,11,.18)); border:2px solid rgba(245,158,11,.5);">
      <img src="${MASCOTA}" style="width:110px; height:110px; object-fit:contain;">
      <div style="font-size:32px; font-weight:700; line-height:1.4;">${lineaOferta(46)}</div></div>
    ${pie('Tu nota en comentarios 👇 Honestidad de opositor')}`);
}

// ── Slide de cierre (última de TODOS los carruseles) ──────────────────────
// El guardado es la señal que más pesa en Instagram: esta slide lo pide de forma
// explícita y da la razón para hacerlo. Va la última para que se llegue al final.
const CIERRES = {
  novedad: { titulo: 'Cambia la doctrina, cambia BluCop', razon: 'Preguntas, resúmenes y esquemas del tema 20 actualizados hoy con esta sentencia. Estudia con lo que vale ahora, no con apuntes de hace tres años.' },
  instruccion: { titulo: 'La normativa cambia. Tú, al día', razon: 'El nuevo apartado Instrucciones de BluCop te da cada instrucción de la Secretaría de Estado de Seguridad explicada, resumida y subrayable.' },
  pregunta:  { titulo: 'Falla aquí, no en el examen', razon: 'Cada pregunta que fallas hoy es un punto que ganas en junio.' },
  psico:     { titulo: 'Los psicos se entrenan', razon: 'No se aprueban por listo: se aprueban por horas de serie hecha.' },
  sabias:    { titulo: 'Esto cae. Y lo olvidarás', razon: 'Guárdalo ahora y repásalo en frío dentro de una semana.' },
  esquema:   { titulo: 'Un tema en una pantalla', razon: 'Guárdalo: es el repaso de 30 segundos antes de dormir.' },
  reto:      { titulo: 'Tu nota real, sin excusas', razon: 'Saber por dónde vas es la mitad del trabajo.' },
  concepto:  { titulo: 'Saberlo no es definirlo', razon: 'En el test te piden la palabra exacta, no la idea aproximada.' },
  tres_claves: { titulo: 'Lo mínimo, bien llevado', razon: 'Tres ideas firmes valen más que treinta páginas releídas.' },
  cuenta_atras: { titulo: 'Cada día cuenta. Este también', razon: 'Un dato al día hasta el 26-S: guárdalos y llegarás con los deberes hechos.' },
  repaso_oficial: { titulo: 'El tribunal se repite', razon: 'Quien entrena con exámenes oficiales reconoce las preguntas antes de leer las opciones.' },
  lo_que_mas_cae: { titulo: 'Prioriza como un aprobado', razon: 'En la recta final no gana quien más estudia: gana quien mejor reparte las horas.' },
  examen_publicado: { titulo: 'Hoy has hecho lo difícil', razon: 'Sea cual sea la nota, ya sabes cómo es el examen de verdad. Corrígete, descansa y mañana decides el siguiente paso.' },
  gancho_examen: { titulo: 'El 26-S se corrige aquí', razon: 'El examen oficial resuelto y desarrollado, gratis, el mismo día. Y los de 2021-2025 ya te esperan en PDF.' },
  // Calendario desde el 2026-10-08 (carruseles largos, pensados para el guardado).
  test_5:      { titulo: 'Así se nota si vas bien', razon: 'Cinco oficiales a la semana, corregidas, dicen más de tu nivel que una tarde entera de releer.' },
  repaso_tema: { titulo: 'Un tema, seis claves', razon: 'Guárdalo y repásalo en voz alta la noche antes: lo que puedes explicar, lo llevas.' },
  datos:       { titulo: 'Estudia con datos', razon: 'Seis exámenes oficiales contados pregunta a pregunta. No es intuición: es tu orden de repaso.' },
};

// ── Instrucción SES (actualidad, carrusel de 3) ────────────────────────────
// Portada de "última hora" + slide de claves numeradas. Para publicaciones
// especiales cuando sale una instrucción nueva de la Secretaría de Estado
// de Seguridad (la genera generar-instruccion.mjs, fuera del calendario).

export function slideInstruccionPortada(ins) {
  return shell(`${cabecera()}
    <div style="flex:1; display:flex; flex-direction:column; justify-content:center;">
      <div class="insignia ambar" style="margin-top:0;">RESUMEN NORMATIVO · POLICÍA NACIONAL</div>
      <div class="titulo" style="font-size:68px;"><span class="azul">Instrucción ${escaparHtml(ins.numero)}</span> de la Secretaría de Estado de Seguridad</div>
      <div style="margin-top:34px; font-size:36px; line-height:1.45; color:#C7D8F8; font-weight:600;">${escaparHtml(ins.subtitulo)}</div>
      <div style="align-self:flex-start; margin-top:44px; padding:16px 28px; border-radius:18px;
        background:rgba(30,58,138,.35); border:2px solid rgba(96,165,250,.35); font-size:28px; font-weight:700; color:#AFC6F5;">
        📅 ${escaparHtml(ins.fechaTexto)}</div>
    </div>
    ${pie('@blucop_app · <strong>Normativa resumida para tu examen</strong>', 'Las claves')}`);
}

export function slideInstruccionClaves(ins) {
  // Con 5 entradas el texto tiene que encoger o se sale del lienzo.
  const muchas = ins.claves.length >= 5;
  const fuente = muchas ? 27 : 30;
  const filas = ins.claves.map(([fuerte, resto], i) => `
    <div style="display:flex; gap:22px; padding:${muchas ? '20px 26px' : '26px 30px'}; border-radius:22px; align-items:flex-start;
      background:rgba(30,58,138,.32); border:2px solid rgba(96,165,250,.28);">
      <span style="flex:none; width:48px; height:48px; border-radius:15px; display:flex; align-items:center; justify-content:center;
        background:linear-gradient(135deg,#1D4ED8,#3B82F6); font-size:26px; font-weight:800;">${i + 1}</span>
      <span style="font-size:${fuente}px; line-height:1.4; font-weight:600;"><strong style="color:#fff; font-weight:800;">${escaparHtml(fuerte)}.</strong> ${escaparHtml(resto)}</span></div>`).join('');
  return shell(`${cabecera()}
    <div class="insignia">INSTRUCCIÓN ${escaparHtml(ins.numero)} · LO QUE CAE</div>
    <div style="display:flex; flex-direction:column; gap:${muchas ? 16 : 22}px; margin-top:${muchas ? 34 : 44}px; flex:1; justify-content:center;">${filas}</div>
    ${pie('@blucop_app · <strong>Oposición Policía Nacional</strong>', 'Antes de irte')}`);
}

export function slideCierre(tipo, { plazas = null, dato = null } = {}) {
  const c = CIERRES[tipo] ?? CIERRES.pregunta;
  // Antes: plazas de Fundador (promo terminada el 2026-10-04). Ahora siempre la
  // prueba de un mes; `plazas` ya no se usa.
  const prueba = `
    <div style="margin-top:44px; display:flex; align-items:center; gap:28px; padding:30px 36px; border-radius:26px;
      background:linear-gradient(90deg,rgba(180,83,9,.32),rgba(245,158,11,.16)); border:2px solid rgba(245,158,11,.45);">
      <img src="${MASCOTA}" style="width:96px; height:96px; object-fit:contain;">
      <div style="font-size:30px; font-weight:700; line-height:1.4;">${lineaOferta(42)}</div></div>`;
  const acciones = [
    ['🔖', 'Guárdalo', 'para repasarlo esta semana'],
    ['📤', 'Mándaselo', 'a tu compañero de academia'],
    ['📲', 'blucop.es', `· ${dato ?? 'temario, test y psicos con IA'}`],
  ].map(([ico, fuerte, resto]) => `
    <div style="display:flex; align-items:center; gap:24px; padding:24px 30px; border-radius:22px;
      background:rgba(30,58,138,.32); border:2px solid rgba(96,165,250,.28); font-size:32px; font-weight:600;">
      <span style="font-size:42px;">${ico}</span><span><strong style="color:#fff; font-weight:800;">${fuerte}</strong> ${resto}</span></div>`).join('');
  return shell(`${cabecera()}
    <div style="flex:1; display:flex; flex-direction:column; justify-content:center;">
      <div class="insignia" style="margin-top:0;">ANTES DE IRTE</div>
      <div class="titulo" style="font-size:64px;">${escaparHtml(c.titulo)}</div>
      <div style="margin-top:28px; font-size:34px; line-height:1.45; color:#C7D8F8; font-weight:600;">${escaparHtml(c.razon)}</div>
      <div style="display:flex; flex-direction:column; gap:20px; margin-top:48px;">${acciones}</div>
      ${prueba}
    </div>
    ${pie('@blucop_app · <strong>Oposición Policía Nacional</strong>')}`);
}

// ── Overlays del reel (1080x1920, fondo transparente sobre vídeo) ──────────
export function overlayReelPregunta(p, { dias = null } = {}) {
  const ops = p.opciones.map((o, i) => `
    <div style="display:flex; gap:20px; align-items:center; padding:22px 30px; border-radius:20px;
      background:rgba(7,13,31,.82); border:2px solid rgba(96,165,250,.45); font-size:34px; font-weight:700;">
      <span style="min-width:50px;height:50px;border-radius:14px;background:#1D4ED8;display:flex;align-items:center;justify-content:center;font-weight:800;">${LETRAS[i]}</span>
      <span>${escaparHtml(o.texto)}</span></div>`).join('');
  // Chip de campaña: los días que quedan para el 26-S, encima de la pregunta.
  const chip = dias == null ? '' : `
      <div style="align-self:flex-start; padding:10px 22px; border-radius:999px; background:rgba(180,83,9,.9);
        border:2px solid rgba(251,191,36,.8); font-size:24px; font-weight:800; letter-spacing:1.5px; color:#FEF3C7;">
        ⏳ ${dias === 0 ? 'HOY ES EL EXAMEN' : dias === 1 ? 'MAÑANA ES EL EXAMEN' : `QUEDAN ${dias} DÍAS · 26-S`}</div>`;
  return shell(`
    <div style="height:100%; display:flex; flex-direction:column; justify-content:center; gap:30px; padding:0 8px;">
      <div style="align-self:flex-start; padding:12px 26px; border-radius:999px; background:linear-gradient(90deg,#1D4ED8,#3B82F6);
        font-size:26px; font-weight:800; letter-spacing:2px;">PREGUNTA REAL DE EXAMEN</div>${chip}
      <div style="font-size:52px; font-weight:800; line-height:1.2; text-shadow:0 4px 24px rgba(0,0,0,.8);
        background:rgba(7,13,31,.72); padding:32px 36px; border-radius:26px;">${escaparHtml(p.enunciado)}</div>
      ${ops}
      <div style="text-align:center; font-size:32px; font-weight:800; color:#93C5FD; text-shadow:0 2px 12px rgba(0,0,0,.9); margin-top:10px;">La respuesta, al final 👀</div>
    </div>`, { alto: 1920, transparente: true });
}

export function overlayReelRespuesta(p) {
  const correcta = p.opciones.find(o => o.correcta);
  return shell(`
    <div style="height:100%; display:flex; flex-direction:column; justify-content:center; gap:36px;">
      <div style="align-self:center; padding:14px 30px; border-radius:999px; background:linear-gradient(90deg,#047857,#10B981); font-size:30px; font-weight:800; letter-spacing:2px;">RESPUESTA ✓</div>
      <div style="font-size:58px; font-weight:800; line-height:1.25; text-align:center; background:rgba(7,13,31,.85);
        padding:44px 40px; border-radius:30px; border:3px solid #10B981;">${escaparHtml(correcta?.texto ?? '')}</div>
      <div style="text-align:center; font-size:36px; font-weight:800; background:rgba(7,13,31,.85); padding:30px 36px; border-radius:24px;">
        📲 <span style="color:#60A5FA">+45.000 preguntas más</span> en <span style="color:#7CB1FF">blucop.es</span></div>
    </div>`, { alto: 1920, transparente: true });
}

// ── Post de motivación (imagen de tarde) ───────────────────────────────────
// Imagen 4:5 (1080x1350): fondo generado con IA a sangre completa (o uno de los 6 diseños
// de marca si la IA no está disponible) + viñeta para legibilidad + la frase en grande.
// La tipografía SIEMPRE la pone el motor, nunca la IA: así no se publican erratas.
export function slideMotivacion(frase, { fondoB64 = null, variante = 0 } = {}) {
  const t = String(frase).trim();
  const tam = t.length > 92 ? 54 : (t.length > 62 ? 62 : 72);
  const fondo = fondoB64
    ? `<div style="position:absolute; inset:0; background:url(${fondoB64}) center/cover;"></div>`
    : FONDOS_CSS[((variante % FONDOS_CSS.length) + FONDOS_CSS.length) % FONDOS_CSS.length]();
  return shell(`
    ${fondo}${grano()}${vineta()}
    <div style="position:absolute; inset:0; background:radial-gradient(ellipse 105% 62% at 50% 50%, rgba(4,9,22,.55) 0%, rgba(4,9,22,.22) 55%, transparent 100%);"></div>
    <div style="position:relative; height:100%; display:flex; flex-direction:column; align-items:center; justify-content:center; text-align:center; gap:42px; padding:0 22px;">
      <div style="padding:13px 30px; border-radius:999px; background:rgba(7,13,31,.68); border:2px solid rgba(96,165,250,.5);
        font-size:24px; font-weight:800; letter-spacing:3px; color:#93C5FD;">MENTALIDAD DE OPOSITOR</div>
      <div style="font-size:${tam}px; font-weight:800; line-height:1.26; letter-spacing:-.5px;
        text-shadow:0 4px 30px rgba(0,0,0,.9), 0 1px 6px rgba(0,0,0,.8);">${escaparHtml(t)}</div>
      <div style="width:130px; height:5px; border-radius:99px; background:linear-gradient(90deg,#1D4ED8,#60A5FA); box-shadow:0 2px 18px rgba(59,130,246,.7);"></div>
    </div>
    <div style="position:absolute; left:0; right:0; bottom:56px; display:flex; align-items:center; justify-content:center; gap:15px;
      font-size:27px; font-weight:800; color:#CFE0FF; text-shadow:0 2px 12px rgba(0,0,0,.9);">
      <img src="${LOGO}" style="width:50px; height:50px; object-fit:contain; filter:drop-shadow(0 4px 16px rgba(59,130,246,.6));">
      <span>@blucop_app · blucop.es</span></div>`,
    { alto: 1350 });
}

// Fondos de marca del reel de motivación: 6 diseños abstractos (decisión del usuario del
// 2026-08-11: nada de b-roll del anuncio, solo estética propia). Reglas de diseño: paleta
// navy + azul BluCop, el CENTRO queda en calma (ahí va la frase del overlay), el interés
// visual vive en bordes y esquinas, y todo es CSS/SVG determinista (mismo render en Mac
// y en el runner de Linux). El movimiento lo pone zoompan después.
const GRANO_SVG = encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='300' height='300'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2'/><feColorMatrix type='saturate' values='0'/></filter><rect width='300' height='300' filter='url(#n)' opacity='0.55'/></svg>`);
const grano = (op = .07) => `<div style="position:absolute; inset:0; opacity:${op};
  background:url("data:image/svg+xml,${GRANO_SVG}");"></div>`;
const vineta = () => `<div style="position:absolute; inset:0;
  background:radial-gradient(ellipse 115% 80% at 50% 48%, transparent 55%, rgba(2,5,14,.55) 100%);"></div>`;

const FONDOS_CSS = [
  // 0 · Aurora: cortinas de luz azul-cian cayendo en diagonal, con borde definido.
  () => `
    <div style="position:absolute; left:-24%; top:-30%; width:88%; height:120%; transform:rotate(24deg); transform-origin:top;
      background:linear-gradient(90deg, transparent, rgba(56,189,248,.42) 30%, rgba(96,165,250,.50) 50%, rgba(37,99,235,.28) 72%, transparent); filter:blur(34px);"></div>
    <div style="position:absolute; left:24%; top:-34%; width:60%; height:115%; transform:rotate(24deg); transform-origin:top;
      background:linear-gradient(90deg, transparent, rgba(147,197,253,.36) 45%, rgba(59,130,246,.22) 70%, transparent); filter:blur(26px);"></div>
    <div style="position:absolute; right:-30%; top:-26%; width:64%; height:110%; transform:rotate(24deg); transform-origin:top;
      background:linear-gradient(90deg, transparent, rgba(34,211,238,.26) 45%, transparent); filter:blur(30px);"></div>
    <div style="position:absolute; left:0; right:0; bottom:-14%; height:38%;
      background:radial-gradient(ellipse 80% 100% at 50% 100%, rgba(37,99,235,.40), transparent 75%);"></div>`,
  // 1 · Haz de luz: foco cenital nítido entrando desde arriba, como el flexo de madrugada,
  // con charco de luz abajo. El cono son dos triángulos CSS superpuestos (clip-path).
  () => `
    <div style="position:absolute; left:50%; top:-4%; width:8%; height:6%; transform:translateX(-50%); border-radius:50%;
      background:radial-gradient(ellipse, rgba(226,240,255,.95), rgba(147,197,253,.4) 60%, transparent); filter:blur(6px);"></div>
    <div style="position:absolute; left:14%; top:-2%; width:72%; height:78%;
      clip-path:polygon(46% 0%, 54% 0%, 100% 100%, 0% 100%);
      background:linear-gradient(180deg, rgba(191,219,254,.55), rgba(96,165,250,.18) 55%, transparent 92%); filter:blur(14px);"></div>
    <div style="position:absolute; left:28%; top:-2%; width:44%; height:80%;
      clip-path:polygon(44% 0%, 56% 0%, 100% 100%, 0% 100%);
      background:linear-gradient(180deg, rgba(226,240,255,.50), rgba(147,197,253,.16) 60%, transparent 94%); filter:blur(10px);"></div>
    <div style="position:absolute; left:10%; bottom:14%; width:80%; height:9%; border-radius:50%;
      background:radial-gradient(ellipse, rgba(96,165,250,.42), rgba(59,130,246,.14) 60%, transparent 80%); filter:blur(16px);"></div>`,
  // 2 · Motas: polvo en suspensión sobre un resplandor profundo (posiciones deterministas).
  () => {
    let motas = '';
    for (let i = 0; i < 46; i++) {
      const x = (i * 137.5) % 100, y = (i * 73.3 + 11) % 100;
      const r = 2 + ((i * 7) % 9), op = (18 + ((i * 13) % 32)) / 100;
      const enc = y < 62 && y > 30 && x > 18 && x < 82 ? .35 : 1; // el centro, más despejado
      motas += `<div style="position:absolute; left:${x}%; top:${y}%; width:${r}px; height:${r}px;
        border-radius:50%; background:rgba(147,197,253,${(op * enc).toFixed(2)});
        box-shadow:0 0 ${r * 3}px rgba(96,165,250,${(op * enc * .8).toFixed(2)});"></div>`;
    }
    return `
    <div style="position:absolute; left:-20%; top:55%; width:140%; height:70%;
      background:radial-gradient(ellipse 55% 45% at 50% 45%, rgba(37,99,235,.30), transparent 70%); filter:blur(30px);"></div>
    ${motas}`;
  },
  // 3 · Ondas: montañas de luz difuminadas en el tercio inferior bajo un cielo con
  // estrellas escasas; los rellenos van con gradiente (los planos quedaban de cartel).
  () => {
    let estrellas = '';
    for (let i = 0; i < 14; i++) {
      const x = (i * 149.7 + 23) % 100, y = (i * 37.9 + 5) % 42;
      estrellas += `<div style="position:absolute; left:${x}%; top:${y}%; width:3px; height:3px; border-radius:50%;
        background:rgba(191,219,254,.7); box-shadow:0 0 8px rgba(147,197,253,.8);"></div>`;
    }
    return `${estrellas}
    <div style="position:absolute; left:0; right:0; top:52%; height:4px;
      background:linear-gradient(90deg, transparent 5%, rgba(147,197,253,.8) 50%, transparent 95%); filter:blur(3px);"></div>
    <div style="position:absolute; left:0; right:0; top:38%; height:15%;
      background:radial-gradient(ellipse 55% 100% at 50% 100%, rgba(96,165,250,.35), transparent 75%); filter:blur(10px);"></div>
    <svg style="position:absolute; left:0; bottom:0; width:100%; height:47%;" viewBox="0 0 1080 900" preserveAspectRatio="none">
      <defs>
        <linearGradient id="g1" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="rgba(96,165,250,.55)"/><stop offset="1" stop-color="rgba(30,64,175,.05)"/>
        </linearGradient>
        <linearGradient id="g2" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="rgba(59,130,246,.45)"/><stop offset="1" stop-color="rgba(23,37,84,.10)"/>
        </linearGradient>
        <linearGradient id="g3" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="rgba(15,26,58,.95)"/><stop offset="1" stop-color="rgba(5,9,26,.98)"/>
        </linearGradient>
      </defs>
      <path d="M0,220 C260,140 420,340 700,260 C880,210 990,280 1080,240 L1080,900 L0,900 Z" fill="url(#g1)" style="filter:blur(6px)"/>
      <path d="M0,420 C300,340 520,540 780,440 C920,390 1010,450 1080,425 L1080,900 L0,900 Z" fill="url(#g2)" style="filter:blur(4px)"/>
      <path d="M0,640 C280,570 560,730 820,640 C950,600 1030,650 1080,635 L1080,900 L0,900 Z" fill="url(#g3)"/>
    </svg>`;
  },
  // 4 · Anillos: dos aros enormes descentrados, geometría mínima con brillo detrás.
  () => `
    <div style="position:absolute; right:-42%; top:-16%; width:1000px; height:1000px; border-radius:50%;
      background:radial-gradient(circle, rgba(59,130,246,.22), transparent 62%);"></div>
    <div style="position:absolute; right:-38%; top:-12%; width:900px; height:900px; border-radius:50%;
      border:3px solid rgba(147,197,253,.35); box-shadow:0 0 90px rgba(59,130,246,.35), inset 0 0 90px rgba(59,130,246,.18);"></div>
    <div style="position:absolute; left:-30%; bottom:-20%; width:760px; height:760px; border-radius:50%;
      border:2px solid rgba(96,165,250,.22); box-shadow:0 0 70px rgba(37,99,235,.28);"></div>
    <div style="position:absolute; left:-26%; bottom:-16%; width:660px; height:660px; border-radius:50%;
      background:radial-gradient(circle, rgba(30,64,175,.26), transparent 65%);"></div>`,
  // 5 · Trazado: líneas diagonales finas tipo placa cepillada con luz de canto arriba.
  () => `
    <div style="position:absolute; inset:0; opacity:.5;
      background:repeating-linear-gradient(115deg, transparent 0px, transparent 26px, rgba(96,165,250,.07) 27px, transparent 28px);"></div>
    <div style="position:absolute; inset:0; opacity:.4;
      background:repeating-linear-gradient(115deg, transparent 0px, transparent 90px, rgba(147,197,253,.10) 92px, transparent 95px);"></div>
    <div style="position:absolute; left:0; right:0; top:0; height:30%;
      background:linear-gradient(180deg, rgba(59,130,246,.22), transparent 80%);"></div>
    <div style="position:absolute; left:-10%; top:8%; width:120%; height:8%; transform:rotate(-25deg);
      background:linear-gradient(90deg, transparent, rgba(191,219,254,.20), transparent); filter:blur(30px);"></div>
    <div style="position:absolute; left:0; right:0; bottom:-12%; height:34%;
      background:radial-gradient(ellipse 75% 100% at 50% 100%, rgba(30,64,175,.30), transparent 78%);"></div>`,
];

export const NUM_FONDOS_MOTIVACION = FONDOS_CSS.length;

export function fondoMotivacion(variante = 0) {
  const v = FONDOS_CSS[((variante % FONDOS_CSS.length) + FONDOS_CSS.length) % FONDOS_CSS.length];
  return shell(`${v()}${grano()}${vineta()}`, { alto: 1920 });
}

// ── Campaña 26-S · cuenta atrás de la tarde (imagen 4:5) ───────────────────
// Número gigante + dato útil del día. Reutiliza el pozo de fondos IA de motivación
// (mismo parámetro fondoB64); sin pozo, cae a los diseños CSS igual que motivación.
export function slideCuentaAtras(dias, dato, { fondoB64 = null, variante = 0 } = {}) {
  const fondo = fondoB64
    ? `<div style="position:absolute; inset:0; background:url(${fondoB64}) center/cover;"></div>`
    : FONDOS_CSS[((variante % FONDOS_CSS.length) + FONDOS_CSS.length) % FONDOS_CSS.length]();
  // Ojo: la tarde del día 0 el examen YA ha pasado (el post sale a las 21:15).
  const cifra = dias === 0
    ? `<div style="font-size:110px; font-weight:800; line-height:1.05; letter-spacing:-2px;">SE ACABÓ 💙</div>`
    : dias === 1
      ? `<div style="font-size:110px; font-weight:800; line-height:1.05; letter-spacing:-2px;">MAÑANA<br>ES EL DÍA</div>`
      : `<div style="display:flex; align-items:baseline; gap:26px; justify-content:center;">
          <span style="font-size:340px; font-weight:800; line-height:.9; letter-spacing:-10px;
            text-shadow:0 10px 60px rgba(0,0,0,.9); background:linear-gradient(180deg,#BFDBFE,#3B82F6);
            -webkit-background-clip:text; background-clip:text; color:transparent;
            filter:drop-shadow(0 6px 30px rgba(59,130,246,.55));">${dias}</span>
          <span style="font-size:58px; font-weight:800; color:#DBEAFE; text-shadow:0 4px 24px rgba(0,0,0,.9);">DÍAS</span>
        </div>`;
  return shell(`
    ${fondo}${grano()}${vineta()}
    <div style="position:absolute; inset:0; background:radial-gradient(ellipse 105% 68% at 50% 46%, rgba(4,9,22,.6) 0%, rgba(4,9,22,.28) 55%, transparent 100%);"></div>
    <div style="position:relative; height:100%; display:flex; flex-direction:column; align-items:center; justify-content:center; text-align:center; gap:34px; padding:0 26px;">
      <div style="padding:13px 30px; border-radius:999px; background:rgba(7,13,31,.7); border:2px solid rgba(251,191,36,.6);
        font-size:24px; font-weight:800; letter-spacing:3px; color:#FDE68A;">CUENTA ATRÁS · EXAMEN 26-S</div>
      ${cifra}
      ${dias > 1 ? `<div style="font-size:30px; font-weight:700; color:#C7D8F8; text-shadow:0 2px 14px rgba(0,0,0,.9);">para el examen de Escala Básica</div>` : ''}
      <div style="margin-top:14px; max-width:920px; padding:34px 40px; border-radius:26px; background:rgba(7,13,31,.78);
        border:2px solid rgba(96,165,250,.4); text-align:left;">
        <div style="font-size:23px; font-weight:800; letter-spacing:2.5px; color:#93C5FD; margin-bottom:12px;">📌 EL DATO DE HOY</div>
        <div style="font-size:36px; font-weight:800; line-height:1.25;">${escaparHtml(dato.t)}</div>
        <div style="font-size:28px; font-weight:600; line-height:1.45; color:#DBEAFE; margin-top:14px;">${escaparHtml(dato.d)}</div>
      </div>
    </div>
    <div style="position:absolute; left:0; right:0; bottom:52px; display:flex; align-items:center; justify-content:center; gap:15px;
      font-size:26px; font-weight:800; color:#CFE0FF; text-shadow:0 2px 12px rgba(0,0,0,.9);">
      <img src="${LOGO}" style="width:48px; height:48px; object-fit:contain; filter:drop-shadow(0 4px 16px rgba(59,130,246,.6));">
      <span>@blucop_app · exámenes oficiales en blucop.es/examenes</span></div>`,
    { alto: 1350 });
}

// ── Especial: anuncio del apartado de exámenes en PDF (2026-08-28) ─────────
// Portada del lanzamiento de blucop.es/examenes. La usa el especial
// generar-anuncio-examenes.mjs (fuera del calendario, como las instrucciones).
export function slideAnuncioExamenes(dias) {
  return shell(`${cabecera()}
    <div style="flex:1; display:flex; flex-direction:column; justify-content:center;">
      <div class="insignia verde" style="margin-top:0;">YA DISPONIBLE · GRATIS</div>
      <div class="titulo" style="font-size:64px;">Los <span class="azul">exámenes oficiales</span> de Policía Nacional, en PDF</div>
      <div style="margin-top:32px; font-size:35px; line-height:1.45; color:#C7D8F8; font-weight:600;">
        Las 5 últimas convocatorias de Escala Básica (2021-2025), completas: para hacerlas en papel
        y resueltas con cada pregunta explicada.</div>
      <div style="align-self:flex-start; margin-top:40px; padding:18px 32px; border-radius:20px;
        background:linear-gradient(90deg,#1D4ED8,#3B82F6); font-size:34px; font-weight:800;
        box-shadow:0 8px 32px rgba(59,130,246,.45);">blucop.es/examenes</div>
      ${dias != null ? `<div style="margin-top:30px; font-size:28px; font-weight:700; color:#FDE68A;">⏳ Quedan ${dias} días para el examen del 26-S</div>` : ''}
    </div>
    ${pie('@blucop_app · <strong>Oposición Policía Nacional</strong>', 'Qué incluye')}`);
}

// ── Campaña 26-S · gancho "el examen resuelto el mismo día" (carrusel) ─────
export function slideGanchoPortada(dias) {
  const chip = dias === 0 ? 'HOY ES EL DÍA · MUCHA SUERTE' : dias === 1 ? 'MAÑANA ES EL DÍA' : `QUEDAN ${dias} DÍAS PARA EL 26-S`;
  const titulo = dias === 0
    ? `Hoy te examinas.<br>Esta tarde, <span class="azul">el examen resuelto aquí</span>.`
    : `El 26-S publicamos el <span class="azul">examen oficial resuelto</span> el mismo día`;
  const sub = dias === 0
    ? 'Nada más salir: todas las preguntas con su respuesta y el desarrollo de por qué, gratis, en blucop.es/examenes.'
    : 'Cada pregunta con su respuesta correcta y el desarrollo de por qué, gratis, en blucop.es/examenes. Sin esperar a la plantilla.';
  return shell(`${cabecera()}
    <div style="flex:1; display:flex; flex-direction:column; justify-content:center;">
      <div class="insignia ambar" style="margin-top:0;">⏳ ${chip}</div>
      <div class="titulo" style="font-size:66px;">${titulo}</div>
      <div style="margin-top:34px; font-size:35px; line-height:1.45; color:#C7D8F8; font-weight:600;">${sub}</div>
    </div>
    ${pie('@blucop_app · <strong>Oposición Policía Nacional</strong>', 'Y hay más')}`);
}

export function slideGanchoPdfs() {
  const filas = [
    ['📄', 'Exámenes oficiales 2021-2025', 'los 5 completos, 100 preguntas cada uno'],
    ['🖨️', 'Para hacer en papel', 'con casillas para practicar o limpio, como el cuadernillo oficial'],
    ['✅', 'Versión RESUELTA', 'respuesta marcada + explicación + dónde lo dice la ley'],
    ['🆓', 'Gratis, sin registro', 'en blucop.es/examenes'],
  ].map(([ico, fuerte, resto]) => `
    <div style="display:flex; align-items:center; gap:24px; padding:26px 30px; border-radius:22px;
      background:rgba(30,58,138,.32); border:2px solid rgba(96,165,250,.28); font-size:31px; font-weight:600; line-height:1.35;">
      <span style="font-size:44px;">${ico}</span><span><strong style="color:#fff; font-weight:800;">${fuerte}</strong> · ${resto}</span></div>`).join('');
  return shell(`${cabecera()}
    <div class="insignia">MIENTRAS LLEGA EL 26-S</div>
    <div class="titulo" style="font-size:58px;">Entrena con los <span class="azul">exámenes de verdad</span></div>
    <div style="display:flex; flex-direction:column; gap:20px; margin-top:44px;">${filas}</div>
    ${pie('blucop.es/examenes · <strong>PDF gratis</strong>', 'Antes de irte')}`);
}

// ── Campaña 26-S · ranking "lo que más cae" (datos reales de 5 exámenes) ───
export function slideLoQueMasCae({ ranking, total }) {
  const max = Math.max(...ranking.map(r => r.n));
  const filas = ranking.map((r, i) => `
    <div style="display:flex; align-items:center; gap:22px;">
      <div style="min-width:52px; height:52px; border-radius:50%; background:linear-gradient(135deg,${i === 0 ? '#B45309,#F59E0B' : '#1D4ED8,#3B82F6'});
        display:flex; align-items:center; justify-content:center; font-weight:800; font-size:26px;">${i + 1}</div>
      <div style="flex:1;">
        <div style="font-size:30px; font-weight:800; line-height:1.2;">Tema ${r.tema}${r.titulo ? ` · ${escaparHtml(recortar(r.titulo, 42))}` : ''}</div>
        <div style="margin-top:10px; height:18px; border-radius:99px; background:rgba(15,23,42,.6); overflow:hidden;">
          <div style="width:${Math.round(r.n / max * 100)}%; height:100%; border-radius:99px;
            background:linear-gradient(90deg,#1D4ED8,#60A5FA); box-shadow:0 0 18px rgba(59,130,246,.6);"></div></div>
      </div>
      <div style="font-size:32px; font-weight:800; color:#93C5FD; min-width:118px; text-align:right;">${r.n} preg.</div>
    </div>`).join('');
  return shell(`${cabecera()}
    <div class="insignia">LO QUE MÁS CAE 📊</div>
    <div class="titulo" style="font-size:52px;">Los ${ranking.length} temas con más preguntas en los <span class="azul">últimos 5 exámenes oficiales</span></div>
    <div style="display:flex; flex-direction:column; gap:26px; margin-top:44px;">${filas}</div>
    <div style="margin-top:34px; font-size:26px; color:#8FAEE8; font-weight:600;">Sobre ${total} preguntas oficiales de Escala Básica (2021-2025). Fuente: banco BluCop.</div>
    ${pie('🔖 Guárdalo: es tu orden de repaso', 'Antes de irte')}`);
}

export function recortar(s, n) {
  s = String(s ?? '').trim();
  return s.length <= n ? s : s.slice(0, n - 1).trimEnd() + '…';
}

// Como recortar, pero corta en el final de una frase si lo hay pasada la mitad del tope:
// "…No la confundas c…" queda peor que parar en el punto anterior.
export function recortarFrase(s, n) {
  s = String(s ?? '').trim();
  if (s.length <= n) return s;
  const trozo = s.slice(0, n);
  const fin = Math.max(trozo.lastIndexOf('. '), trozo.lastIndexOf('; '), trozo.lastIndexOf(': '));
  if (fin >= n * 0.5) return trozo.slice(0, fin + 1).trim();
  return recortar(s, n);
}

// ── Campaña 26-S · HISTORIA semanal (1080x1920) ────────────────────────────
// Recordatorio de que el examen oficial se publica RESUELTO el mismo día. Va en stories
// (24 h de vida), una vez por semana, así que es la pieza más agresiva de la campaña:
// número gigante, un solo mensaje y la URL en grande.
//
// Zonas seguras de Instagram: la interfaz se come ~180 px arriba (foto de perfil) y
// ~320 px abajo (barra de respuesta). Todo el contenido vive entre medias a propósito.
//
// Con el examen ya pasado (dias <= 0) cambia sola a "ya está publicado": así la historia
// semanal sigue teniendo sentido el resto del año sin tocar nada.
export function slideHistoriaExamen(dias, { fondoB64 = null, variante = 0 } = {}) {
  const pasado = dias <= 0;
  const fondo = fondoB64
    ? `<div style="position:absolute; inset:0; background:url(${fondoB64}) center/cover;"></div>`
    : FONDOS_CSS[((variante % FONDOS_CSS.length) + FONDOS_CSS.length) % FONDOS_CSS.length]();

  const chip = pasado
    ? { texto: '✅ YA DISPONIBLE · GRATIS', borde: 'rgba(52,211,153,.75)', color: '#A7F3D0' }
    : { texto: `⏳ EXAMEN ESCALA BÁSICA · 26-S`, borde: 'rgba(251,191,36,.7)', color: '#FDE68A' };

  // El bloque grande: cuenta atrás antes del examen, sello de publicado después.
  const cifra = pasado
    ? `<div style="font-size:120px; font-weight:800; line-height:.98; letter-spacing:-4px;
         background:linear-gradient(180deg,#D1FAE5,#10B981); -webkit-background-clip:text; background-clip:text;
         color:transparent; filter:drop-shadow(0 8px 34px rgba(16,185,129,.5));">PUBLICADO</div>`
    : dias === 1
      ? `<div style="font-size:132px; font-weight:800; line-height:.98; letter-spacing:-4px;
           background:linear-gradient(180deg,#FEF3C7,#F59E0B); -webkit-background-clip:text; background-clip:text;
           color:transparent; filter:drop-shadow(0 8px 34px rgba(245,158,11,.55));">MAÑANA</div>`
      : `<div style="display:flex; align-items:baseline; justify-content:center; gap:24px;">
          <span style="font-size:360px; font-weight:800; line-height:.84; letter-spacing:-16px;
            background:linear-gradient(180deg,#EFF6FF 6%,#93C5FD 46%,#2563EB 100%);
            -webkit-background-clip:text; background-clip:text; color:transparent;
            filter:drop-shadow(0 10px 44px rgba(59,130,246,.6));">${dias}</span>
          <span style="margin-left:22px; font-size:64px; font-weight:800; color:#DBEAFE; letter-spacing:1px;
            text-shadow:0 4px 22px rgba(0,0,0,.9);">DÍAS</span>
        </div>`;

  const titular = pasado
    ? `El examen oficial,<br><span style="color:#6EE7B7;">resuelto pregunta a pregunta</span>`
    : `Ese día publicamos el<br><span style="color:#7CB1FF;">examen oficial RESUELTO</span>`;

  const sub = pasado
    ? 'Las 100 preguntas con su respuesta y el desarrollo de por qué. Gratis, sin registro.'
    : 'El mismo 26-S, nada más salir del examen. Las 100 preguntas con su respuesta y el porqué de cada una.';

  const puntos = [
    ['📄', '100 preguntas'],
    ['✅', 'Con el porqué'],
    ['🎁', 'Gratis'],
  ].map(([ico, txt]) => `
    <div style="display:flex; align-items:center; gap:14px; padding:20px 28px; border-radius:20px;
      background:rgba(7,13,31,.72); border:2px solid rgba(96,165,250,.32); font-size:30px; font-weight:700;
      color:#E6EEFF; white-space:nowrap;">
      <span style="font-size:36px;">${ico}</span><span>${txt}</span></div>`).join('');

  return shell(`
    ${fondo}${grano(.09)}${vineta()}
    <div style="position:absolute; inset:0; background:radial-gradient(ellipse 110% 60% at 50% 42%, rgba(4,9,22,.68) 0%, rgba(4,9,22,.34) 58%, transparent 100%);"></div>
    <div style="position:absolute; left:0; right:0; top:0; height:300px; background:linear-gradient(180deg, rgba(4,9,22,.85), transparent);"></div>
    <div style="position:absolute; left:0; right:0; bottom:0; height:420px; background:linear-gradient(0deg, rgba(4,9,22,.92), transparent);"></div>

    <div style="position:relative; height:100%; padding:190px 64px 300px; display:flex; flex-direction:column;
      align-items:center; text-align:center;">

      <div style="display:flex; align-items:center; gap:16px;">
        <img src="${LOGO}" style="width:62px; height:62px; object-fit:contain; filter:drop-shadow(0 4px 18px rgba(59,130,246,.7));">
        <span style="font-size:34px; font-weight:800; letter-spacing:-.5px; text-shadow:0 2px 14px rgba(0,0,0,.9);">BluCop</span>
      </div>

      <div style="margin-top:34px; padding:15px 34px; border-radius:999px; background:rgba(7,13,31,.78);
        border:2px solid ${chip.borde}; font-size:26px; font-weight:800; letter-spacing:3px; color:${chip.color};">
        ${chip.texto}</div>

      <div style="margin-top:auto;">${cifra}</div>

      <div style="margin-top:48px; font-size:60px; font-weight:800; line-height:1.14; letter-spacing:-1.5px;
        text-shadow:0 4px 26px rgba(0,0,0,.95);">${titular}</div>

      <div style="margin-top:24px; max-width:880px; font-size:31px; font-weight:600; line-height:1.4; color:#CFE0FF;
        text-shadow:0 2px 16px rgba(0,0,0,.95);">${sub}</div>

      <div style="display:flex; gap:16px; margin-top:38px;">${puntos}</div>

      <div style="margin-top:auto; padding:26px 52px; border-radius:26px;
        background:linear-gradient(90deg,#1D4ED8,#3B82F6); font-size:46px; font-weight:800; letter-spacing:-.5px;
        box-shadow:0 14px 54px rgba(59,130,246,.6); border:2px solid rgba(191,219,254,.5);">
        blucop.es/examenes</div>

      <div style="margin-top:26px; font-size:28px; font-weight:700; color:#9FBCF0; letter-spacing:1px;
        text-shadow:0 2px 14px rgba(0,0,0,.9);">@blucop_app · link en la bio</div>
    </div>`,
    { alto: 1920 });
}

// ── Aviso puntual (incidencia resuelta, cambios de servicio…) · imagen única ─
export function slideAviso({ insignia, titulo, texto, puntos = [], pieTexto }) {
  const filas = puntos.map(([ico, fuerte, resto]) => `
    <div style="display:flex; align-items:center; gap:24px; padding:24px 30px; border-radius:22px;
      background:rgba(30,58,138,.32); border:2px solid rgba(96,165,250,.28); font-size:31px; font-weight:600; line-height:1.4;">
      <span style="font-size:42px;">${ico}</span><span><strong style="color:#fff; font-weight:800;">${escaparHtml(fuerte)}</strong> ${escaparHtml(resto)}</span></div>`).join('');
  return shell(`${cabecera()}
    <div style="flex:1; display:flex; flex-direction:column; justify-content:center;">
      <div class="insignia verde" style="margin-top:0;">${escaparHtml(insignia)}</div>
      <div class="titulo" style="font-size:66px;">${titulo}</div>
      <div style="margin-top:28px; font-size:34px; line-height:1.45; color:#C7D8F8; font-weight:600;">${escaparHtml(texto)}</div>
      <div style="display:flex; flex-direction:column; gap:20px; margin-top:48px;">${filas}</div>
    </div>
    ${pie(pieTexto)}`);
}

// ── Día del examen 26-S-2026 · "ya está publicado" (carrusel especial) ─────
// Lo usa generar-examen-publicado.mjs nada más subir el examen de 2026
// resuelto a blucop.es/examenes. Portada + qué incluye + cierre estándar.
export function slideExamenPublicado() {
  return shell(`${cabecera()}
    <div style="flex:1; display:flex; flex-direction:column; justify-content:center;">
      <div class="insignia verde" style="margin-top:0;">✅ YA DISPONIBLE · GRATIS</div>
      <div class="titulo" style="font-size:66px;">El examen de hoy, <span class="azul">resuelto pregunta a pregunta</span></div>
      <div style="margin-top:32px; font-size:35px; line-height:1.45; color:#C7D8F8; font-weight:600;">
        Escala Básica 2026: las 100 preguntas con su respuesta correcta y el porqué de cada una,
        la plantilla de corrección y un corrector para saber tu nota ahora mismo.</div>
      <div style="align-self:flex-start; margin-top:40px; padding:18px 32px; border-radius:20px;
        background:linear-gradient(90deg,#1D4ED8,#3B82F6); font-size:34px; font-weight:800;
        box-shadow:0 8px 32px rgba(59,130,246,.45);">blucop.es/examenes</div>
      <div style="margin-top:30px; font-size:28px; font-weight:700; color:#FDE68A;">Publicado el mismo día del examen, como prometimos.</div>
    </div>
    ${pie('@blucop_app · <strong>Oposición Policía Nacional</strong>', 'Qué incluye')}`);
}

export function slideExamenPublicadoIncluye() {
  const filas = [
    ['✅', 'Resuelto y desarrollado', 'cada pregunta con su respuesta y dónde lo dice la ley'],
    ['🧮', 'Corrector online', 'marca tus respuestas y sabrás tu nota sobre 10 al momento'],
    ['📋', 'Plantilla de corrección', 'una hoja, como la oficial'],
    ['📄', 'PDF para hacerlo', 'limpio o con casillas, para quien no se presentó'],
    ['🎁', 'Gratis, sin registro', 'en blucop.es/examenes'],
  ].map(([ico, fuerte, resto]) => `
    <div style="display:flex; align-items:center; gap:24px; padding:24px 30px; border-radius:22px;
      background:rgba(30,58,138,.32); border:2px solid rgba(96,165,250,.28); font-size:30px; font-weight:600; line-height:1.35;">
      <span style="font-size:42px;">${ico}</span><span><strong style="color:#fff; font-weight:800;">${fuerte}</strong> · ${resto}</span></div>`).join('');
  return shell(`${cabecera()}
    <div class="insignia">EXAMEN ESCALA BÁSICA 2026</div>
    <div class="titulo" style="font-size:58px;">¿Cómo te ha ido? <span class="azul">Compruébalo ya</span></div>
    <div style="display:flex; flex-direction:column; gap:18px; margin-top:40px;">${filas}</div>
    ${pie('blucop.es/examenes · <strong>examen 2026 resuelto</strong>', 'Antes de irte')}`);
}


// ══════════════════════════════════════════════════════════════════════════
// Calendario desde el 2026-10-08: carruseles LARGOS (6-8 slides). Las métricas de
// agosto-octubre decían lo mismo cada semana: carruseles de 2 slides con 5-15 de alcance y
// ni un guardado. Los carruseles que funcionan en el nicho (y lo que Instagram premia en
// 2026) son los que se guardan para repasar: una promesa en la portada, valor repartido
// en 5-6 slides y un cierre con petición de guardado/envío.
// ══════════════════════════════════════════════════════════════════════════

// ── "¿Aprobarías?" · 5 preguntas oficiales ────────────────────────────────
export function slidePortadaTest({ anios = [], n = 5 } = {}) {
  const rango = anios.length ? `${Math.min(...anios)}-${Math.max(...anios)}` : 'oficiales';
  const bolas = Array.from({ length: n }, (_, i) => `
    <div style="width:92px; height:92px; border-radius:50%; display:flex; align-items:center; justify-content:center; font-size:40px; font-weight:800;
      background:${i === 0 ? 'linear-gradient(135deg,#1D4ED8,#3B82F6)' : 'rgba(30,58,138,.45)'}; border:2px solid rgba(96,165,250,.45);">${i + 1}</div>`).join('');
  return shell(`${cabecera()}
    <div style="flex:1; display:flex; flex-direction:column; justify-content:center;">
      <div class="insignia" style="margin-top:0;">TEST EXPRÉS · EXÁMENES ${escaparHtml(rango)}</div>
      <div class="titulo" style="font-size:96px; line-height:1.02; margin-top:40px;">¿Aprobarías<br><span class="azul">hoy</span>?</div>
      <div style="margin-top:36px; font-size:38px; line-height:1.45; color:#C7D8F8; font-weight:600;">${n} preguntas <strong>literales</strong> de exámenes oficiales de Escala Básica. Sin mirar la solución hasta el final.</div>
      <div style="display:flex; gap:18px; margin-top:52px;">${bolas}</div>
      <div style="margin-top:44px; font-size:30px; font-weight:700; color:#8FAEE8;">Apunta tus letras. Las soluciones, en la penúltima slide.</div>
    </div>
    ${pie('Desliza para empezar', 'Pregunta 1')}`);
}

export function slidePreguntaNumerada(p, i, n) {
  const ops = p.opciones.map((o, k) => `
    <div style="display:flex; gap:22px; align-items:center; padding:22px 28px; border-radius:20px;
      background:rgba(30,58,138,.35); border:2px solid rgba(96,165,250,.3); font-size:${p.opciones.some(x => x.texto.length > 60) ? 29 : 32}px; font-weight:600; line-height:1.3;">
      <span style="min-width:52px;height:52px;border-radius:14px;background:#1D4ED8;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:28px;">${LETRAS[k]}</span>
      <span>${escaparHtml(o.texto)}</span></div>`).join('');
  const puntos = Array.from({ length: n }, (_, k) => `<span style="width:${k === i ? 44 : 16}px; height:16px; border-radius:99px; background:${k === i ? '#60A5FA' : 'rgba(96,165,250,.3)'};"></span>`).join('');
  return shell(`${cabecera()}
    <div style="display:flex; align-items:center; justify-content:space-between; margin-top:44px;">
      <div class="insignia" style="margin-top:0;">PREGUNTA ${i + 1} DE ${n}${p.anio_examen ? ` · EXAMEN ${p.anio_examen}` : ''}</div>
      <div style="display:flex; gap:8px; align-items:center;">${puntos}</div></div>
    <div style="flex:1; display:flex; flex-direction:column; justify-content:center;">
      <div class="titulo" style="font-size:${p.enunciado.length > 120 ? 44 : 50}px; margin-top:0;">${escaparHtml(p.enunciado)}</div>
      <div style="display:flex; flex-direction:column; gap:18px; margin-top:40px;">${ops}</div>
    </div>
    ${pie(`Tema ${p.tema_numero ?? '—'} · apunta tu letra`, i + 1 < n ? `Pregunta ${i + 2}` : 'Soluciones')}`);
}

export function slideSoluciones(preguntas) {
  const filas = preguntas.map((p, i) => {
    const k = p.opciones.findIndex(o => o.correcta);
    return `
    <div style="display:flex; gap:22px; align-items:flex-start; padding:22px 26px; border-radius:22px;
      background:rgba(4,120,87,.18); border:2px solid rgba(16,185,129,.4);">
      <div style="flex:none; display:flex; gap:10px; align-items:center;">
        <span style="width:48px;height:48px;border-radius:14px;background:rgba(30,58,138,.6);display:flex;align-items:center;justify-content:center;font-weight:800;font-size:26px;">${i + 1}</span>
        <span style="width:48px;height:48px;border-radius:14px;background:#059669;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:28px;">${LETRAS[k] ?? '?'}</span></div>
      <div style="font-size:26px; line-height:1.4; color:#DBEAFE; font-weight:600;">${escaparHtml(recortarFrase((p.explicacion ?? p.opciones[k]?.texto ?? '').replace(/\*\*/g, ''), 150))}</div></div>`;
  }).join('');
  return shell(`${cabecera()}
    <div class="insignia verde">SOLUCIONES ✓</div>
    <div class="titulo" style="font-size:52px;">¿Cuántas has acertado <span class="azul">de ${preguntas.length}</span>?</div>
    <div style="display:flex; flex-direction:column; gap:16px; margin-top:34px; flex:1; justify-content:center;">${filas}</div>
    ${pie('Comenta tu resultado 👇 <strong>x/5</strong>', 'Antes de irte')}`);
}

// ── "Tema X en 6 claves" (repaso por tema) ────────────────────────────────
export function slidePortadaRepaso({ tema, titulo, n = 6 }) {
  return shell(`${cabecera()}
    <div style="flex:1; display:flex; flex-direction:column; justify-content:center;">
      <div class="insignia" style="margin-top:0;">REPASO EXPRÉS · TEMA ${tema}</div>
      <div style="margin-top:40px; font-size:44px; font-weight:700; color:#8FAEE8; line-height:1.3;">${escaparHtml(titulo)}</div>
      <div class="titulo" style="font-size:92px; line-height:1.02; margin-top:18px;">en <span class="azul">${n} claves</span></div>
      <div style="margin-top:44px; font-size:36px; line-height:1.5; color:#C7D8F8; font-weight:600;">Lo que no te puedes permitir fallar de este tema, una clave por slide. Tápala, respóndela y pasa.</div>
    </div>
    ${pie('Desliza para repasar', 'Clave 1')}`);
}

export function slideClave(clave, i, n, tema) {
  const tamT = clave.titulo.length > 42 ? 50 : 58;
  const tamR = clave.respuesta.length > 150 ? 34 : 38;
  const puntos = Array.from({ length: n }, (_, k) => `<span style="width:${k === i ? 44 : 16}px; height:16px; border-radius:99px; background:${k === i ? '#60A5FA' : 'rgba(96,165,250,.3)'};"></span>`).join('');
  return shell(`${cabecera()}
    <div style="display:flex; align-items:center; justify-content:space-between; margin-top:44px;">
      <div class="insignia" style="margin-top:0;">CLAVE ${i + 1} DE ${n} · TEMA ${tema}</div>
      <div style="display:flex; gap:8px; align-items:center;">${puntos}</div></div>
    <div style="flex:1; display:flex; flex-direction:column; justify-content:center;">
      <div style="font-size:${tamT}px; font-weight:800; line-height:1.18; letter-spacing:-1px;">${escaparHtml(clave.titulo)}</div>
      <div style="margin-top:40px; padding:36px 40px; border-radius:28px; background:rgba(30,64,175,.28); border-left:6px solid #60A5FA;
        font-size:${tamR}px; line-height:1.45; color:#DBEAFE; font-weight:600;">${escaparHtml(clave.respuesta)}</div>
      ${clave.norma ? `<div style="margin-top:28px; font-size:28px; font-weight:700; color:#8FAEE8;">📖 ${escaparHtml(recortar(clave.norma, 70))}</div>` : ''}
    </div>
    ${pie('🔖 Guárdalo para la noche anterior', i + 1 < n ? `Clave ${i + 2}` : 'Antes de irte')}`);
}

// ── Datos: ranking de temas (más / menos preguntados) ─────────────────────
export function slideRankingTemas({ ranking, total, modo = 'mas', anios = [] }) {
  const max = Math.max(...ranking.map(r => r.n));
  const rango = anios.length ? `${Math.min(...anios)}-${Math.max(...anios)}` : '';
  const filas = ranking.map((r, i) => `
    <div style="display:flex; align-items:center; gap:20px;">
      <div style="min-width:50px; height:50px; border-radius:50%; background:linear-gradient(135deg,${i === 0 ? (modo === 'mas' ? '#B45309,#F59E0B' : '#6B7280,#9CA3AF') : '#1D4ED8,#3B82F6'});
        display:flex; align-items:center; justify-content:center; font-weight:800; font-size:25px;">${i + 1}</div>
      <div style="flex:1;">
        <div style="font-size:28px; font-weight:800; line-height:1.2;">Tema ${r.tema}${r.titulo ? ` · ${escaparHtml(recortar(r.titulo, 40))}` : ''}</div>
        <div style="margin-top:8px; height:16px; border-radius:99px; background:rgba(15,23,42,.6); overflow:hidden;">
          <div style="width:${Math.max(4, Math.round(r.n / max * 100))}%; height:100%; border-radius:99px;
            background:linear-gradient(90deg,${modo === 'mas' ? '#1D4ED8,#60A5FA' : '#475569,#94A3B8'}); box-shadow:0 0 18px rgba(59,130,246,.5);"></div></div>
      </div>
      <div style="font-size:30px; font-weight:800; color:#93C5FD; min-width:110px; text-align:right;">${r.n} preg.</div>
    </div>`).join('');
  const titulo = modo === 'mas'
    ? `Los ${ranking.length} temas con <span class="azul">más preguntas</span> en los exámenes oficiales`
    : `Los ${ranking.length} temas con <span class="azul">menos preguntas</span> en los exámenes oficiales`;
  return shell(`${cabecera()}
    <div class="insignia ${modo === 'mas' ? '' : 'ambar'}">${modo === 'mas' ? 'LO QUE MÁS CAE 📊' : 'LO QUE MENOS CAE 📉'}</div>
    <div class="titulo" style="font-size:50px;">${titulo}</div>
    <div style="display:flex; flex-direction:column; gap:22px; margin-top:38px; flex:1; justify-content:center;">${filas}</div>
    <div style="margin-top:26px; font-size:25px; color:#8FAEE8; font-weight:600;">Sobre ${total} preguntas oficiales de Escala Básica${rango ? ` (${rango})` : ''}, contadas una a una. Fuente: banco BluCop.</div>
    ${pie(modo === 'mas' ? '🔖 Guárdalo: es tu orden de repaso' : '⚠️ Menos no es cero: también caen', 'Antes de irte')}`);
}

export function slideDatosPortada({ modo, anios = [], total }) {
  const rango = anios.length ? `${Math.min(...anios)}-${Math.max(...anios)}` : '';
  const grande = modo === 'mas' ? '¿Qué temas caen MÁS?' : modo === 'menos' ? '¿Qué temas caen MENOS?' : 'Un tema, en cifras';
  return shell(`${cabecera()}
    <div style="flex:1; display:flex; flex-direction:column; justify-content:center;">
      <div class="insignia" style="margin-top:0;">DATOS REALES · ${anios.length} EXÁMENES OFICIALES</div>
      <div class="titulo" style="font-size:84px; line-height:1.04; margin-top:40px;">${escaparHtml(grande)}</div>
      <div style="margin-top:40px; font-size:38px; line-height:1.5; color:#C7D8F8; font-weight:600;">Hemos contado las <strong>${total} preguntas</strong> de los exámenes oficiales de Escala Básica${rango ? ` (${rango})` : ''}, tema a tema. Esto no es una corazonada: son datos.</div>
    </div>
    ${pie('Desliza para ver el ranking', 'Los datos')}`);
}

// ── Datos: un tema en cifras ──────────────────────────────────────────────
export function slideTemaEnCifras({ tema, titulo, total, porAnio, posicion, nTemas, totalBanco }) {
  const max = Math.max(1, ...porAnio.map(a => a.n));
  const barras = porAnio.map(a => `
    <div style="flex:1; display:flex; flex-direction:column; align-items:center; gap:12px;">
      <div style="font-size:30px; font-weight:800; color:#93C5FD;">${a.n}</div>
      <div style="width:100%; height:${Math.max(14, Math.round(a.n / max * 260))}px; border-radius:16px 16px 6px 6px;
        background:linear-gradient(180deg,#60A5FA,#1D4ED8); box-shadow:0 0 22px rgba(59,130,246,.45);"></div>
      <div style="font-size:26px; font-weight:700; color:#AFC6F5;">${a.anio}</div></div>`).join('');
  return shell(`${cabecera()}
    <div class="insignia">TEMA ${tema} EN CIFRAS 📊</div>
    <div class="titulo" style="font-size:56px;">${escaparHtml(titulo)}</div>
    <div style="display:flex; gap:20px; margin-top:40px;">
      <div style="flex:1; padding:28px 30px; border-radius:24px; background:rgba(30,58,138,.35); border:2px solid rgba(96,165,250,.3);">
        <div style="font-size:72px; font-weight:800; line-height:1; color:#60A5FA;">${total}</div>
        <div style="margin-top:10px; font-size:26px; font-weight:700; color:#C7D8F8; line-height:1.3;">preguntas en ${porAnio.length} exámenes oficiales</div></div>
      <div style="flex:1; padding:28px 30px; border-radius:24px; background:rgba(30,58,138,.35); border:2px solid rgba(96,165,250,.3);">
        <div style="font-size:72px; font-weight:800; line-height:1; color:#FBBF24;">${posicion}º</div>
        <div style="margin-top:10px; font-size:26px; font-weight:700; color:#C7D8F8; line-height:1.3;">de ${nTemas} temas por preguntas oficiales</div></div>
    </div>
    <div style="margin-top:40px; font-size:28px; font-weight:800; letter-spacing:2px; color:#93C5FD;">PREGUNTAS POR EXAMEN</div>
    <div style="display:flex; gap:18px; align-items:flex-end; margin-top:22px; height:360px;">${barras}</div>
    <div style="margin-top:30px; font-size:25px; color:#8FAEE8; font-weight:600;">Y en BluCop tienes ${totalBanco} preguntas de este tema para entrenarlo a fondo.</div>
    ${pie('🔖 Guárdalo si este tema te cuesta', 'Las 3 claves')}`);
}

// ── Canal de X @blucop_News (especial, carrusel de 3) ──────────────────────
// Anuncia el canal de Jurisprudencia Policial en X. Lo genera generar-xnews.mjs.

export function slideXPortada() {
  return shell(`${cabecera()}
    <div style="flex:1; display:flex; flex-direction:column; justify-content:center;">
      <div class="insignia">NUEVO CANAL EN X</div>
      <div class="titulo" style="font-size:78px;"><span class="azul">Jurisprudencia policial</span>, cada día en X</div>
      <div style="margin-top:34px; font-size:38px; line-height:1.45; color:#C7D8F8; font-weight:600;">Noticias, sentencias del Supremo y del Constitucional y preguntas de calle, pensadas para la gente de las FCS.</div>
      <div style="align-self:flex-start; margin-top:48px; padding:18px 32px; border-radius:18px;
        background:rgba(30,58,138,.35); border:2px solid rgba(96,165,250,.35); font-size:38px; font-weight:800; color:#fff;">
        𝕏 &nbsp;@blucop_News</div>
    </div>
    ${pie('@blucop_app · <strong>Jurisprudencia policial</strong>', 'Qué publica')}`);
}

export function slideXFranjas() {
  const filas = [
    ['09:00', 'La noticia', 'que afecta a tu trabajo, explicada sin rodeos.'],
    ['14:00', 'La sentencia', 'del Supremo o del Constitucional que tienes que conocer, en claro.'],
    ['20:30', 'La pregunta de calle', 'para ponerte a prueba antes de cenar.'],
  ].map(([hora, fuerte, resto]) => `
    <div style="display:flex; gap:28px; padding:32px 36px; border-radius:24px; align-items:center;
      background:rgba(30,58,138,.32); border:2px solid rgba(96,165,250,.28);">
      <span style="flex:none; min-width:150px; padding:14px 0; text-align:center; border-radius:16px;
        background:linear-gradient(135deg,#1D4ED8,#3B82F6); font-size:38px; font-weight:800;">${hora}</span>
      <span style="font-size:34px; line-height:1.4; font-weight:600;"><strong style="color:#fff; font-weight:800;">${fuerte}</strong> ${resto}</span></div>`).join('');
  return shell(`${cabecera()}
    <div class="insignia">TRES CITAS AL DÍA</div>
    <div style="display:flex; flex-direction:column; gap:26px; margin-top:48px; flex:1; justify-content:center;">${filas}</div>
    ${pie('@blucop_News · <strong>Hora de Madrid</strong>', 'Antes de irte')}`);
}

export function slideXCierre() {
  const acciones = [
    ['🔗', 'Enlace en la bio', 'de @blucop_app para llegar directo'],
    ['𝕏', 'Síguelo', 'y no te pierdas la sentencia del día'],
    ['📤', 'Mándaselo', 'a tu compañero de academia o de turno'],
  ].map(([ico, fuerte, resto]) => `
    <div style="display:flex; align-items:center; gap:24px; padding:26px 32px; border-radius:22px;
      background:rgba(30,58,138,.32); border:2px solid rgba(96,165,250,.28); font-size:34px; font-weight:600;">
      <span style="font-size:42px; min-width:52px; text-align:center;">${ico}</span><span><strong style="color:#fff; font-weight:800;">${fuerte}</strong> ${resto}</span></div>`).join('');
  return shell(`${cabecera()}
    <div style="flex:1; display:flex; flex-direction:column; justify-content:center;">
      <div class="insignia" style="margin-top:0;">ANTES DE IRTE</div>
      <div class="titulo" style="font-size:72px;">La jurisprudencia, al día y en tu bolsillo</div>
      <div style="margin-top:28px; font-size:36px; line-height:1.45; color:#C7D8F8; font-weight:600;">Lo que dicen los tribunales sobre tu actuación, cada día y gratis, en <strong>@blucop_News</strong>.</div>
      <div style="display:flex; flex-direction:column; gap:22px; margin-top:52px;">${acciones}</div>
    </div>
    ${pie('@blucop_app · <strong>Oposición Policía Nacional</strong>')}`);
}

// ── Novedad jurisprudencial (especial, carrusel de 4) ──────────────────────
// Sentencia del Supremo que cambia o fija doctrina de examen. Lo genera
// generar-novedad-sts.mjs. Portada sobre FOTO (fondos-ia) con la cifra gancho,
// claves numeradas, «no lo confundas» a dos columnas y cierre estándar.

export function slideNovedadPortada({ chip, cifra, cifraSub, igual, texto, fecha, fondoB64 }) {
  const fondo = fondoB64 ? `<div style="position:absolute; inset:0; background:url(${fondoB64}) center/cover;"></div>` : '';
  return shell(`
    ${fondo}${grano(.09)}
    <div style="position:absolute; inset:0; background:linear-gradient(180deg, rgba(5,9,26,.78) 0%, rgba(5,9,26,.55) 45%, rgba(5,9,26,.88) 100%);"></div>
    <div style="position:absolute; inset:0; background:radial-gradient(ellipse 70% 45% at 50% 46%, rgba(245,158,11,.16), transparent 70%);"></div>
    <div class="lienzo" style="position:absolute; inset:0;">
      ${cabecera()}
      <div style="flex:1; display:flex; flex-direction:column; justify-content:center; align-items:center; text-align:center;">
        <div class="insignia ambar" style="align-self:center; margin-top:0;">${escaparHtml(chip)}</div>
        <div style="margin-top:46px; font-size:236px; line-height:.95; font-weight:800; letter-spacing:-.05em; font-variant-numeric:tabular-nums; color:#fff;
          text-shadow:0 10px 60px rgba(0,0,0,.8), 0 0 90px rgba(245,158,11,.35);">${escaparHtml(cifra)}</div>
        <div style="margin-top:22px; font-size:36px; font-weight:700; color:#C7D8F8; text-shadow:0 2px 18px rgba(0,0,0,.9);">${escaparHtml(cifraSub)}</div>
        <div style="margin-top:38px; font-size:84px; line-height:1.02; font-weight:800; letter-spacing:-.03em; color:#FBBF24;
          text-shadow:0 8px 40px rgba(0,0,0,.85), 0 0 60px rgba(245,158,11,.3);">${escaparHtml(igual)}</div>
        <div style="margin-top:40px; max-width:860px; font-size:34px; line-height:1.45; font-weight:600; color:#E2EBFF; text-shadow:0 2px 16px rgba(0,0,0,.95);">${escaparHtml(texto)}</div>
        <div style="margin-top:36px; padding:14px 26px; border-radius:16px; background:rgba(7,13,31,.7); border:2px solid rgba(96,165,250,.45);
          font-size:27px; font-weight:700; color:#AFC6F5;">📅 ${escaparHtml(fecha)}</div>
      </div>
      ${pie('@blucop_app · <strong>Jurisprudencia para el examen</strong>', 'Por qué')}
    </div>`);
}

export function slideNovedadClaves({ insignia, claves }) {
  const muchas = claves.length >= 5;
  const fuente = muchas ? 27 : 30;
  const filas = claves.map(([fuerte, resto], i) => `
    <div style="display:flex; gap:22px; padding:${muchas ? '20px 26px' : '26px 30px'}; border-radius:22px; align-items:flex-start;
      background:rgba(30,58,138,.32); border:2px solid rgba(96,165,250,.28);">
      <span style="flex:none; width:48px; height:48px; border-radius:15px; display:flex; align-items:center; justify-content:center;
        background:linear-gradient(135deg,#B45309,#F59E0B); font-size:26px; font-weight:800;">${i + 1}</span>
      <span style="font-size:${fuente}px; line-height:1.4; font-weight:600;"><strong style="color:#fff; font-weight:800;">${escaparHtml(fuerte)}.</strong> ${escaparHtml(resto)}</span></div>`).join('');
  return shell(`${cabecera()}
    <div class="insignia ambar">${escaparHtml(insignia)}</div>
    <div style="display:flex; flex-direction:column; gap:${muchas ? 16 : 22}px; margin-top:${muchas ? 34 : 44}px; flex:1; justify-content:center;">${filas}</div>
    ${pie('@blucop_app · <strong>Oposición Policía Nacional</strong>', 'No lo confundas')}`);
}

export function slideNovedadVersus({ insignia, izq, der, pieTexto }) {
  const col = (c, acento) => `
    <div style="flex:1; display:flex; flex-direction:column; justify-content:center; gap:16px; padding:32px 30px; border-radius:28px;
      background:rgba(30,58,138,.26); border:2px solid ${acento}66;">
      <div style="font-size:26px; font-weight:800; letter-spacing:2px; color:${acento};">${escaparHtml(c.sobre)}</div>
      <div style="font-size:50px; font-weight:800; letter-spacing:-1px; line-height:1.05; color:#fff;">${escaparHtml(c.titulo)}</div>
      <div style="font-size:29px; font-weight:600; color:#C7D8F8; line-height:1.4; min-height:84px;">${escaparHtml(c.sub)}</div>
      <div style="height:2px; background:${acento}55; margin:6px 0;"></div>
      ${c.puntos.map(([ico, t]) => `<div style="display:flex; gap:16px; align-items:flex-start; font-size:31px; line-height:1.36; font-weight:700; margin-top:4px;">
        <span style="font-size:38px; line-height:1.1;">${ico}</span><span>${escaparHtml(t)}</span></div>`).join('')}
    </div>`;
  return shell(`${cabecera()}
    <div class="insignia">${escaparHtml(insignia)}</div>
    <div style="display:flex; gap:22px; margin-top:44px; flex:1; align-items:stretch;">
      ${col(izq, '#60A5FA')}
      <div style="align-self:center; width:72px; height:72px; border-radius:50%; display:flex; align-items:center; justify-content:center; flex:none;
        background:linear-gradient(135deg,#1D4ED8,#F59E0B); font-size:30px; font-weight:800;">VS</div>
      ${col(der, '#FBBF24')}
    </div>
    ${pie(pieTexto, 'Antes de irte')}`);
}
