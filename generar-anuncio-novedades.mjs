// Especial (fuera del calendario): novedades de BluCop de finales de noviembre
// de 2026 — simulacro del mes (sábado 28), «Tu promoción», lecciones en audio y
// el diagnóstico inicial con el plan del día.
//
//   node generar-anuncio-novedades.mjs              → deja el carrusel en cola/
//   node publicar.mjs cola/especial-novedades-2026-11-26
//   node publicar-tiktok.mjs cola/especial-novedades-2026-11-26
//
// La carpeta NO empieza por la fecha a propósito: el candado de mediodía cuenta
// como «ya publicado hoy» todo lo que empiece por la fecha.
import { chromium } from 'playwright';
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { RAIZ, asegurarDir } from './lib/util.mjs';
import * as T from './plantillas.mjs';
import { hashtagsDelDia } from './copys.mjs';

const dir = asegurarDir(path.join(RAIZ, 'cola', 'especial-novedades-2026-11-26'));

const paginas = [
  T.slideAviso({
    insignia: 'NOVEDADES EN BLUCOP',
    titulo: 'Lo nuevo para preparar la oposición',
    texto: 'Todo ya disponible en blucop.es.',
    puntos: [
      ['🏁', 'Simulacro del mes', 'este sábado 28, gratis'],
      ['👥', 'Tu promoción', 'con clasificación cada semana'],
      ['🎧', 'Lecciones en audio', 'de los temas que más caen'],
      ['🧭', 'Diagnóstico inicial', 'tu nota frente al corte'],
    ],
    pieTexto: 'Desliza →',
  }),
  T.slideAviso({
    insignia: 'ESTE SÁBADO 28 · DE 10:00 A 22:00',
    titulo: 'Simulacro del mes',
    texto: 'Cien preguntas oficiales, a la vez para todos los opositores de BluCop.',
    puntos: [
      ['⏱️', 'Cincuenta minutos', 'y la penalización del examen'],
      ['🎯', 'Un solo intento', 'y las mismas preguntas para todos'],
      ['🏆', 'Tu puesto', 'en tu promoción y en general'],
      ['🆓', 'Gratis', 'también si no eres Premium'],
    ],
    pieTexto: 'Desde blucop.es, también en el móvil',
  }),
  T.slideAviso({
    insignia: 'NUEVO',
    titulo: 'Tu promoción',
    texto: 'Preparas la oposición junto a quienes empezaron el mismo mes que tú.',
    puntos: [
      ['📈', 'Clasificación semanal', 'por preguntas acertadas'],
      ['🔄', 'Se reinicia', 'cada lunes'],
      ['🙋', 'Solo personas reales', 'con su nombre de pila'],
    ],
    pieTexto: 'blucop.es · Tu promoción',
  }),
  T.slideAviso({
    insignia: 'NUEVO · PREMIUM',
    titulo: 'Lecciones en audio',
    texto: 'Cuatro o cinco minutos por lección, con lo que más cae y las trampas del examen.',
    puntos: [
      ['🎧', 'Treinta y cuatro lecciones', 'de los temas que más pesan'],
      ['📚', 'Constitución, Policía Nacional,', 'empleados públicos, seguridad ciudadana y penal'],
      ['✅', 'Compruébalo', 'con un test de diez preguntas'],
    ],
    pieTexto: 'Y pronto, más temas',
  }),
  T.slideAviso({
    insignia: 'SI EMPIEZAS AHORA',
    titulo: 'Tu nota de hoy, frente al corte',
    texto: 'Al registrarte haces un diagnóstico y te preparamos el plan de cada día.',
    puntos: [
      ['🧭', 'Diagnóstico', 'con quince preguntas oficiales'],
      ['📅', 'Plan del día', 'qué toca hoy y cuánto tiempo'],
      ['🔁', 'Estudio por vueltas', 'tema a tema, en orden'],
    ],
    pieTexto: 'blucop.es',
  }),
  T.slideCierre('pregunta', { dato: 'simulacro del mes este sábado, gratis' }),
];
const nombres = ['1-portada.jpg', '2-simulacro.jpg', '3-promocion.jpg', '4-audio.jpg', '5-diagnostico.jpg', 'z-cierre.jpg'];

const navegador = await chromium.launch({ channel: 'chrome' }).catch(() => chromium.launch());
const pagina = await navegador.newPage({ viewport: { width: 1080, height: 1350 } });
for (let i = 0; i < paginas.length; i++) {
  await pagina.setContent(paginas[i], { waitUntil: 'networkidle' });
  await pagina.screenshot({ path: path.join(dir, nombres[i]), type: 'jpeg', quality: 92 });
}
await navegador.close();

const caption = [
  'Novedades en BluCop 🚔',
  [
    '🏁 Simulacro del mes: este sábado 28, de 10:00 a 22:00. Cien preguntas oficiales, las mismas para todos, un solo intento y la penalización del examen. Gratis, también si no eres Premium.',
    '👥 Tu promoción: preparas la oposición junto a quienes empezaron el mismo mes que tú, con clasificación cada semana.',
    '🎧 Lecciones en audio: cuatro o cinco minutos por lección de los temas que más caen, con las trampas del examen.',
    '🧭 Diagnóstico inicial: al registrarte ves tu nota de hoy frente al corte y te preparamos el plan de cada día.',
  ].join('\n\n'),
  '💬 ¿Te apuntas al simulacro del sábado? Comenta «yo».',
  '📤 Mándaselo a quien prepara la oposición contigo.',
  '📲 blucop.es (también en el link de la bio)',
  hashtagsDelDia(() => 0.37),
].join('\n\n');

writeFileSync(path.join(dir, 'caption.txt'), caption);
writeFileSync(path.join(dir, 'meta.json'), JSON.stringify({
  fecha: '2026-11-26', tipo: 'anuncio_novedades', formato: 'carrusel', slides: nombres, caption,
}, null, 2));
console.log(dir);
