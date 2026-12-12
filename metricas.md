# Métricas semanales de @blucop_app

Una línea por revisión semanal (tarea `blucop-ig-semanal`). Los seguidores salen del perfil
público; los likes/comentarios, de `me/media` de la Graph API.

Formato: `- FECHA · seguidores N (delta) · X posts · Y likes · Z comentarios · notas`

- 2026-08-03 · seguidores 15 (—, primera medición) · 11 posts en 7 días · 3 likes · 0 comentarios · Base de referencia. Los 6 posts del motor (psico, pregunta_dificil, esquema, reto, pregunta, reel) se quedaron en 0 likes; los 3 likes vienen de las imágenes simples "artículo de la CE/CP" de las 21:02. Sin ajuste de ganchos: hace falta una segunda semana para comparar. Incidencias: la ejecución programada del 3-ago falló (`api-keys 401`, PAT de Supabase caducado) pero el post se recuperó el mismo día tras el commit 308b5d9, que hace que el motor use `SUPABASE_SERVICE_KEY` y deje de depender del PAT. El flujo diario de las 21:02 sigue apagado desde el 31-jul.

- 2026-08-09 · seguidores 18 (+3) · 8 posts en 7 días · 8 likes · 0 comentarios · 2 guardados · **El reel funciona.** Alcance medio 20/publicación, por primera vez por encima del número de seguidores, y todo el mérito es de los reels: 45 de media (73/28/34) frente a 5 de los carruseles (4-8). La apuesta del 3-ago por 4 reels/semana queda CONFIRMADA y el primer dato del 29-jul (alcance 7) era ruido de publicación nocturna. Ganchos sin tocar (congelado vigente por seguidores <300). Sin incidencias: 7 ejecuciones programadas seguidas en verde y token renovado.

- 2026-08-24 · seguidores 19 (+1 desde el 9-ago; sin medición el 16-ago, la revisión de esa semana no llegó a correr) · 9 posts en 7 días (18-24 ago) · 5 likes · 0 comentarios · 0 guardados · **El alcance sigue siendo el cuello de botella, y un reel tapa la media.** Alcance medio 19 por publicación (excluido el reel del 24-ago, de 2 h de vida), justo al nivel de los seguidores; pero la MEDIANA es 5,5: los 152 de alcance de la semana salen casi enteros de un solo reel, el del 23-ago (alcance 110, 123 views), y sin él la media cae a 6. O sea, la distribución a no-seguidores no es un canal estable todavía: es un reel que engancha de vez en cuando. Por tipo: reels 43 de media (7 / 11 / 110), carruseles 5,3 (6 / 5 / 5), y la pata nueva de `motivacion` 4 (5 / 3) — la peor de las tres, y con 0 guardados, que era justo la métrica con la que se iba a justificar. Sigue sin haber ni un guardado en toda la semana. Ganchos sin tocar (congelado vigente: 19 seguidores, muy por debajo de ~300). Incidencia: el post de tarde del 19-ago NO salió — tocaba (día par) pero el runner de GitHub se colgó 20 min en el `apt-get install ffmpeg` del setup y se canceló por timeout; infraestructura, no código, y las otras 10 ejecuciones de la semana fueron en verde. Token renovado (caduca en 59 días).

