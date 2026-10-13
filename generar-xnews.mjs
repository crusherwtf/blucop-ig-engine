// Publicación ESPECIAL (fuera del calendario): anuncio del canal de X @blucop_News
// (Jurisprudencia Policial). Carrusel de 3: portada, franjas y cierre.
//
//   node generar-xnews.mjs
//   node publicar.mjs cola/especial-xnews-AAAA-MM-DD
//
// La carpeta lleva el prefijo `especial-` (no la fecha delante) para que el candado
// no la cuente como el post de mediodía ni como la franja de tarde.
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';
import { RAIZ, rngConSemilla, hoyMadrid, asegurarDir } from './lib/util.mjs';
import * as T from './plantillas.mjs';
import { hashtagsDelDia } from './copys.mjs';

const fecha = hoyMadrid();
const dir = path.join(RAIZ, 'cola', `especial-xnews-${fecha}`);
asegurarDir(dir);

const paginas = [T.slideXPortada(), T.slideXFranjas(), T.slideXCierre()];
const nombres = ['1-portada.jpg', '2-franjas.jpg', 'z-cierre.jpg'];

const navegador = await chromium.launch();
const pagina = await navegador.newPage({ viewport: { width: 1080, height: 1350 } });
for (let i = 0; i < paginas.length; i++) {
  await pagina.setContent(paginas[i], { waitUntil: 'networkidle' });
  await pagina.screenshot({ path: path.join(dir, nombres[i]), type: 'jpeg', quality: 92 });
}
await navegador.close();

const rng = rngConSemilla(fecha + 'xnews');
const caption = [
  '⚖️ Nuevo canal en X para la gente de las FCS: @blucop_News.',
  [
    'Jurisprudencia policial, cada día:',
    '📰 09:00 · La noticia que afecta a tu trabajo',
    '⚖️ 14:00 · Una sentencia del Supremo o del TC, explicada en claro',
    '❓ 20:30 · Una pregunta de calle para ponerte a prueba',
  ].join('\n'),
  '🔗 El enlace está en la bio de este perfil.',
  '💬 ¿Qué sentencia te gustaría ver explicada primero? Te leo en comentarios.\n🔖 Guárdalo y mándaselo a quien opositó contigo.',
  hashtagsDelDia(rng),
].join('\n\n');

writeFileSync(path.join(dir, 'meta.json'), JSON.stringify({
  fecha, tipo: 'xnews', formato: 'carrusel', slides: nombres, caption,
}, null, 2));
writeFileSync(path.join(dir, 'caption.txt'), caption);
console.log(`OK: ${dir}`);
