# BluCop IG Engine — publicaciones de Instagram automáticas

Sistema que genera y publica publicaciones en @blucop_app usando el contenido REAL de
BluCop (60.070 preguntas, conceptos clave, esquemas) con la marca de la app.
Montado el 2026-07-28 en sustitución del "sistema" anterior (publicación manual esporádica).

## Calendario (desde el 2026-10-08)

**Por qué cambió.** Diez semanas de métricas (ago → oct) decían lo mismo: el reel mudo de
10 s con la pregunta en texto fijo sobre el vídeo desenfocado de la app se quedaba en 20-50
de alcance, los carruseles de 2 slides en 5-15 y la frase de motivación de la tarde era la
pieza peor medida tres semanas seguidas; **0 guardados y 0 envíos en toda la ventana**.
El 8-oct se analizó qué publican las cuentas del nicho que sí funcionan con un tamaño
parecido (Damián Cantero, 8K seguidores y 8-30K visualizaciones por reel; OPN, 9K y hasta
25K; Academia Central, 4K y 5-12K): reels con **voz y ritmo** (sonido original, nunca
mudos), contenido de examen **contrarreloj**, **datos reales de la oposición** (qué cae,
cuánto, rankings, notas de corte) y una CTA de comentario con palabra clave (79
comentarios en un reel de OPN). Y lo que Instagram pondera en 2026: tiempo de visionado,
envíos por DM y guardados; los hashtags ya casi no reparten.

**Mediodía (~12:00, todos los días).**

| Día | Tipo | Qué es |
|---|---|---|
| L | `reel` | Pregunta oficial **animada**: entra con barrido, opciones una a una, la voz la lee (edge-tts), cronómetro de 6 s con tics, respuesta en verde + «por qué» leído, cierre «comenta tu letra / mándaselo». 25-40 s con música propia. |
| M | `test_5` | Carrusel de 8: «¿Aprobarías hoy?» → 5 preguntas oficiales (una por slide) → soluciones → cierre. Pensado para guardar y repetir. |
| X | `reel_trampa` | Igual que `reel`, con una pregunta oficial que lleva NO/EXCEPTO/SALVO… y la palabra trampa marcada en ámbar. |
| J | `datos` | Carrusel de **datos reales** del banco (se cuentan al generar): rota entre *lo que más cae*, *un tema en cifras* (preguntas por examen + posición + 3 claves) y *lo que menos cae*. |
| V | `reel` | Pregunta oficial animada. |
| S | `repaso_tema` | Carrusel de 8: «Tema X en 6 claves», una flashcard grande por slide. |
| D | `reel` | Pregunta oficial animada. **1 de cada 5 reels** es un anuncio ya montado (`reel_anuncio`: editorial v4, tipográfico v5 y los cuatro de julio). |

**Tarde (~21:00, DÍAS ALTERNOS).** `reel_psico`: psicotécnico de texto del banco de ómnibus
(series, analogías, sinónimos, lógica…) en el mismo motor animado, con cronómetro de 12 s.
Sustituye a `motivacion` (que sigue existiendo para forzarla a mano). La cadencia la decide
`lib/candado.mjs tarde` (días absolutos pares), no el cron.

**Historias (viernes ~18:30).** `historia_examen`: el examen oficial resuelto en
blucop.es/examenes. Fuera de campaña va una por semana (lo recorta el candado).

**Captions.** Primera línea = gancho concreto y honesto (es lo único que se ve antes del
«… más»), una línea de contexto, CTA de **comentario con letra** + CTA de **envío** («mándaselo
a quien oposita contigo»: los envíos por DM son la señal que más reparte a no seguidores),
CTA app + prueba de 1 mes, y **5 hashtags** del nicho (antes 7). Banco en `copys.mjs`. Regla
intocable: nada de porcentajes ni cifras inventadas; los únicos números son los del banco.

**Reel animado: cómo se hace.** `plantillas-reel.mjs` devuelve un HTML que expone
`window.__setT(t)`; `lib/reel.mjs` captura un fotograma por instante (24 fps, Playwright) y
ffmpeg los cose con música + efectos (`marca/audio/`, pistas propias de Eleven Music y sfx)
+ voz (edge-tts `es-ES-AlvaroNeural`; sin ella el reel sale igual, más corto). Reglas de
diseño heredadas de los reels de septiembre: el texto entra una vez y se queda quieto, nada
late con la música; zona segura y=210-1580. Portada del reel en la cuadrícula: el fotograma
con la pregunta ya en pantalla (`portada_ms` → `thumb_offset`).

**Para mirar una pieza sin gastar contenido:** `IG_NO_GUARDAR_ESTADO=1 node generar.mjs
reel_trampa 2026-10-14` (no mueve el estado de Supabase). Tipos antiguos siguen disponibles
a mano: `pregunta`, `sabias`, `psico`, `esquema`, `concepto`, `tres_claves`, `motivacion`, `reto`.

### Calendario anterior (2026-08-03 → 2026-10-07), para la historia