- 2026-08-31 · seguidores 20 (+1 desde el 24-ago) · 10 posts en 7 días (25-31 ago) · 3 likes · 0 comentarios · 0 guardados · **Tercera semana seguida sin un solo guardado, y el alcance sigue decidiéndolo un reel suelto.** Alcance medio 12,4 por publicación y MEDIANA 4: de los 124 de alcance de la semana, 75 salen del reel del 29-ago y 21 del 28-ago; el resto de la cuenta vive entre 2 y 6. Por tipo: reels 34 de media (6 / 21 / 75), carruseles 3,3 (4 / 4 / 2) y la pata de tarde `motivacion`+`cuenta_atras` 3,7 (5 / 3 / 3) — otra vez la peor y otra vez con 0 guardados, que era la métrica que iba a justificarla. El reel del 31-ago (alcance 1) no cuenta: tenía 1 h de vida al medir. El cuello de botella NO ha cambiado desde el 3-ago: es el alcance, no el gancho. Ganchos sin tocar (congelado doblemente vigente: 20 seguidores frente a ~300, y alcance medio 12,4 por debajo de los seguidores). Token renovado (caduca en 59 días). **Incidencias, todas de infraestructura y todas en la franja de tarde:** los runners programados de GitHub llegaron con retrasos de hasta +10h51m esta semana (el cron de mediodía son las 12:20 Madrid y el 28-ago no arrancó hasta las 23:11). (1) El post de tarde del 27-ago se PERDIÓ: su runner salió con +8h18m, cruzó medianoche y el candado lo evaluó ya como día 28, que no tocaba. (2) La cuenta atrás del 29-ago se publicó a las 04:09 de Madrid por el mismo motivo (runner de la tarde del 28 con +6h53m). (3) La franja de mediodía no perdió ni un día solo porque las tareas locales del Mac (`blucop-ig-motor`) publicaron antes que la nube el 27-ago (08:12) y el 28-ago (12:04), y el candado de Supabase evitó el duplicado: la redundancia Mac+nube funcionó exactamente para lo que se diseñó. (4) El carrusel `sabias` del 25-ago consta publicado en el registro (media_id 17906102694541530) pero NO está en la cuenta ni responde a la API: o se borró a mano o Instagram lo retiró. Sin él, la semana son 10 posts en la cuenta, no 11.

- 2026-10-05 · seguidores 37 por la API (+17 desde el 31-ago; el perfil público muestra 32, cacheado; sin medición el 7, 14, 21 y 28-sep porque la revisión no corrió) · 12 posts en 7 días (28-sep → 4-oct) + 1 historia · 11 likes · 0 comentarios · 0 guardados · **Semana limpia: ni un fallo, y la base de alcance por fin se mueve.** Alcance medio 31 por publicación, MEDIANA 21 — todavía por debajo de los 37 seguidores. Por tipo: reels 48 de media (120 / 37 / 27 / 22 / 42 / 38), carruseles 14,5 (14 / 15) y `motivacion` 14,8 (20 / 14 / 10 / 15). Lo nuevo: carruseles y motivación han pasado de 3-5 a 10-20 de alcance, o sea que crece la llegada a seguidores, y la de tarde ya empata con los carruseles. Mejor post: el reel de pregunta del 28-sep (alcance 120, 144 views); peor: la motivación del 2-oct (10). Sigue sin un solo guardado ni compartido en toda la semana (el problema de conversión no ha cambiado desde agosto). Ganchos sin tocar (congelado vigente: 37 seguidores frente a ~300 y alcance medio por debajo de los seguidores). Token renovado (caduca en 59 días). Notas: (1) el 5-oct hay 3 reels en la cuenta y solo 1 es del motor; los dos «🧩/🧠 Reto Blu» de las 14:31 y 15:03 no constan en el registro ni en ninguna tarea programada → origen por confirmar. (2) El workflow «Historias del 26-S» siguió publicando después del examen (historia del 2-oct): conviene apagarlo. (3) Los runners de mediodía de GitHub siguen llegando con +3 a +6 h de retraso; los días que el post salió a su hora fue gracias al Mac.

## Veredicto del reel (2026-08-09) — se confirma la hipótesis

El 3-ago se dejó escrito: "revisar el 10-ago con 4 reels ya publicados; si siguen en la franja de
5-10, la hipótesis del reel queda descartada". Con 3 reels publicados, el resultado no es ambiguo.

| Fecha | Tipo | Alcance | Interac. | Guard. | Views |
|---|---|---|---|---|---|
| 9-ago | **reel** | **34** | 1 | 0 | 38 |
| 8-ago | concepto (carrusel) | 5 | 1 | 0 | 22 |
| 7-ago | **reel** | **28** | 1 | 0 | 32 |
| 6-ago | psico (carrusel) | 4 | 0 | 0 | 17 |
| 5-ago | **reel** anuncio | **73** | 0 | 0 | 79 |
| 4-ago | instrucción (carrusel) | 8 | 3 | 1 | 23 |
| 4-ago | tres_claves (carrusel) | 4 | 2 | 1 | 16 |
| 3-ago | pregunta (carrusel) | 4 | 2 | 0 | 11 |

