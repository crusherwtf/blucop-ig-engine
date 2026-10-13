// Publicación ESPECIAL (fuera del calendario): sentencia del Tribunal Supremo que
// fija doctrina de examen. Carrusel de 4 slides:
//   1-portada.jpg  → foto + cifra gancho («31,50 € = 6 meses de prisión»)
//   2-claves.jpg   → las claves numeradas
//   3-versus.jpg   → «no lo confundas»: art. 248 vs art. 249
//   z-cierre.jpg   → cierre estándar
//
//   node generar-novedad-sts.mjs 565-2026 && node publicar.mjs cola/especial-sts565-2026-10-13
//
// La carpeta NO empieza por la fecha a propósito: el candado de mediodía cuenta
// como «ya publicado hoy» todo lo que empiece por la fecha, y un especial no
// debe quitarle el sitio al post del día. Una entrada en NOVEDADES por sentencia;
// los textos se redactan a mano (es actualidad, no plantilla) tras leer la
// sentencia en CENDOJ.
import { writeFileSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';
import { RAIZ, rngConSemilla, elegir, hoyMadrid, asegurarDir } from './lib/util.mjs';
import * as T from './plantillas.mjs';
import { CTAS, ctaFundadores, hashtagsDelDia } from './copys.mjs';

const NOVEDADES = {
  '565-2026': {
    fondo: 'fondo-07.jpg',
    portada: {
      chip: 'Novedad · Tribunal Supremo',
      cifra: '31,50 €',
      cifraSub: 'pagados con una tarjeta ajena',
      igual: '= 6 MESES DE PRISIÓN',
      texto: 'El Supremo lo deja claro: la estafa con tarjeta nunca es delito leve. El límite de 400 € aquí no existe.',
      fecha: 'STS 565/2026 · 25 de septiembre de 2026',
    },
    claves: {
      insignia: 'STS 565/2026 · Lo que cae',
      claves: [
        ['El caso', 'Tarjeta ajena y 31,50 € de gasto. El Juzgado: seis meses de prisión. La Audiencia lo bajó a delito leve con multa. El Supremo repone la prisión.'],
        ['Dónde está', 'Artículo 249.1.b) del Código Penal: uso fraudulento de tarjetas, de otros medios de pago distintos del efectivo o de sus datos. Prisión de 6 meses a 3 años.'],
        ['Sin rebaja', 'El artículo 249 no tiene delito leve. Da igual que sean 31 € o 3.000 €: la pena es la misma. También para la estafa informática (249.1.a).'],
        ['Los 400 € siguen vivos', 'Pero solo en el artículo 248, la estafa clásica con engaño a una persona. Ahí sí: multa de 1 a 3 meses.'],
        ['En la calle', 'Al no ser delito leve, no rige la limitación para detener del artículo 495 de la LECrim.'],
      ],
    },
    versus: {
      insignia: 'No lo confundas',
      izq: {
        sobre: 'ART. 248 CP', titulo: 'Estafa clásica', sub: 'Engaño bastante a una persona, que hace un acto de disposición.',
        puntos: [['💶', 'Hasta 400 €: delito leve, multa de 1 a 3 meses'], ['⛓️', 'Más de 400 €: prisión de 6 meses a 3 años'], ['📚', 'Tema 18 · delitos contra el patrimonio']],
      },
      der: {
        sobre: 'ART. 249 CP', titulo: 'Tarjeta e informática', sub: 'Tarjeta ajena o sus datos, medios de pago no efectivo, manipulación informática.',
        puntos: [['⛓️', 'Cualquier cuantía: prisión de 6 meses a 3 años'], ['🚫', 'No existe el delito leve (STS 565/2026)'], ['📚', 'Tema 20 · delitos informáticos']],
      },
      pieTexto: '@blucop_app · <strong>Temas 18 y 20 ya actualizados</strong>',
    },
    cierreDato: 'tema 20 actualizado hoy con la STS 565/2026',
    ganchoCaption: '⚖️ 31,50 € con tarjeta ajena = 6 meses de prisión.',
    cuerpoCaption: [
      'El Supremo acaba de fijarlo (STS 565/2026, de 25 de septiembre): la estafa con tarjeta NUNCA es delito leve.',
      '',
      '📌 Usar una tarjeta ajena, sus datos o cualquier medio de pago distinto del efectivo es estafa del artículo 249.1.b) del Código Penal: prisión de 6 meses a 3 años.',
      '📌 El artículo 249 no tiene rebaja por cuantía. Da igual 31 € que 3.000 €.',
      '📌 El límite de 400 € (multa de 1 a 3 meses) sigue existiendo, pero SOLO en el artículo 248: la estafa clásica, con engaño a una persona.',
      '📌 En la calle: al no ser delito leve, no rige la limitación para detener del artículo 495 LECrim.',
      '',
      '⚠️ Ojo con los apuntes viejos: desde la LO 14/2022 la estafa con tarjeta y la informática están en el 249, no en el antiguo 248.2. Y muchos tests siguen diciendo «menos de 400 € = delito leve». En BluCop ya está corregido: preguntas, resúmenes y esquemas de los temas 18 y 20, hoy mismo.',
    ].join('\n'),
    pregunta: '💬 ¿Lo tenías apuntado como delito leve? Te leo en comentarios.\n🔖 Guárdalo: esto se pregunta.',
  },
};

const slug = process.argv[2] ?? '565-2026';
const n = NOVEDADES[slug];
if (!n) { console.error(`No hay novedad redactada para "${slug}". Añade su entrada en NOVEDADES.`); process.exit(1); }

const fecha = hoyMadrid();
const dir = asegurarDir(path.join(RAIZ, 'cola', `especial-sts${slug.split('-')[0]}-${fecha}`));
const fondoB64 = 'data:image/jpeg;base64,' + readFileSync(path.join(RAIZ, 'marca', 'fondos-ia', n.fondo)).toString('base64');

const paginas = [
  T.slideNovedadPortada({ ...n.portada, fondoB64 }),
  T.slideNovedadClaves(n.claves),
  T.slideNovedadVersus(n.versus),
  T.slideCierre('novedad', { dato: n.cierreDato }),
];
const nombres = ['1-portada.jpg', '2-claves.jpg', '3-versus.jpg', 'z-cierre.jpg'];

const navegador = await chromium.launch();
const pagina = await navegador.newPage({ viewport: { width: 1080, height: 1350 } });
for (let i = 0; i < paginas.length; i++) {
  await pagina.setContent(paginas[i], { waitUntil: 'networkidle' });
  await pagina.screenshot({ path: path.join(dir, nombres[i]), type: 'jpeg', quality: 92 });
}
await navegador.close();

const rng = rngConSemilla(fecha + 'novedad' + slug);
const caption = [
  n.ganchoCaption,
  n.cuerpoCaption,
  n.pregunta,
  [elegir(CTAS, rng), ctaFundadores(null), '', hashtagsDelDia(rng)].filter(Boolean).join('\n'),
].join('\n\n');

writeFileSync(path.join(dir, 'meta.json'), JSON.stringify({
  fecha, tipo: 'novedad_sts', formato: 'carrusel', slides: nombres, caption,
}, null, 2));
writeFileSync(path.join(dir, 'caption.txt'), caption);

console.log(`OK: ${dir}`);
console.log(`Slides: ${nombres.join(', ')}`);
