// Especial del DÍA DEL EXAMEN (26-09-2026), fuera del calendario, como
// generar-anuncio-examenes.mjs: anuncia que el examen de Escala Básica 2026
// ya está resuelto y publicado en blucop.es/examenes.
//
//   node generar-examen-publicado.mjs            → deja el carrusel en cola/
//   node publicar.mjs cola/<fecha>-examen_publicado
//
// La carpeta empieza por la fecha, así que el candado de mediodía lo contará
// como publicado: bien, porque ese día ESTE es el post. La tarde (cuenta atrás
// índice 0, "ya está") y la historia (sello PUBLICADO) salen solas.
import { chromium } from 'playwright';
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { RAIZ, sql, hoyMadrid, asegurarDir } from './lib/util.mjs';
import * as T from './plantillas.mjs';
import { hashtagsDelDia, ctaFundadores } from './copys.mjs';

const fecha = process.argv[2] ?? hoyMadrid();
const dir = asegurarDir(path.join(RAIZ, 'cola', `${fecha}-examen_publicado`));

let plazas = null;
try { plazas = (await sql('select fundadores_restantes() as n;'))[0]?.n; } catch { /* sin dato */ }

const paginas = [
  T.slideExamenPublicado(),
  T.slideExamenPublicadoIncluye(),
  T.slideCierre('examen_publicado', { plazas, dato: 'examen 2026 resuelto: blucop.es/examenes' }),
];
const nombres = ['1-publicado.jpg', '2-que-incluye.jpg', 'z-cierre.jpg'];

const navegador = await chromium.launch();
const pagina = await navegador.newPage({ viewport: { width: 1080, height: 1350 } });
for (let i = 0; i < paginas.length; i++) {
  await pagina.setContent(paginas[i], { waitUntil: 'networkidle' });
  await pagina.screenshot({ path: path.join(dir, nombres[i]), type: 'jpeg', quality: 92 });
}
await navegador.close();

const caption = [
  'YA ESTÁ: el examen de hoy, resuelto ✅',
  [
    'Examen de Escala Básica 2026 (26 de septiembre), publicado y resuelto el mismo día, como prometimos. Gratis en blucop.es/examenes:',
    '✅ Las 100 preguntas con su respuesta correcta y el porqué, con el artículo y la ley',
    '🧮 Corrector online: marca lo que has contestado y sabrás tu nota sobre 10 ahora mismo',
    '📋 Plantilla de corrección de una hoja, como la oficial',
    '📄 El cuadernillo en PDF para quien quiera hacerlo en casa',
  ].join('\n'),
  'Sea cual sea el resultado: hoy has hecho lo difícil. Corrígete, descansa y mañana se piensa el siguiente paso.',
  [
    '💬 ¿Cómo te ha ido? Cuéntalo en comentarios: nos sirve a todos.',
    '📤 Mándaselo a quien se haya presentado hoy.',
  ].join('\n'),
  ['📲 blucop.es/examenes (también en el link de la bio)', ctaFundadores(plazas)].filter(Boolean).join('\n'),
  hashtagsDelDia(() => Math.abs(Math.sin(2609 * 997)) % 1),
].filter(Boolean).join('\n\n');

writeFileSync(path.join(dir, 'caption.txt'), caption);
writeFileSync(path.join(dir, 'meta.json'), JSON.stringify({
  fecha, tipo: 'examen_publicado', formato: 'carrusel',
  slides: nombres, caption,
}, null, 2));
console.log(dir);