4 reels/semana (pregunta en vídeo mudo de 10 s ⇄ anuncio 1 de 4) + 3 estáticos rotando sobre
`sabias/psico/esquema/concepto/tres_claves`, motivación (imagen 4:5 con fondos IA) en la
tarde de días alternos y, en campaña del 26-S, cuenta atrás diaria y `repaso_oficial`.

## Piezas

- `generar.mjs` — trae contenido (SQL vía Management API), renderiza slides (Playwright,
  1080x1350 JPG) o monta el reel (ffmpeg, overlays PNG 1080x1920 sobre el vídeo demo del
  Escritorio), y deja todo en `cola/YYYY-MM-DD-tipo/` (`meta.json` + `caption.txt`).
- `publicar.mjs` — sube los ficheros al bucket público `ig-posts` (Supabase Storage) y
  publica vía **Instagram Graph API** (imagen, carrusel, reel o historia). Sin token → exit 2
  (el post queda "preparado"). Token: `~/.blucop-ig-token.json` > `META_IG_TOKEN` en `~/.zshenv`.
- `refrescar-token.mjs` — renueva el token de 60 días (lo lanza la tarea semanal).
- `motor.sh` — generar + publicar, con candado anti-doble-publicación (`registro.md`).
- `historia.sh` — las historias del 26-S (sin respaldo por Zapier: el feed RSS no
  publica stories).
- `estado.json` — ids ya usados (no se repite contenido) y alternancia de reels.
- `plantillas.mjs` — todo el diseño estático (HTML → captura). Marca: navy + azul eléctrico, sans grueso.
- `plantillas-reel.mjs` + `lib/reel.mjs` — el reel animado (fotograma a fotograma) y su audio.

## Automatización (scheduled tasks de Claude)

- **blucop-ig-motor** — diario 11:50: ejecuta `motor.sh`; si no hay token, avisa con el
  post listo para subir a mano; si hay error, un reintento con tipo alternativo.
- **blucop-ig-motor-tarde** — diario 20:45: ejecuta `motor.sh tarde` (reel psicotécnico; antes motivación).
  Corre a diario pero el candado decide los días alternos: "no toca" es salida normal.
- **blucop-ig-semanal** — domingo 21:00: refresca token, métricas (Graph + seguidores),
  `metricas.md`, y ajusta ganchos flojos en `copys.mjs`.
- (Sigue existiendo **blucop-campana-diaria** — plazas fundador + buzón soporte.)

Ojo: las tareas corren cuando la app de Claude está abierta (si estaba cerrada, a la
siguiente apertura).

## Publicación: dos vías

`motor.sh` intenta primero la **API oficial** (necesita token de Meta → **GUIA-TOKEN-META.md**;
soporta carrusel, reels y métricas). Si no hay token, cae automáticamente a la **vía Zapier**
(feed RSS → Instagram; solo imagen simple, sin reels) → **ZAPIER.md**.

## Probar a mano

```bash
cd ~/Projects/blucop-growth/ig-engine && ./motor.sh            # post del día
./motor.sh tarde                                               # reel psicotécnico (si toca)
./historia.sh                                                  # historia del 26-S (si toca)
node generar.mjs test_5 2026-10-13                             # un tipo/fecha concreto
IG_NO_GUARDAR_ESTADO=1 node generar.mjs reel 2026-10-12        # mirar un reel sin gastar contenido
node publicar.mjs cola/2026-08-09-esquema                      # publicar una carpeta
```

## Dónde corre esto (2026-07-30; franja de tarde desde 2026-08-11)

Cada franja tiene dos oportunidades, con el mismo candado compartido en Supabase
(`ig_engine_kv`); el candado distingue franjas por el sufijo `-reel_psico` (antes `-motivacion`) de la carpeta:

1. **Mac · 11:50** (mediodía) y **20:45** (tarde) — tareas `blucop-ig-motor` y
   `blucop-ig-motor-tarde`. Solo si el ordenador está encendido.
2. **GitHub Actions · 12:20 y 21:15** (10:20/19:15 UTC) — repo privado
   `crusherwtf/blucop-ig-engine` (flujos `publicar.yml` y `publicar-tarde.yml`).
   Las historias van solo por aquí: `historia-semanal.yml` (fuera de campaña, solo el viernes).
   El runner instala `edge-tts` con pip para la voz de los reels (si falla, el reel sale sin voz).
   Si el Mac ya publicó, la ejecución de la nube se para sola en el candado. Si el Mac
   estaba apagado, publica ella. **Es la que garantiza que no falte ningún día.**

El token de Meta y el estado (contenido usado, registro) viven en la tabla `ig_engine_kv`
de Supabase, no en disco: por eso da igual desde qué máquina se ejecute.

Único secreto en GitHub: `SUPABASE_ACCESS_TOKEN` (de él se saca todo lo demás).

Para probar sin publicar: Actions → *Publicación diaria en Instagram* → *Run workflow*
con **ensayo = true**. Deja las imágenes como artefacto descargable.