**Reels: 45 de alcance medio. Carruseles: 5.** Un reel llega a 9 veces más cuentas que un carrusel
en la misma cuenta, la misma semana y con el mismo contenido de fondo. Con 18 seguidores, un
alcance de 73 solo puede venir de fuera: la distribución a no-seguidores, que el 3-ago era CERO,
existe y es exclusivamente del reel. Los seguidores se movieron por primera vez sin outreach
(15 → 18) en la misma semana.

El matiz honesto: los reels apenas convierten en interacción (0-1 por reel, ni un guardado), y los
carruseles interactúan mejor por cuenta alcanzada (3 interacciones sobre 8 de alcance en la
instrucción). Es decir, el reel reparte y el carrusel convierte a quien ya está. El alcance del
9-ago aún estaba subiendo al medirlo (publicado 2 h antes).

Sin cambios en el calendario en esta revisión (la tarea no lo contempla), pero el dato apunta a
subir de 4 reels/semana si se quiere mover el techo. Decisión del usuario.

## ALCANCE (desbloqueado el 2026-08-03)

Con el permiso `instagram_business_manage_insights` puesto y el token regenerado, ya se puede
medir lo que importa. Primera lectura, y es contundente:

| Fecha | Tipo | Alcance | Interac. | Guard. | Visitas perfil | Follows |
|---|---|---|---|---|---|---|
| 3-ago | reto (carrusel) | 0 | 0 | 0 | 0 | 0 |
| 2-ago | reto (carrusel) | 6 | 0 | 0 | 0 | 0 |
| 1-ago | esquema | 6 | 0 | 0 | 0 | 0 |
| 31-jul | artículo CE 81 | 6 | 1 | 0 | 0 | 0 |
| 31-jul | pregunta_dificil | 4 | 0 | 0 | 0 | 0 |
| 30-jul | artículo CP 5 | 6 | 1 | 0 | 0 | 0 |
| 30-jul | psico | 5 | 0 | 0 | 0 | 0 |
| 29-jul | **reel** anuncio | **7** | 0 | 0 | — | — |
| 29-jul | artículo CE 159 | 4 | 0 | 0 | 0 | 0 |
| 28-jul | artículo CE 86 | 5 | 1 | 0 | 0 | 0 |
| 27-jul | artículo CE 87.3 | 9 | 0 | 0 | 0 | 0 |
| 26-jul | artículo CE 116.4 | 11 | 1 | 0 | 1 | 0 |

**Conclusión: alcance 0-11 con 15 seguidores. Distribución fuera de seguidores = CERO.**
No es un problema de contenido: es que no lo ve nadie. Ni un guardado, ni un seguidor ganado
desde una publicación en toda la ventana. Cambiar ganchos o plantillas no puede mover esto.

**El reel no despegó**: 7 de alcance frente a 4-11 de los estáticos. Un solo dato y publicado a
las 22:23, así que no cierra la cuestión, pero de momento NO respalda la apuesta de 4 reels por
semana que se hizo este mismo día. Revisar el 10-ago con 4 reels ya publicados: si siguen en la
franja de 5-10, la hipótesis del reel como superficie de descubrimiento queda descartada para
esta cuenta y el problema es puramente de arranque (cuenta sin señal, sin historial de
interacción). Lo que movió los 15 seguidores fueron los DMs y las academias, no el feed.

## Cambios del 2026-08-03

- **Calendario: de 1 reel/semana a 4** (`TIPO_POR_DIA` en `generar.mjs`). Motivo: 129 publicaciones
  acumuladas y 15 seguidores. El contenido ya se ha variado mucho; lo que no se ha movido es el
  alcance. Los reels son la única superficie de descubrimiento que reparte a no-seguidores.
  No se pierde contenido: el reel es una pregunta real, la misma que salía en `pregunta`.
- **Proporción de anuncios: de 1 de cada 2 reels a 1 de cada 4.** Solo hay 4 anuncios montados;
  al 50% y con 4 reels/semana se repetirían cada dos semanas.
- **Ajuste automático de ganchos: congelado** en la tarea `blucop-ig-semanal` hasta que haya
  alcance medible y ~300 seguidores. Con la muestra actual solo optimizaría ruido.

## Detalle 2026-08-03 (ventana 28-jul → 3-ago)

