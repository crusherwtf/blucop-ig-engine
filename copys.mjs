// Banco de copys: ganchos, CTAs y hashtags. Todo se elige con semilla diaria para no repetir.
//
// Regla de oro de la primera línea: Instagram corta el caption en ~40-50 caracteres antes del
// "… más". Los ganchos van cortos A PROPÓSITO: si el gancho se corta, no engancha.

export const GANCHOS = {
  pregunta: [
    'El 80% falla esta pregunta 👇',
    'Cayó en el examen oficial 👇',
    'Pregunta real. ¿La tienes?',
    '¿La aciertas a la primera?',
    'Tu simulacro de hoy empieza aquí 👇',
    'Esta la fallan hasta los de 2º año.',
  ],
  pregunta_dificil: [
    'La trampa está en una palabra ⚠️',
    'Solo 2 de cada 10 la aciertan.',
    'Esta separa a los que aprueban.',
    'Nivel examen real. Sin ayudas 👀',
  ],
  sabias: [
    'Esto cae más de lo que crees 👇',
    'El dato que casi nadie lleva bien:',
    'Apunta esto en tu libreta 📝',
    'Pequeño detalle, pregunta de examen:',
  ],
  psico: [
    'La media son 20 segundos. ¿Y tú?',
    'Psicotécnico exprés ⚡',
    '¿Lo sacas en menos de 15s?',
    'Tu cerebro en modo oposición 🧠',
  ],
  esquema: [
    'Un tema entero en una pantalla 📌',
    'Guárdalo: repaso de 30 segundos.',
    'Esto vale más que 3h de subrayar.',
    'El esquema que te salva el tema 🔖',
  ],
  reto: [
    '¿Cuánto sacarías HOY? 🎯',
    'Domingo de simulacro. Sin trampas.',
    'Tu nota real en 20 preguntas 👇',
  ],
  reel: [
    'Tu oposición entera en el móvil 📱',
    'Así estudia la nueva generación 👇',
    'Deja de estudiar a ciegas.',
  ],
};

// Segunda línea: da la razón para quedarse (contexto/valor), nunca repite el gancho.
export const CONTEXTO = {
  pregunta: [
    'Es de un examen oficial: si la fallas hoy, la aciertas en junio.',
    'Léela dos veces. La correcta se descarta sola si vas con calma.',
    'Las que duelen son las que se quedan. Por eso las publicamos.',
  ],
  pregunta_dificil: [
    'No es difícil por el temario: es difícil por cómo está redactada.',
    'Aquí no se falla por no estudiar. Se falla por leer rápido.',
    'Este tipo de pregunta es la que decide el corte.',
  ],
  sabias: [
    'De estos detalles salen las preguntas que nadie ve venir.',
    'Lo que hoy parece una curiosidad, en el examen es un punto.',
    'Repásalo en frío dentro de una semana y lo tienes para siempre.',
  ],
  psico: [
    'En el examen no cuenta solo acertar: cuenta el tiempo.',
    'Los psicotécnicos no se estudian, se entrenan. Un rato cada día.',
    'La clave está en ver el patrón, no en calcular rápido.',
  ],
  esquema: [
    'Lo esencial del tema, sin paja, para el repaso de antes de dormir.',
    'Si sabes explicar el tema con estos puntos, lo llevas.',
    'Repasar no es releer: es reconstruir el esquema de memoria.',
  ],
  reto: [
    'Saber por dónde vas es la mitad del trabajo.',
    'Sin nota real no hay plan real. Hazlo y ajusta la semana.',
  ],
  reel: [
    'Temario, test, psicotécnicos y un preparador con IA en el mismo sitio.',
    'Lo que llevas bien y lo que no, medido. Sin autoengaños.',
  ],
};

// Pregunta abierta final: los comentarios son la señal más rápida de alcance.
export const PIE_ENGAGEMENT = {
  pregunta: '👇 Comenta tu respuesta ANTES de deslizar. Sin trampas.',
  pregunta_dificil: '👇 Comenta tu letra antes de ver la solución. A ver quién no cae.',
  sabias: '💬 ¿Lo sabías o te pilla nuevo? Dilo en comentarios.',
  psico: '⏱️ Comenta tu tiempo y tu respuesta.',
  esquema: '💬 ¿Qué tema quieres que resuma el próximo?',
  reto: '🎯 Haz el simulacro y comenta tu nota /10. Honestidad de opositor.',
  reel: '💬 ¿Qué parte del temario llevas peor? Te leo.',
};

// CTA de guardado: es la acción que más pesa para que el post siga circulando.
export const GUARDADO = {
  pregunta: '🔖 Guárdalo para repasarlo el domingo.',
  pregunta_dificil: '🔖 Guárdalo: esta caerá otra vez.',
  sabias: '🔖 Guárdalo y repásalo en una semana.',
  psico: '🔖 Guárdalo y cronométrate otra vez mañana.',
  esquema: '🔖 Guárdalo y mándaselo a tu compañero de academia.',
  reto: '🔖 Guárdalo y compara tu nota dentro de un mes.',
  reel: '🔖 Guárdalo si vas en serio con la convocatoria.',
};

export const CTAS = [
  '📲 60.070 preguntas, temario completo y Cerberus (tu preparador IA) en BluCop → link en bio',
  '📲 Entrena esto a diario en BluCop: temario, test y psicos con IA → link en bio',
  '📲 En BluCop tienes el temario completo + 10.586 psicotécnicos → link en bio',
];

// La campaña de Fundadores es el gancho de conversión: se añade mientras queden plazas.
export function ctaFundadores(plazasRestantes) {
  if (plazasRestantes == null || plazasRestantes <= 0) return '';
  return `🎁 Los 100 primeros registrados tienen un mes de Premium GRATIS. Quedan ${plazasRestantes} plazas de Fundador.`;
}

// Instagram 2026: pocos hashtags y específicos > 30 genéricos.
export const HASHTAGS = [
  '#policianacional', '#oposiciones', '#opositor', '#oposicionespolicianacional',
  '#cnp', '#opositores', '#testpolicianacional', '#psicotecnicos',
  '#escalabasica', '#policia', '#oposicionpolicia', '#estudiaroposiciones',
];

export function hashtagsDelDia(rng, n = 7) {
  const pool = [...HASHTAGS];
  const out = [];
  while (out.length < n && pool.length) out.push(pool.splice(Math.floor(rng() * pool.length), 1)[0]);
  return out.join(' ');
}
