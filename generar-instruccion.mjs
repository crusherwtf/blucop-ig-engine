// Publicación ESPECIAL (fuera del calendario): nueva instrucción de la
// Secretaría de Estado de Seguridad. Carrusel de 3 slides:
//   1-portada.jpg  → última hora con el número y la materia
//   2-claves.jpg   → las claves numeradas
//   z-cierre.jpg   → cierre estándar (guardar/compartir + Fundadores)
//
//   node generar-instruccion.mjs 9-2026
//
// El título/materia/fecha salen de la tabla `instrucciones_ses` (la misma
// que alimenta el apartado Instrucciones de la app y la web); las claves
// del carrusel se definen aquí abajo (una entrada por instrucción).
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';
import { RAIZ, sql, rngConSemilla, elegir, hoyMadrid, asegurarDir } from './lib/util.mjs';
import * as T from './plantillas.mjs';
import { CTAS, ctaFundadores, hashtagsDelDia } from './copys.mjs';

// ── Claves por instrucción (redactadas a mano: es actualidad, no plantilla) ─
const CLAVES = {
  '9-2026': {
    subtitulo:
      'Rechazo en frontera y elementos de contención marítima. Lo que tienes que llevarte al examen, artículo a artículo.',
    claves: [
      ['Dónde se regula', 'Disposición adicional décima de la Ley Orgánica 4/2000, introducida por la Ley Orgánica 4/2015 de protección de la seguridad ciudadana.'],
      ['Qué dice', 'Los extranjeros detectados en la línea fronteriza de Ceuta o Melilla intentando superar los elementos de contención podrán ser rechazados.'],
      ['Qué añade la instrucción', 'Extiende «elemento de contención» a los medios marítimos: la línea de boyas cuenta igual que la valla.'],
      ['Los límites', 'Se respeta la normativa internacional de derechos humanos; el asilo se formaliza en los lugares habilitados de los pasos fronterizos.'],
      ['El aval', 'Sentencia 172/2020 del Tribunal Constitucional: entradas individualizadas, control judicial y obligaciones internacionales.'],
    ],
    ganchoCaption: '📕 Instrucción 9/2026: el rechazo en frontera, resumido para el examen.',
    cuerpoCaption: [
      'No te quedes con el titular. Esto es lo que te pueden preguntar:',
      '',
      '📌 Rechazo en frontera → disposición adicional décima de la Ley Orgánica 4/2000, introducida por la Ley Orgánica 4/2015.',
      '📌 Solo se aplica en Ceuta y Melilla, en la línea fronteriza y al intentar superar los elementos de contención.',
      '📌 La instrucción extiende esos elementos al mar (barreras flotantes).',
      '📌 Sentencia 172/2020 del Tribunal Constitucional: individualizado, con control judicial y respetando las obligaciones internacionales.',
      '',
      '⚠️ No lo confundas: rechazo en frontera ≠ devolución (artículo 58.3) ≠ expulsión (sanción con expediente).',
    ].join('\n'),
  },
};

const slug = process.argv[2] ?? '9-2026';
const extra = CLAVES[slug];
if (!extra) {
  console.error(`No hay claves redactadas para "${slug}". Añade su entrada en CLAVES.`);
  process.exit(1);
}

// ── Datos reales de la instrucción ─────────────────────────────────────────
const filas = await sql(
  `select numero, materia, resumen, fecha_publicacion from instrucciones_ses where slug = '${slug}' and activo;`,
);
if (!filas.length) { console.error(`La instrucción ${slug} no está en instrucciones_ses.`); process.exit(1); }
const ins = filas[0];

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio',
  'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const f = new Date(ins.fecha_publicacion + 'T12:00:00Z');
const fechaTexto = `Firmada el ${f.getUTCDate()} de ${MESES[f.getUTCMonth()]} de ${f.getUTCFullYear()}`;

async function plazasFundador() {
  try { const r = await sql('select fundadores_restantes() as n;'); return r[0]?.n; }
  catch { return null; }
}

// ── Render ─────────────────────────────────────────────────────────────────
const fecha = hoyMadrid();
const dir = path.join(RAIZ, 'cola', `${fecha}-instruccion`);
asegurarDir(dir);

const datos = { numero: ins.numero, subtitulo: extra.subtitulo, fechaTexto, claves: extra.claves };
const plazas = await plazasFundador();

const paginas = [
  T.slideInstruccionPortada(datos),
  T.slideInstruccionClaves(datos),
  T.slideCierre('instruccion', { plazas, dato: 'las instrucciones de 2026 explicadas y subrayables' }),
];
const nombres = ['1-portada.jpg', '2-claves.jpg', 'z-cierre.jpg'];

const navegador = await chromium.launch();
const pagina = await navegador.newPage({ viewport: { width: 1080, height: 1350 } });
for (let i = 0; i < paginas.length; i++) {
  await pagina.setContent(paginas[i], { waitUntil: 'networkidle' });
  await pagina.screenshot({ path: path.join(dir, nombres[i]), type: 'jpeg', quality: 92 });
}
await navegador.close();

// ── Caption ────────────────────────────────────────────────────────────────
const rng = rngConSemilla(fecha + 'instruccion');
const caption = [
  extra.ganchoCaption,
  extra.cuerpoCaption,
  '📚 La tienes entera, resumida y subrayable en BluCop: Biblioteca → Instrucciones (con el resto de instrucciones de 2026).',
  '💬 ¿Sabrías distinguir rechazo, devolución y expulsión sin mirar? Te leo en comentarios.\n🔖 Guárdalo: esto se pregunta.',
  [elegir(CTAS, rng), ctaFundadores(plazas), '', hashtagsDelDia(rng)].filter(Boolean).join('\n'),
].join('\n\n');

writeFileSync(path.join(dir, 'meta.json'), JSON.stringify({
  fecha, tipo: 'instruccion', formato: 'carrusel', slides: nombres, caption,
}, null, 2));
writeFileSync(path.join(dir, 'caption.txt'), caption);

console.log(`OK: ${dir}`);
console.log(`Slides: ${nombres.join(', ')}`);
