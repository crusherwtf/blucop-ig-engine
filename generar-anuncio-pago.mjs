// Especial (fuera del calendario): anuncio del fin del modo gratis.
// Decisión del 9-oct-2026: desde el 1-nov-2026 BluCop es solo para
// suscriptores; quien tenga cuenta antes tiene precio especial para siempre
// (5,99 €/mes o 59,99 €/año) si se suscribe antes del 30-nov.
//
//   node generar-anuncio-pago.mjs [fecha]   → deja el carrusel en cola/
//   node publicar.mjs cola/<fecha>-anuncio_pago
//
// Carrusel de 3: el anuncio + qué tienes por ser de los primeros + cierre.
import { chromium } from 'playwright';
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { RAIZ, hoyMadrid, asegurarDir } from './lib/util.mjs';
import * as T from './plantillas.mjs';
import { hashtagsDelDia } from './copys.mjs';

const fecha = process.argv[2] ?? hoyMadrid();
const dir = asegurarDir(path.join(RAIZ, 'cola', `${fecha}-anuncio_pago`));

const paginas = [
  T.slideAviso({
    insignia: 'AVISO IMPORTANTE',
    titulo: 'Desde el <span class="azul">1 de noviembre</span>, BluCop pasa a ser de pago',
    texto: 'Lo hacemos para darte un mejor servicio y una mejor experiencia: más contenido, más actualizaciones y sin anuncios.',
    puntos: [
      ['🎟️', 'Si ya tienes cuenta', 'o la creas antes del 1-nov, tienes precio especial'],
      ['💶', '5,99 €/mes o 59,99 €/año', 'para siempre, mientras no canceles'],
      ['📅', 'Hasta el 30 de noviembre', 'para suscribirte a ese precio'],
    ],
    pieTexto: 'blucop.es · link en la bio',
  }),
  T.slideAviso({
    insignia: 'QUÉ INCLUYE',
    titulo: 'Todo BluCop, <span class="azul">sin límites</span>',
    texto: 'Una sola suscripción para la web y la aplicación.',
    puntos: [
      ['📚', 'Tests ilimitados', 'de los cuarenta y cinco temas'],
      ['⏱️', 'Simulacros', 'con el examen oficial cronometrado'],
      ['🧠', 'Psicotécnicos', 'y temario ampliado'],
      ['🆓', 'Siguen gratis', 'el test de cada tema y los exámenes en PDF'],
    ],
    pieTexto: 'Precio normal desde el 1-nov: 8,99 €/mes',
  }),
  T.slideCierre('pregunta', { dato: 'precio especial hasta el 30-nov' }),
];
const nombres = ['1-anuncio.jpg', '2-que-incluye.jpg', 'z-cierre.jpg'];

const navegador = await chromium.launch();
const pagina = await navegador.newPage({ viewport: { width: 1080, height: 1350 } });
for (let i = 0; i < paginas.length; i++) {
  await pagina.setContent(paginas[i], { waitUntil: 'networkidle' });
  await pagina.screenshot({ path: path.join(dir, nombres[i]), type: 'jpeg', quality: 92 });
}
await navegador.close();

const caption = [
  'Aviso importante para opositores 📣',
  [
    'Desde el 1 de noviembre, BluCop pasa a ser de pago. Lo hacemos para darte un mejor servicio y una mejor experiencia.',
    '🎟️ Si ya tienes cuenta, o la creas antes del 1 de noviembre, te guardamos un precio especial PARA SIEMPRE: 5,99 €/mes o 59,99 €/año.',
    '📅 Para quedártelo, suscríbete antes del 30 de noviembre.',
    '🆓 El test gratis de cada tema y los exámenes oficiales en PDF siguen siendo gratis.',
  ].join('\n'),
  '💬 ¿Dudas? Pregúntanos en comentarios y te respondemos.',
  '📲 blucop.es (también en el link de la bio)',
  hashtagsDelDia(() => 0.42),
].filter(Boolean).join('\n\n');

writeFileSync(path.join(dir, 'caption.txt'), caption);
writeFileSync(path.join(dir, 'meta.json'), JSON.stringify({
  fecha, tipo: 'anuncio_pago', formato: 'carrusel', slides: nombres, caption,
}, null, 2));
console.log(dir);
