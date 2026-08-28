// Campaña "cuenta atrás al examen" — Escala Básica, Promoción 43.
// Examen oficial: sábado 26 de septiembre de 2026, en acto único (conocimientos,
// psicotécnicos, CIB y personalidad). Fuente: convocatoria BOE 10-07-2026.
//
// Mientras la fecha esté dentro de la ventana, generar.mjs sustituye el calendario
// semanal normal por este y la franja de tarde pasa de días alternos a DIARIA
// (lib/candado.mjs consulta enCampania). El día después del examen todo vuelve solo
// al calendario de siempre: no hay nada que desactivar a mano.

export const FECHA_EXAMEN = '2026-09-26';
export const INICIO_CAMPANIA = '2026-08-29';

// Días de diferencia entre dos fechas YYYY-MM-DD (ambas se interpretan a mediodía UTC
// para que ningún cambio de hora mueva el resultado).
export function diasParaExamen(fecha) {
  return Math.round((Date.parse(FECHA_EXAMEN + 'T12:00:00Z') - Date.parse(fecha + 'T12:00:00Z')) / 86400000);
}

export function enCampania(fecha) {
  return fecha >= INICIO_CAMPANIA && fecha <= FECHA_EXAMEN;
}

// ── Calendario de mediodía ─────────────────────────────────────────────────
// El gancho de conversión ("el examen resuelto el mismo día") cae cada ~5 días y en los
// dos días clave (víspera y día del examen). El resto alterna pregunta en reel (la única
// superficie con distribución a no-seguidores) y repaso de pregunta oficial en carrusel,
// con un ranking de "lo que más cae" aproximadamente una vez por semana.
export function tipoMediodiaCampania(fecha) {
  const d = diasParaExamen(fecha);
  if (d <= 1 || d % 5 === 0) return 'gancho_examen';
  if (d % 7 === 3) return 'lo_que_mas_cae';
  return d % 2 === 0 ? 'reel' : 'repaso_oficial';
}

