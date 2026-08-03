// Plantillas HTML → PNG/JPG de las publicaciones. Identidad: azul BluCop sobre navy oscuro,
// tipografía de sistema en pesos altos, mucho aire. Nada de párrafos legales densos.
import { RAIZ, escaparHtml, mdMini } from './lib/util.mjs';
import { readFileSync } from 'node:fs';
import path from 'node:path';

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
export function slidePregunta(p, { dificil = false } = {}) {
  const insignia = p.es_examen_oficial
    ? `PREGUNTA REAL DE EXAMEN${p.anio_examen ? ' · ' + p.anio_examen : ''}`
    : (dificil ? 'NIVEL DIFÍCIL' : 'TEST DEL DÍA');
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
    ${pie('<strong>60.070 preguntas</strong> como esta en blucop.es')}`);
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

// ── Reto Fundadores (domingo) ──────────────────────────────────────────────
export function slideReto(plazas) {
  return shell(`${cabecera()}
    <div class="insignia ambar">RETO DEL DOMINGO 🎯</div>
    <div class="titulo" style="font-size:70px;">¿Cuánto sacarías <span class="azul">HOY</span> en un examen real?</div>
    <div style="margin-top:52px; font-size:36px; line-height:1.6; color:#DBEAFE; font-weight:600;">
      1️⃣ Entra en blucop.es<br>2️⃣ Haz un simulacro de 20 preguntas<br>3️⃣ Comenta tu nota /10 aquí abajo</div>
    <div style="margin-top:56px; display:flex; align-items:center; gap:30px; padding:34px 40px; border-radius:28px;
      background:linear-gradient(90deg,rgba(180,83,9,.35),rgba(245,158,11,.18)); border:2px solid rgba(245,158,11,.5);">
      <img src="${MASCOTA}" style="width:110px; height:110px; object-fit:contain;">
      <div style="font-size:32px; font-weight:700; line-height:1.4;">Quedan <span style="font-size:46px; color:#FBBF24; font-weight:800;">${plazas}</span> plazas de Fundador:<br>Premium <strong style="color:#FBBF24">gratis durante un mes</strong></div></div>
    ${pie('Tu nota en comentarios 👇 Honestidad de opositor')}`);
}

// ── Slide de cierre (última de TODOS los carruseles) ──────────────────────
// El guardado es la señal que más pesa en Instagram: esta slide lo pide de forma
// explícita y da la razón para hacerlo. Va la última para que se llegue al final.
const CIERRES = {
  pregunta:  { titulo: 'Falla aquí, no en el examen', razon: 'Cada pregunta que fallas hoy es un punto que ganas en junio.' },
  psico:     { titulo: 'Los psicos se entrenan', razon: 'No se aprueban por listo: se aprueban por horas de serie hecha.' },
  sabias:    { titulo: 'Esto cae. Y lo olvidarás', razon: 'Guárdalo ahora y repásalo en frío dentro de una semana.' },
  esquema:   { titulo: 'Un tema en una pantalla', razon: 'Guárdalo: es el repaso de 30 segundos antes de dormir.' },
  reto:      { titulo: 'Tu nota real, sin excusas', razon: 'Saber por dónde vas es la mitad del trabajo.' },
  concepto:  { titulo: 'Saberlo no es definirlo', razon: 'En el test te piden la palabra exacta, no la idea aproximada.' },
  tres_claves: { titulo: 'Lo mínimo, bien llevado', razon: 'Tres ideas firmes valen más que treinta páginas releídas.' },
};

export function slideCierre(tipo, { plazas = null, dato = null } = {}) {
  const c = CIERRES[tipo] ?? CIERRES.pregunta;
  const fundadores = plazas > 0 ? `
    <div style="margin-top:44px; display:flex; align-items:center; gap:28px; padding:30px 36px; border-radius:26px;
      background:linear-gradient(90deg,rgba(180,83,9,.32),rgba(245,158,11,.16)); border:2px solid rgba(245,158,11,.45);">
      <img src="${MASCOTA}" style="width:96px; height:96px; object-fit:contain;">
      <div style="font-size:30px; font-weight:700; line-height:1.4;">Quedan <span style="font-size:42px; color:#FBBF24; font-weight:800;">${plazas}</span> plazas de Fundador:<br>Premium <strong style="color:#FBBF24">gratis un mes</strong></div></div>` : '';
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
      ${fundadores}
    </div>
    ${pie('@blucop_app · <strong>Oposición Policía Nacional</strong>')}`);
}

// ── Overlays del reel (1080x1920, fondo transparente sobre vídeo) ──────────
export function overlayReelPregunta(p) {
  const ops = p.opciones.map((o, i) => `
    <div style="display:flex; gap:20px; align-items:center; padding:22px 30px; border-radius:20px;
      background:rgba(7,13,31,.82); border:2px solid rgba(96,165,250,.45); font-size:34px; font-weight:700;">
      <span style="min-width:50px;height:50px;border-radius:14px;background:#1D4ED8;display:flex;align-items:center;justify-content:center;font-weight:800;">${LETRAS[i]}</span>
      <span>${escaparHtml(o.texto)}</span></div>`).join('');
  return shell(`
    <div style="height:100%; display:flex; flex-direction:column; justify-content:center; gap:30px; padding:0 8px;">
      <div style="align-self:flex-start; padding:12px 26px; border-radius:999px; background:linear-gradient(90deg,#1D4ED8,#3B82F6);
        font-size:26px; font-weight:800; letter-spacing:2px;">PREGUNTA REAL DE EXAMEN</div>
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
        📲 <span style="color:#60A5FA">60.070 preguntas más</span> en <span style="color:#7CB1FF">blucop.es</span></div>
    </div>`, { alto: 1920, transparente: true });
}

export function recortar(s, n) {
  s = String(s ?? '').trim();
  return s.length <= n ? s : s.slice(0, n - 1).trimEnd() + '…';
}
