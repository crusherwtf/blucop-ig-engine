// Especial (fuera del calendario, como generar-instruccion.mjs): anuncio del
// lanzamiento del apartado blucop.es/examenes — los 5 exámenes oficiales de
// Escala Básica (2021-2025) gratis en PDF, en tres versiones.
//
//   node generar-anuncio-examenes.mjs            → deja el carrusel en cola/
//   node publicar.mjs cola/<fecha>-anuncio_examenes
//
// Carrusel de 3: portada del lanzamiento + qué incluye + cierre estándar.
import { chromium } from 'playwright';
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { RAIZ, sql, hoyMadrid, asegurarDir } from './lib/util.mjs';
import * as T from './plantillas.mjs';
import { hashtagsDelDia, ctaFundadores } from './copys.mjs';
import { diasParaExamen } from './campania.mjs';

const fecha = process.argv[2] ?? hoyMadrid();
const dias = diasParaExamen(fecha);
const dir = asegurarDir(path.join(RAIZ, 'cola', `${fecha}-anuncio_examenes`));

let plazas = null;
try { plazas = (await sql('select fundadores_restantes() as n;'))[0]?.n; } catch { /* sin dato */ }

const paginas = [
  T.slideAnuncioExamenes(dias),
  T.slideGanchoPdfs(),
  T.slideCierre('gancho_examen', { plazas, dato: 'exámenes oficiales en PDF gratis: blucop.es/examenes' }),
];
const nombres = ['1-anuncio.jpg', '2-que-incluye.jpg', 'z-cierre.jpg'];

const navegador = await chromium.launch();
const pagina = await navegador.newPage({ viewport: { width: 1080, height: 1350 } });
for (let i = 0; i < paginas.length; i++) {
  await pagina.setContent(paginas[i], { waitUntil: 'networkidle' });
  await pagina.screenshot({ path: path.join(dir, nombres[i]), type: 'jpeg', quality: 92 });
}
await navegador.close();

// El caption sigue la estructura de siempre: gancho corto → valor → pregunta
// abierta → guardado → CTA. El "enlace" va escrito (Instagram no enlaza en el
// caption) y además está en el link de la bio.
const caption = [
  'Los exámenes oficiales, GRATIS 📄',
  [
    'Ya puedes descargar los 5 exámenes reales de Escala Básica (2021-2025), completos, en blucop.es/examenes:',
    '📄 Para practicar: imprímelo y hazlo en papel, con plantilla para corregirte',
    '🧾 Formato examen oficial: el cuadernillo limpio, como el del día D',
    '✅ Resuelto y desarrollado: cada pregunta explicada y dónde lo dice la ley',
    '🆓 Sin registro y gratis',
  ].join('\n'),
  `⏳ Quedan ${dias} días para el examen (26 de septiembre). El mismo día del examen publicaremos el de 2026 resuelto, ahí mismo.`,
  [
    '💬 Etiqueta a quien se presenta el 26-S: le haces un favor.',
    '🔖 Guárdalo para tu próximo simulacro.',
  ].join('\n'),
  ['📲 blucop.es/examenes (también en el link de la bio)', ctaFundadores(plazas)].filter(Boolean).join('\n'),
  hashtagsDelDia(() => Math.abs(Math.sin(dias * 997)) % 1),
].filter(Boolean).join('\n\n');

writeFileSync(path.join(dir, 'caption.txt'), caption);
writeFileSync(path.join(dir, 'meta.json'), JSON.stringify({
  fecha, tipo: 'anuncio_examenes', formato: 'carrusel',
  slides: nombres, caption,
}, null, 2));
console.log(dir);