// ── Dato útil del día (post de cuenta atrás de la tarde) ───────────────────
// Se elige por días restantes (DATOS_EXAMEN[d % longitud]): con 30 entradas y 29 días de
// campaña no se repite ninguno. Los índices 0 y 1 están reservados a propósito para el
// día del examen y la víspera. REGLA: solo datos verificados de la convocatoria 2026
// (100 preguntas / 50 min / 3 opciones / fallos −0,5 / 2.704 plazas / acto único) o
// técnica de estudio sin cifras inventadas — la misma regla que copys.mjs.
export const DATOS_EXAMEN = [
  // Índice 0 = la TARDE del día del examen (21:15): el examen ya ha terminado.
  { t: 'Ya está. Enhorabuena por llegar', d: 'Presentarse ya te separa de miles que lo dejaron. El examen oficial resuelto y desarrollado se publica en blucop.es/examenes. Cuéntanos cómo ha ido en comentarios.' },
  { t: 'Mañana no se estudia: se descansa', d: 'Prepara hoy el DNI, el bolígrafo y la ropa. Cena pronto y duerme tus horas. Mañana tu mejor herramienta es la cabeza despejada, no un tema más.' },
  { t: '50 minutos, 100 preguntas', d: 'Son 30 segundos por pregunta. No te atasques: marca, salta y vuelve al final a por las dudosas. La gestión del reloj también es temario.' },
  { t: 'Los fallos restan la mitad', d: 'Cada error resta como medio acierto. Si descartas una de las tres opciones, contestar sale a cuenta. Entrena el descarte, no solo el acierto.' },
  { t: 'Tres opciones, no cuatro', d: 'El test oficial de Escala Básica tiene 3 opciones por pregunta. Entrena con el formato real: con tres, descartar una ya te deja al 50%.' },
  { t: '2.704 plazas te esperan', d: '2.163 de turno libre y 541 para militares profesionales. Es la Promoción 43. Una de esas plazas puede llevar tu nombre el 26-S.' },
  { t: 'El examen es un acto único', d: 'Conocimientos, psicotécnicos, CIB y personalidad: todo el mismo día, del tirón. Entrena la resistencia, no solo el temario.' },
  { t: 'El CIB no se estudia: se prepara', d: 'El Cuestionario de Información Biográfica no tiene temario. Respóndelo con calma y coherencia: la consistencia pesa más que la imagen perfecta.' },
  { t: 'En personalidad no hay nota buena', d: 'No busques la respuesta "correcta": busca la tuya, mantenida en el tiempo. Los cuestionarios detectan contradicciones antes que defectos.' },
  { t: 'Lee la pregunta dos veces', d: '"NO", "excepto", "siempre", "podrá" o "deberá": muchos fallos en preguntas fáciles son de lectura, no de temario. La segunda lectura es tu seguro.' },
  { t: 'Los psicos se entrenan a diario', d: 'Series, tablas y razonamiento: 20 minutos al día rinden más que 3 horas un domingo. El 26-S cuenta la velocidad, y la velocidad es hábito.' },
  { t: 'Simulacros a tiempo real', d: 'Al menos dos por semana con reloj: 100 preguntas, 50 minutos, sin pausas. El día del examen tu cuerpo debe reconocer el formato.' },
  { t: 'Tus fallos valen el doble', d: 'Repasa cada semana las preguntas que fallaste. Fallar dos veces la misma pregunta el 26 de septiembre es un lujo que no te puedes permitir.' },
  { t: 'Descarta antes de elegir', d: 'En casi todas las preguntas hay una opción claramente falsa. Fuera. Entre las dos que quedan, decide el matiz del enunciado, no la intuición.' },
  { t: 'Releer no es repasar', d: 'Releer se siente productivo y fija poco. Recuperar de memoria —test, esquemas en blanco, explicarlo en voz alta— es lo que deja huella.' },
  { t: 'Entrena a la hora del examen', d: 'Haz los simulacros a la hora real de la convocatoria cuando puedas: el cerebro rinde mejor en el horario que ha entrenado.' },
  { t: 'La pregunta fácil también puntúa', d: 'Una pregunta fácil vale lo mismo que una imposible. Asegura primero las tuyas y pelea después las dudosas. El orden importa.' },
  { t: 'El examen cae en sábado', d: 'Sábado 26 de septiembre. Si tus simulacros son entre semana, haz al menos los dos últimos en sábado por la mañana: mismo día, mismas sensaciones.' },
  { t: 'La normativa vigente manda', d: 'Las preguntas se corrigen con la norma vigente el día de la convocatoria. Si estudias con apuntes viejos, repásalos contra la ley actualizada.' },
  { t: 'Los repasos cortos ganan', d: 'Tres repasos de 20 minutos en tres días fijan más que una tarde entera de una sentada. El espaciado es el truco más barato que existe.' },
  { t: 'Quedan menos días que temas', d: 'Con el calendario en la mano ya no da tiempo a todo: prioriza. Los temas que más caen en examen primero; el resto, en repaso exprés.' },
  { t: 'El simulacro se corrige entero', d: 'La nota es el principio. El valor está en leer la explicación de cada fallo y de cada acierto dudoso. Ahí es donde se gana el punto siguiente.' },
  { t: 'Duerme como estudias', d: 'La memoria se consolida durmiendo. Recortar sueño para estudiar más es pagar un tema con dos. Estas semanas, el sueño es parte del plan.' },
  { t: 'Un tribunal, cien preguntas', d: 'El tribunal no pregunta opiniones: pregunta artículos, plazos, competencias y órganos. Lo memorizable con sistema es lo que decide la nota.' },
  { t: 'La víspera se ordena, no se aprende', d: 'La última semana no es para temas nuevos: es para esquemas, fallos recurrentes y repasos cortos. Lo nuevo de última hora desordena lo sabido.' },
  { t: 'El inglés y la cultura suman', d: 'Las preguntas de idioma y cultura general caen todos los años. Diez minutos al día bastan para que no te pillen por abandono.' },
  { t: 'Tu media importa más que tu pico', d: 'No te obsesiones con el mejor simulacro: mira la media de los últimos cinco. Esa es tu nota real hoy, y lo que hay que subir.' },
  { t: 'Los plazos se preguntan siempre', d: 'Horas de detención, plazos de recursos, edades, mayorías: los números son la munición favorita del tribunal. Llévalos en tarjetas.' },
  { t: 'El día D no se innova', d: 'Nada de estrenar estrategia, desayuno ni bolígrafo el 26-S. Todo lo que hagas ese día debe estar ya ensayado en tus simulacros.' },
  { t: 'Contesta con sistema, no con miedo', d: 'Primera pasada: las seguras. Segunda: las de descarte claro. Última: decide qué dudosas contestar sabiendo que el fallo resta la mitad.' },
];

export function datoDelDia(fecha) {
  const d = diasParaExamen(fecha);
  return DATOS_EXAMEN[((d % DATOS_EXAMEN.length) + DATOS_EXAMEN.length) % DATOS_EXAMEN.length];
}

// Línea de cuenta atrás que se añade al caption de TODAS las publicaciones de la campaña.
export function lineaCuentaAtras(fecha) {
  const d = diasParaExamen(fecha);
  if (d === 0) return '🚨 Día de examen de Escala Básica. El examen resuelto, en blucop.es/examenes.';
  if (d === 1) return '⏳ MAÑANA es el examen de Escala Básica (26-S).';
  return `⏳ Quedan ${d} días para el examen de Escala Básica (26 de septiembre).`;
}
