// Ritmo semanal y especiales de las historias diarias. Lo comparten `crear-calendario.mjs`
// (que escribe calendario.json) y `generar-historia.mjs` (que lo usa si una fecha no está
// en el calendario).
//
// Ritmo semanal: L pregunta · M artículo · X psico · J dato · V pregunta · S frase · D cuenta atrás.
// Los textos de oferta coinciden con ofertaActual() de copys.mjs: 5,99 €/mes para siempre
// hasta el 31-oct; 7 días gratis y 8,99 €/mes desde el 1-nov.
export const RITMO = { 1: 'h_pregunta', 2: 'h_articulo', 3: 'h_psico', 4: 'h_dato', 5: 'h_pregunta', 6: 'h_frase', 0: 'h_cuenta_atras' };

export const OBJETIVOS = {
  octubre: { fecha: '2026-11-01', titulo: 'para el precio especial', sub: 'Desde el 1-nov BluCop es de pago. Con cuenta antes: 5,99 €/mes para siempre.' },
  noviembre: { fecha: '2026-12-01', titulo: 'de precio especial', sub: 'El 30 de noviembre es el último día de 5,99 €/mes para siempre.' },
  diciembre: { fecha: '2027-01-01', titulo: 'para 2027', sub: 'El año de tu examen empieza con el temario al día.' },
};

export const ESPECIALES = {
  '2026-10-12': { tipo: 'h_pregunta', params: { filtro_tema: [2, 3], enunciado_regex: 'Constituci|Cortes Generales|Tribunal Constitucional|Defensor del Pueblo|Congreso|Senado|Corona', chip: '12 DE OCTUBRE · FIESTA NACIONAL' } },
  '2026-10-31': { tipo: 'h_pregunta', params: { skin: 'halloween', chip: 'PREGUNTA DE MIEDO 🎃' } },
  '2026-11-01': { tipo: 'h_especial', params: { titulo: 'Desde hoy BluCop es de pago', sub: 'Prueba 7 días gratis en blucop.es. Después 8,99 €/mes; cancela cuando quieras.', emoji: '🚀' } },
  '2026-11-30': { tipo: 'h_especial', params: { titulo: 'Último día del precio especial', sub: 'Hoy acaba 5,99 €/mes para siempre. Mañana, 8,99 €.', emoji: '⏳' } },
  '2026-12-06': { tipo: 'h_articulo', params: { articulo_fijo: 'Art. 1 CE', chip: '6 DE DICIEMBRE · DÍA DE LA CONSTITUCIÓN' } },
  '2026-12-12': { tipo: 'h_especial', params: { titulo: 'Simulacro gratis el sábado 26', sub: 'Cien preguntas oficiales, las mismas para todos. Apúntate en blucop.es/simulacro', emoji: '📝' } },
  '2026-12-19': { tipo: 'h_especial', params: { titulo: 'Dentro de una semana, simulacro', sub: 'Gratis y en cincuenta minutos. ¿Con quién comparas nota? blucop.es/simulacro', emoji: '⏱️' } },
  '2026-12-24': { tipo: 'h_especial', params: { titulo: 'Nochebuena. Hoy no se estudia.', sub: 'Mañana tampoco. El lunes, sí.', emoji: '🎄' } },
  '2026-12-25': { tipo: 'h_especial', params: { titulo: 'Mañana, simulacro gratis', sub: 'De 10:00 a 22:00. Un solo intento. blucop.es/simulacro', emoji: '🎯' } },
  '2026-12-26': { tipo: 'h_especial', params: { titulo: 'El simulacro está abierto', sub: 'Hasta las 22:00. Cien preguntas, cincuenta minutos. blucop.es/simulacro', emoji: '🔔' } },
  '2026-12-31': { tipo: 'h_especial', params: { titulo: '2027 es el año', sub: 'Lo que estudies hoy es lo que te pregunten mañana. Feliz año.', emoji: '🎆' } },
};

export function objetivoDeMes(fecha) {
  const mes = fecha.slice(5, 7);
  return mes === '10' ? OBJETIVOS.octubre : mes === '11' ? OBJETIVOS.noviembre : OBJETIVOS.diciembre;
}

// Entrada de calendario para una fecha (especial > ritmo semanal).
export function entradaPorDefecto(fecha) {
  if (ESPECIALES[fecha]) return { fecha, ...ESPECIALES[fecha] };
  const tipo = RITMO[new Date(fecha + 'T12:00:00Z').getUTCDay()];
  return tipo === 'h_cuenta_atras' ? { fecha, tipo, params: { objetivo: objetivoDeMes(fecha) } } : { fecha, tipo };
}
