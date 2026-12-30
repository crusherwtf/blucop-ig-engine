// Banco de copys: ganchos, CTAs y hashtags. Todo se elige con semilla diaria para no repetir.
//
// Regla de oro de la primera línea: Instagram corta el caption en ~40-50 caracteres antes del
// "… más". Los ganchos van cortos A PROPÓSITO: si el gancho se corta, no engancha.

export const GANCHOS = {
  // OJO: nada de porcentajes inventados ("el 80% falla", "solo 2 de cada 10 aciertan").
  // El gancho se elige al azar, sin relación con la pregunta, así que esos datos eran
  // falsos: no hay estadística de aciertos por pregunta (la tabla `resultados` tiene
  // ~235 filas). Una marca que vende preparación no puede publicar cifras que se inventa.
  pregunta: [
    'De las que más se fallan 👇',
    'Cayó en el examen oficial 👇',
    'Pregunta real. ¿La tienes?',
    '¿La aciertas a la primera?',
    'Tu simulacro de hoy empieza aquí 👇',
    'Esta la fallan hasta los de 2º año.',
  ],
  pregunta_dificil: [
    'La trampa está en una palabra ⚠️',
    'Esta se falla por leer rápido.',
    'Esta separa a los que aprueban.',
    'Nivel examen real. Sin ayudas 👀',
  ],
  concepto: [
    '¿Sabrías definirlo sin mirar? 👇',
    'Si dudas aquí, te cuesta el tema.',
    'Concepto que cae y nadie repasa 👇',
    'Tápalo y respóndelo de memoria.',
  ],
  tres_claves: [
    'Tres cosas que caen SIEMPRE 📌',
    'Si te sabes estas tres, vas bien.',
    'El tema resumido en 3 puntos 👇',
    'Lo mínimo que tienes que llevar.',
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
  // El reel de pregunta (animado, con cronómetro y voz) es la pieza principal del
  // calendario desde el 2026-10-08. El gancho va en la PRIMERA línea del caption: es lo
  // único que se lee antes del "… más", y tiene que ser concreto y honesto.
  reel: [
    'Pregunta real de examen. Tienes 6 segundos ⏱️',
    '¿La aciertas antes de que acabe el cronómetro?',
    'Cayó en el examen oficial. Comenta tu letra 👇',
    'Así pregunta el tribunal. ¿La tienes?',
    'Tu letra en comentarios ANTES de ver la respuesta.',
  ],
  reel_trampa: [
    'La palabra que hace fallar esta pregunta ⚠️',
    'Fácil de temario, difícil de leer. ¿Caes?',
    'Pregunta trampa del examen oficial 👇',
    'Léela dos veces. La trampa está marcada.',
  ],
  reel_psico: [
    '¿Lo sacas en 12 segundos? ⏱️',
    'Psicotécnico contrarreloj. Como en el examen.',
    'Si tardas más de 12 s, hay que entrenarlo 🧠',
    'Rápido: ¿cuál es? Comenta tu letra 👇',
  ],
  // «NO LO CONFUNDAS» (domingo): dos conceptos del temario que se mezclan + quiz A o B.
  // Ganchos ≤45 caracteres, sin cifras ni estadísticas inventadas.
  reel_duelo: [
    '¿Sabes la diferencia? Comenta A o B 👇',
    'Dos conceptos que se confunden. ¿Cuál es?',
    'No lo confundas: tienes 5 segundos ⏱️',
    'Parecen lo mismo. No lo son 👀',
    'La confusión clásica del temario 🧠',
    '¿A o B? Piénsalo antes de la respuesta.',
  ],
  // «EL NÚMERO» (tarde, días impares): una cifra o plazo propuesto como respuesta y se juzga V o F.
  // Ganchos ≤45 caracteres (con {heroe} ya sustituido), sin desvelar si es verdadero ni inventar cifras.
  reel_numero: [
    '¿Verdadero o falso? Tienes 5 segundos ⏱️',
    '{heroe}: ¿verdadero o falso? 👇',
    'Una cifra. ¿Verdadero o falso?',
    'Cifras que se confunden en el examen 🔢',
    '¿Te la cuelan? Comenta V o F 👇',
    'Piénsalo bien: ¿V o F? 🔢',
  ],
  // «EL DATO» (jueves): cifras contadas del banco de exámenes oficiales.
  reel_dato: [
    'Contado pregunta a pregunta, no a ojo 📊',
    '¿Estudias lo que más cae? Mira esto 👇',
    'Hemos contado las preguntas oficiales 📊',
    'Datos de exámenes oficiales, sin inventar.',
    '¿Lo llevas? El dato de la semana 📊',
    'Esta cifra cambia tu orden de repaso 📊',
  ],
  reel_anuncio: [
    'Tu oposición entera en el móvil 📱',
    'Así estudia la nueva generación 👇',
    'Deja de estudiar a ciegas.',
  ],
  test_5: [
    '¿Aprobarías hoy? 5 preguntas oficiales 👇',
    '5 preguntas literales de examen. Sin mirar.',
    'Test exprés: apunta tus 5 letras 📝',
    'Cinco oficiales. ¿Cuántas sacas?',
  ],
  repaso_tema: [
    'Un tema entero en 6 claves 📌',
    'Tápalo, respóndelo, pasa. Repaso de 1 minuto.',
    'Si te sabes estas 6, llevas el tema.',
    'Guárdalo para la noche antes 🔖',
  ],
  datos: [
    'Lo que MÁS cae en el examen, con datos 📊',
    'Hemos contado 600 preguntas oficiales 👇',
    'Datos, no corazonadas: así reparte el tribunal.',
    'Antes de repasar, mira esto 📊',
  ],
  motivacion: [
    'Para el día que pese la oposición 💙',
    'Léelo antes de abrir el tema 👇',
    'Si estás opositando, esto es para ti.',
    'Hoy también se estudia. Y lo sabes.',
    'Guárdalo para un día duro 🖤',
  ],
  // ── Campaña cuenta atrás al 26-S ──
  cuenta_atras: [
    'Un día menos. Un dato más 👇',
    'La cuenta atrás no espera ⏳',
    'Hoy toca este dato. Apúntalo 📝',
    'Cada día, un dato que suma 👇',
  ],
  repaso_oficial: [
    'Así pregunta el tribunal 👇',
    'Cayó en el examen oficial. Literal.',
    'Pregunta oficial. ¿La tienes?',
    'Esto ya lo preguntaron. Volverá.',
  ],
  lo_que_mas_cae: [
    'Lo que MÁS cae en el examen 📊',
    'Datos, no corazonadas 📊',
    '5 exámenes oficiales analizados 👇',
    'Prioriza: esto es lo que más cae.',
  ],
  gancho_examen: [
    'El 26-S, el examen resuelto AQUÍ.',
    'Atento a lo que viene el 26-S 👇',
    'El día del examen pasa algo aquí 👇',
    'Guárdate esta cuenta para el 26-S.',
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
    'Pregunta literal de un examen oficial de Escala Básica. Así redacta el tribunal, así te la vas a encontrar.',
    'Si la fallas hoy, la aciertas en el examen. Por eso las publicamos.',
    'Léela con calma: con tres opciones, descartar una ya te deja al 50 %.',
  ],
  reel_trampa: [
    'No se falla por no saber el temario: se falla por leer rápido. Una palabra cambia la pregunta entera.',
    'El tribunal usa NO, EXCEPTO y SALVO para separar a quien lee de quien adivina.',
  ],
  reel_psico: [
    'En el examen no cuenta solo acertar: cuenta el tiempo. Los psicos se entrenan, no se estudian.',
    'La clave está en ver el patrón, no en calcular rápido.',
  ],
  reel_duelo: [
    'Parejas de conceptos del temario de Escala Básica que suelen mezclarse. Cada clave sale del temario de BluCop, con su norma al pie.',
    'Saber la definición de cada uno no basta: el examen te pone los dos juntos y te pide distinguirlos.',
  ],
  reel_numero: [
    'Plazos, cantidades y mayorías: lo primero que se olvida. Una cifra propuesta por reel y tú decides si es la buena, con su porqué.',
    'En el examen te dan varias cifras parecidas y te piden la correcta: aquí se entrena a detectar la que no encaja.',
  ],
  reel_dato: [
    'Hemos contado las preguntas de los exámenes oficiales de Escala Básica, tema a tema. Esto no es intuición: son datos del banco de BluCop.',
    'No se estudia todo por igual: se prioriza lo que más cae. Las cifras salen de contar las preguntas oficiales, una a una.',
  ],
  reel_anuncio: [
    'Temario, test, psicotécnicos y un preparador con IA en el mismo sitio.',
    'Lo que llevas bien y lo que no, medido. Sin autoengaños.',
  ],
  test_5: [
    'Cinco preguntas literales de exámenes oficiales de Escala Básica. Apunta tus letras y compruébalas en la penúltima slide.',
    'Hazlo sin mirar la solución: el examen no te deja volver atrás.',
  ],
  repaso_tema: [
    'Seis ideas firmes valen más que treinta páginas releídas. Una clave por slide: tápala y respóndela de memoria.',
    'Repasar no es releer: es recuperar de memoria. Este carrusel está hecho para eso.',
  ],
  datos: [
    'Hemos contado las preguntas de los exámenes oficiales de Escala Básica, tema a tema. Esto no es intuición: son datos del banco de BluCop.',
    'No se estudia todo por igual: se prioriza lo que más cae. Esta lista es tu orden de repaso.',
  ],
  concepto: [
    'Reconocerlo es fácil; definirlo con precisión es lo que puntúa.',
    'En el test no te piden la idea: te piden la palabra exacta.',
    'Si lo puedes explicar en voz alta, lo llevas. Si no, repásalo.',
  ],
  tres_claves: [
    'No es todo el tema. Es lo que no te puedes permitir fallar.',
    'Tres ideas hoy valen más que releer treinta páginas mañana.',
    'Repásalas en voz alta antes de dormir y mañana siguen ahí.',
  ],
  motivacion: [
    'La cabeza también es temario. Entrénala como lo demás.',
    'A todos les pesó alguna vez. Aprobaron los que siguieron.',
    'Un minuto de cabeza fría vale una tarde entera de estudio.',
  ],
  cuenta_atras: [
    'Cada día hasta el examen, un dato útil de la convocatoria. Guárdalos todos.',
    'La recta final no se improvisa: se planifica día a día. Este dato es el de hoy.',
    'Un dato al día hasta el 26-S. El día del examen los llevarás todos.',
  ],
  repaso_oficial: [
    'Es una pregunta literal de un examen oficial. Así redacta el tribunal, así te la vas a encontrar.',
    'Los exámenes oficiales son la mejor pista de lo que viene: el tribunal se repite más de lo que crees.',
    'Si dominas cómo preguntan, ya llevas medio punto. El temario es la otra mitad.',
  ],
  lo_que_mas_cae: [
    'Hemos contado las preguntas de los últimos 5 exámenes oficiales, tema a tema. Esto no es intuición: son datos.',
    'A tres semanas del examen no se estudia todo por igual: se prioriza lo que más cae.',
    'Si el tribunal se parece a sus últimos 5 exámenes, esta lista es tu orden de repaso.',
  ],
  gancho_examen: [
    'El mismo día del examen publicaremos el examen oficial RESUELTO y desarrollado, gratis, en blucop.es/examenes.',
    'Mientras llega el 26-S: los exámenes oficiales 2021-2025 ya están en PDF gratis (con y sin soluciones) en blucop.es/examenes.',
    'Saliendo del examen querrás saber tu nota. Aquí tendrás la corrección desarrollada, pregunta a pregunta.',
  ],
};

// Pregunta abierta final: los comentarios son la señal más rápida de alcance.
export const PIE_ENGAGEMENT = {
  cuenta_atras: '💬 ¿Cómo llevas la recta final? Cuéntalo en comentarios.',
  repaso_oficial: '👇 Comenta tu letra ANTES de deslizar. Como en el examen: sin trampas.',
  lo_que_mas_cae: '💬 ¿Cuál de estos temas llevas peor? Dilo en comentarios.',
  gancho_examen: '💬 Etiqueta a quien se presenta el 26-S. Le interesa saberlo.',
  pregunta: '👇 Comenta tu respuesta ANTES de deslizar. Sin trampas.',
  pregunta_dificil: '👇 Comenta tu letra antes de ver la solución. A ver quién no cae.',
  sabias: '💬 ¿Lo sabías o te pilla nuevo? Dilo en comentarios.',
  psico: '⏱️ Comenta tu tiempo y tu respuesta.',
  esquema: '💬 ¿Qué tema quieres que resuma el próximo?',
  reto: '🎯 Haz el simulacro y comenta tu nota /10. Honestidad de opositor.',
  reel: '👇 Comenta tu letra ANTES de ver la respuesta. Y etiqueta a quien oposita contigo.',
  reel_trampa: '👇 ¿Has caído? Comenta tu letra. A ver quién la ve venir.',
  reel_psico: '⏱️ Comenta tu letra y los segundos que has tardado.',
  reel_duelo: '👇 Comenta A o B antes de ver la respuesta.',
  reel_numero: '🔢 Comenta V o F antes de ver la respuesta.',
  reel_dato: '💬 ¿Lo llevas? Comenta SÍ o NO.',
  reel_anuncio: '💬 ¿Qué parte del temario llevas peor? Te leo.',
  test_5: '💬 Comenta tu resultado: x/5. Honestidad de opositor.',
  repaso_tema: '💬 ¿Qué tema quieres que resumamos el próximo?',
  datos: '💬 ¿Cuál de estos temas llevas peor? Dilo en comentarios.',
  concepto: '💬 Defínelo en comentarios ANTES de deslizar. A ver quién lo clava.',
  tres_claves: '💬 ¿Añadirías una cuarta? Dila en comentarios.',
  motivacion: '💬 Etiqueta a quien está opositando contigo. Le hará falta leerlo.',
};

// CTA de guardado: es la acción que más pesa para que el post siga circulando.
export const GUARDADO = {
  cuenta_atras: '🔖 Guarda la serie completa: un dato al día hasta el examen.',
  repaso_oficial: '🔖 Guárdala: las oficiales son las que se repiten.',
  lo_que_mas_cae: '🔖 Guárdalo: es tu orden de repaso para la recta final.',
  gancho_examen: '🔖 Guárdalo y vuelve el 26-S: aquí estará el examen resuelto.',
  pregunta: '🔖 Guárdalo para repasarlo el domingo.',
  pregunta_dificil: '🔖 Guárdalo: esta caerá otra vez.',
  sabias: '🔖 Guárdalo y repásalo en una semana.',
  psico: '🔖 Guárdalo y cronométrate otra vez mañana.',
  esquema: '🔖 Guárdalo y mándaselo a tu compañero de academia.',
  reto: '🔖 Guárdalo y compara tu nota dentro de un mes.',
  reel: '📤 Mándaselo a tu compañero de academia: que la haga él también.',
  reel_trampa: '📤 Mándaselo a quien siempre lee rápido.',
  reel_psico: '📤 Rétale a tu compañero: mándaselo y que diga su tiempo.',
  reel_duelo: '📤 Mándaselo a quien siempre confunde estos dos.',
  reel_numero: '📤 Mándaselo a quien siempre mezcla los plazos.',
  reel_dato: '🔖 Guárdalo: es tu orden de repaso para la recta final.',
  reel_anuncio: '🔖 Guárdalo si vas en serio con la convocatoria.',
  test_5: '🔖 Guárdalo y repítelo en una semana: lo que falles dos veces es lo que hay que repasar.',
  repaso_tema: '🔖 Guárdalo para el repaso de la noche anterior.',
  datos: '🔖 Guárdalo: es tu orden de repaso para la recta final.',
  concepto: '🔖 Guárdalo: estos son los que se caen la semana antes.',
  tres_claves: '🔖 Guárdalo para el repaso de la noche anterior.',
  motivacion: '🔖 Guárdalo para el día que quieras dejarlo.',
};

export const CTAS = [
  '📲 +45.000 preguntas, temario completo y simulacros con nota real en BluCop → link en bio',
  '📲 Entrena esto a diario en BluCop: temario, test y psicos con IA → link en bio',
  '📲 En BluCop tienes el temario completo + 10.586 psicotécnicos → link en bio',
];

// La campaña de Fundadores es el gancho de conversión: se añade mientras queden plazas.
// Desde 2026-10-04 la promo de Fundadores terminó: la sustituye la prueba de
// un mes de Premium gratis (con tarjeta, cancelable). El parámetro se ignora; se
// conserva la firma para no tocar a todos los generadores.
export function ctaFundadores(_plazasRestantes) {
  return ofertaActual().cta;
}

// Fin del modo gratis (decisión del 9-oct-2026): desde el 1-nov-2026 00:00
// (Madrid) BluCop es solo para suscriptores. Hasta entonces se anuncia el cambio
// y el precio especial para siempre de quien ya tenga cuenta; después, la
// prueba de 7 días del plan normal. Misma fecha que `config_pago` en Supabase.
export const MODO_PAGO_DESDE = Date.parse('2026-10-31T23:00:00Z');

// Black Friday (decisión del 29-oct-2026): hasta el 30-nov-2026 incluido (Madrid), TODA cuenta
// se suscribe a 5,99 €/mes para siempre, con 7 días gratis. Después vuelve sola la oferta normal.
export const PRECIO_ESPECIAL_HASTA = Date.parse('2026-11-30T23:00:00Z');

export function ofertaActual(ahora = Date.now()) {
  if (ahora >= MODO_PAGO_DESDE && ahora < PRECIO_ESPECIAL_HASTA) {
    return {
      cta: '🎁 Black Friday: prueba BluCop 7 días gratis en blucop.es y después 5,99 €/mes para siempre. Hasta el 30 de noviembre; cancela cuando quieras.',
      slide: ['Black Friday:', '5,99 €', 'al mes', 'para siempre'],
      reel: 'Black Friday: <strong>5,99 €/mes para siempre</strong>',
    };
  }
  if (ahora >= MODO_PAGO_DESDE) {
    return {
      cta: '🎁 Prueba BluCop 7 días gratis en blucop.es. Después 8,99 €/mes; cancela cuando quieras.',
      // Para las slides: [antes del número, número destacado, después]
      slide: ['Prueba', '7 días', 'de BluCop', 'gratis'],
      reel: 'Prueba BluCop <strong>7 días gratis</strong>',
    };
  }
  return {
    cta: '📣 Desde el 1 de noviembre BluCop pasa a ser de pago. Crea tu cuenta antes en blucop.es y tendrás precio especial para siempre: 5,99 €/mes.',
    slide: ['Cuenta antes del 1-nov:', '5,99 €', 'al mes', 'para siempre'],
    reel: 'Antes del 1-nov: <strong>5,99 €/mes para siempre</strong>',
  };
}

// Instagram 2026: los hashtags ya casi no reparten (los estudios de 2026 los asocian a
// MENOS alcance, no a más); se dejan 4-5 específicos del nicho solo como señal temática.
export const HASHTAGS = [
  '#policianacional', '#oposiciones', '#opositor', '#oposicionespolicianacional',
  '#cnp', '#opositores', '#testpolicianacional', '#psicotecnicos',
  '#escalabasica', '#oposicionpolicia',
];

export function hashtagsDelDia(rng, n = 5) {
  const pool = [...HASHTAGS];
  const out = [];
  while (out.length < n && pool.length) out.push(pool.splice(Math.floor(rng() * pool.length), 1)[0]);
  return out.join(' ');
}

// ── Frases del reel de motivación (post de tarde, días alternos) ───────────
// Reglas del banco: frases PROPIAS (nada de citas de terceros), español de España, segunda
// persona, sin porcentajes ni datos inventados (misma regla que los ganchos) y cortas
// (< ~105 caracteres) para que quepan en tipografía grande sobre el vídeo.
export const FRASES_MOTIVACION = [
  'Nadie aplaude las madrugadas. Las aplaude el tribunal.',
  'El día del examen no se improvisa: se llega.',
  'Hoy no te apetece. Estudia hoy precisamente por eso.',
  'La plaza no es de quien más sabe: es de quien no se fue.',
  'Un tema al día no es motivación. Es oficio.',
  'Tu excusa de hoy es la ventaja de otro.',
  'El uniforme empieza en tu escritorio.',
  'Suspender no te saca de la oposición. Rendirte, sí.',
  'Cada test que fallas hoy es uno que aciertas en el examen.',
  'No estudias para un examen. Estudias para una vida.',
  'La constancia es silenciosa. El resultado, no.',
  'El corte no se baja llorando: se sube estudiando.',
  'Hay gente que sueña con la placa. Tú madrugas por ella.',
  'Nadie recuerda las series que no vio. La plaza se recuerda toda la vida.',
  'Tu familia no lo entiende. Tu yo de uniforme se lo explicará.',
  'Repetir convocatoria no es fracasar: es seguir en la pelea.',
  'El temario no se hace más corto. Tú te haces más fuerte.',
  'Estudia como si quedara una plaza. La tuya.',
  'Aprueban los que siguen aquí en marzo.',
  'Un mal día de estudio le gana a un buen día de excusas.',
  'El tribunal no pregunta cómo te sentías. Pregunta el temario.',
  'Silencio, flexo y 90 minutos. Ahí se ganan las plazas.',
  'Que el lunes te encuentre con el tema empezado.',
  'No hay atajos hacia la placa. Hay hábitos.',
  'Hoy toca. Aunque llueva, aunque pese, aunque nadie mire.',
  'La oposición se aprueba los días que no te apetece.',
  'Tu ritmo puede ser lento. Rendirte no es un ritmo.',
  'Piensa en el patio de la academia de Ávila. Ahora abre el tema.',
  'Cada repaso es un voto a tu favor el día del examen.',
  'No compites contra miles. Compites contra tu versión de ayer.',
  'La motivación te arranca. La disciplina te lleva a Ávila.',
  'Se te olvidará este día. No se te olvidará el día de la jura.',
  'Deja de contar los temas que te faltan. Cuenta los repasos que llevas.',
  'Estudiar cansado también cuenta. Y a veces cuenta doble.',
  'El opositor que aprueba no es especial. Es constante.',
  'Tu momento no llega: se fabrica en tu mesa.',
  'Falla en el simulacro todo lo que necesites. Ahí es gratis.',
  'Un test más y cierras. Ese «uno más» es la diferencia.',
  'Nadie ve las horas que le echas. El día de la jura las verán todos.',
  'El día que dudes, relee por qué empezaste.',
  'Ni un día a cero. Aunque sea un test de diez preguntas.',
  'La plaza no se desea: se trabaja.',
  'Siéntate. Empieza. El resto viene solo.',
  'Tu peor simulacro vale más que tu mejor excusa.',
  'Se estudia con la cabeza. Se aprueba con el calendario.',
  'Cuando quieras dejarlo, recuerda: alguien con tus mismas dudas aprobó.',
  'El azul te va a quedar mejor que ninguna excusa.',
  'Psicos, temario, inglés. Uno a uno. Todos los días.',
  'Cada convocatoria tiene una lista de aptos. Trabaja para estar en ella.',
  'Descansar es parte del plan. Abandonar no.',
  'Si hoy solo puedes con un repaso, haz ese repaso.',
  'La oposición premia una sola cosa: volver cada día.',
  'El examen se gana en agosto.',
  'Todos los aprobados tuvieron un día como el tuyo. Siguieron.',
  'El flexo encendido a las seis dice más que mil frases.',
  'Ese scroll no puntúa. El artículo 104, sí.',
];