| Fecha | Tipo | Vía | Likes | Com. |
|---|---|---|---|---|
| 28-jul 21:02 | artículo CE 86 (decreto-ley) | ? | 1 | 0 |
| 29-jul 21:02 | artículo CE 159 (TC) | ? | 0 | 0 |
| 29-jul 22:23 | reel anuncio | manual | 0 | 0 |
| 30-jul 14:35 | psico (carrusel) | Zapier | 0 | 0 |
| 30-jul 21:02 | artículo CP 5 | ? | 1 | 0 |
| 31-jul 14:21 | pregunta_dificil (carrusel) | Zapier | 0 | 0 |
| 31-jul 21:02 | artículo CE 81 (ley orgánica) | ? | 1 | 0 |
| 1-ago 10:22 | esquema (carrusel) | Zapier | 0 | 0 |
| 2-ago 13:36 | reto (carrusel) | **API oficial** ✓ | 0 | 0 |
| 3-ago 17:55 | pregunta (carrusel) | **API oficial** ✓ | 0 | 0 |

Horas en Madrid. Con 15 seguidores, 0-2 likes está dentro del ruido: no da para decidir nada
todavía, solo para dejar la línea base.

## Serie concepto · variantes (24-oct)

*(Medición real: 25-oct ~08:45 Madrid, Graph API de Instagram + perfil público de TikTok.)*

Las 5 variantes de «El concepto del día» sobre el mismo tema (LO 2/1986 / CE 104) se publicaron
una al día del 18 al 22-oct (confirmado en `ig_engine_kv` clave `serie_concepto`; en la práctica
salieron entre las 14:26 y las 17:16 Madrid, no a las 10:00).

### Instagram

| Variante | Publicada | Alcance | Views | Guard. | Comp. | Interac. | Visionado medio | Días de vida |
|---|---|---|---|---|---|---|---|---|
| v1 Guardia Civil, instituto armado militar (art. 9 b) | 18-oct | **483** | 596 | 0 | 0 | 2 | 4,8 s | 6,8 |
| v2 quién patrulla dónde (art. 11.2) | 19-oct | **485** | 647 | 1 | 0 | 4 | 6,0 s | 5,6 |
| v3 policía las 24 horas (art. 5.4) | 20-oct | **418** | 536 | 0 | 0 | 3 | 4,7 s | 4,7 |
| v4 quiénes son FCS (art. 2) | 21-oct | 135 | 172 | 0 | 0 | 0 | 4,1 s | 3,7 |
| v5 misión de la Policía (art. 104.1 CE) | 22-oct | **238** | 287 | 0 | 0 | 1 | 4,0 s | 2,7 |

Referencias (recalculadas hoy, sin las variantes):
- **Mediana de la serie original: 124 de alcance** (15 piezas con >1 día de vida; con views mediana 147, visionado medio 3,3 s). La de hoy (25-oct, 2 h de vida, alcance 0) queda fuera.
- **Mediana del resto de reels desde el 1-oct: 41,5** (58 piezas).
- Edad: v5 lleva ~2,7 días y v1 ~6,8, así que v4/v5 aún pueden subir algo. Contra piezas originales de edad parecida o menor: «agentes de la autoridad» (23-oct, 1,5 días) ya está en **407** y «detención» (24-oct, 0,6 días) en 207 — es decir, v4 (135) está por debajo incluso de originales más jóvenes; v5 (238) está entre ambas.

### TikTok (views públicas en @blucop.app)

v1: 4 · v2: **2.250** · v3: 24 · v4: 354 · v5: 423. Dispersión brutal típica de TikTok: v2
(«quién patrulla dónde») es el mejor vídeo visible del perfil con diferencia; v1 y v3 no
despegaron del todo (4 y 24).

### Veredicto

Las 5 variantes superaron la mediana de la serie (124), aunque v4 (quiénes son FCS, 135) solo por poco y por debajo de originales más jóvenes que ella.
**v1, v2 y v3 repitieron el outlier** (418–485 ≥ ~2× mediana), superando incluso a la mejor pieza original hasta entonces (232). El patrón ganador no es «más de lo mismo»: son los conceptos
con **contraste binario concreto** (civil vs militar, PN vs GC, de servicio vs no) — v2 además reventó en TikTok (2.250). Las definiciones genéricas (v4 «quiénes son», v5 «misión») rinden
normal. Conviene repetir: pares que se confunden, un artículo, una frase subrayada.
