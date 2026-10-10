// Datos PÚBLICOS y VERIFICADOS de la oposición a Policía Nacional (Escala Básica) para el
// reel «EL DATO» (modo `publico`). REGLA: cada entrada se ha comprobado en el texto del
// BOE por la API oficial (xml.php?id=…) el 2026-10-10. No añadir nada aquí sin leer la
// fuente primaria (nunca un blog de academia): una cifra inventada en un reel hunde la
// credibilidad de la cuenta. `cifra` es lo que rueda en el contador; `titular` lo que
// lee la voz; `sub` la consecuencia; `apoyo` son los tres chips secundarios.
export const DATOS_OPOSICION = [
  {
    id: 'plazas-2026', cifra: 2704, unidad: 'plazas', anio: 2026,
    titular: 'Plazas convocadas en 2026 para la Escala Básica.',
    sub: '2.163 de turno libre y 541 reservadas a militares profesionales de tropa y marinería.',
    apoyo: [['2.163', 'turno libre'], ['541', 'militares'], ['2.764', 'en 2025']],
    fuente: 'Resolución de 7 de julio de 2026, DGP · BOE 10-07-2026', url: 'https://www.boe.es/diario_boe/txt.php?id=BOE-A-2026-15055',
  },
  {
    id: 'plazas-3-anios', cifra: 8075, unidad: 'plazas en tres años', anio: 2026,
    titular: 'Plazas de Escala Básica convocadas entre 2024 y 2026.',
    sub: '2.607 en 2024, 2.764 en 2025 y 2.704 en 2026. Hay plazas: lo que falta es nota.',
    apoyo: [['2.607', '2024'], ['2.764', '2025'], ['2.704', '2026']],
    fuente: 'Resoluciones de convocatoria (BOE 28-08-2024, 11-08-2025 y 10-07-2026)', url: 'https://www.boe.es/diario_boe/txt.php?id=BOE-A-2025-16610',
  },
  {
    id: 'corte-1-75', cifra: 3785, unidad: 'aspirantes pasan la prueba de conocimientos', anio: 2026,
    titular: 'Solo pasan el examen de conocimientos 1,75 aspirantes por plaza libre.',
    sub: 'Con 2.163 plazas libres, siguen 3.785 personas. El resto se queda fuera aunque apruebe con más de 3.',
    apoyo: [['1,75', 'por plaza'], ['3', 'nota mínima'], ['2.163', 'plazas libres']],
    fuente: 'Base 6.1.1 de la convocatoria 2026 · BOE 10-07-2026', url: 'https://www.boe.es/diario_boe/txt.php?id=BOE-A-2026-15055',
  },
  {
    id: 'segundos-por-pregunta', cifra: 30, unidad: 'segundos por pregunta', anio: 2026,
    titular: 'Treinta segundos por pregunta: cien preguntas en cincuenta minutos.',
    sub: 'Tres alternativas y solo una verdadera. Dudar diez segundos de más en diez preguntas es perder casi dos minutos.',
    apoyo: [['100', 'preguntas'], ['50', 'minutos'], ['3', 'alternativas']],
    fuente: 'Base 6.1.1 de la convocatoria 2026 · BOE 10-07-2026', url: 'https://www.boe.es/diario_boe/txt.php?id=BOE-A-2026-15055',
  },
  {
    id: 'dos-fallos-un-acierto', cifra: 2, unidad: 'fallos borran un acierto', anio: 2026,
    titular: 'Cada dos fallos te quitan un acierto.',
    sub: 'La fórmula es aciertos menos errores partido por dos, sobre cien, por diez. Dejar en blanco no resta.',
    apoyo: [['A − E/2', 'fórmula'], ['0', 'resta en blanco'], ['0 a 10', 'escala']],
    fuente: 'Base 6.1.1 de la convocatoria 2026: [A–E/(n–1)]·10/P · BOE 10-07-2026', url: 'https://www.boe.es/diario_boe/txt.php?id=BOE-A-2026-15055',
  },
];
