# Métricas semanales de @blucop_app

Una línea por revisión semanal (tarea `blucop-ig-semanal`). Los seguidores salen del perfil
público; los likes/comentarios, de `me/media` de la Graph API.

Formato: `- FECHA · seguidores N (delta) · X posts · Y likes · Z comentarios · notas`

- 2026-08-03 · seguidores 15 (—, primera medición) · 11 posts en 7 días · 3 likes · 0 comentarios · Base de referencia. Los 6 posts del motor (psico, pregunta_dificil, esquema, reto, pregunta, reel) se quedaron en 0 likes; los 3 likes vienen de las imágenes simples "artículo de la CE/CP" de las 21:02. Sin ajuste de ganchos: hace falta una segunda semana para comparar. Incidencias: la ejecución programada del 3-ago falló (`api-keys 401`, PAT de Supabase caducado) pero el post se recuperó el mismo día tras el commit 308b5d9, que hace que el motor use `SUPABASE_SERVICE_KEY` y deje de depender del PAT. El flujo diario de las 21:02 sigue apagado desde el 31-jul.

- 2026-08-09 · seguidores 18 (+3) · 8 posts en 7 días · 8 likes · 0 comentarios · 2 guardados · **El reel funciona.** Alcance medio 20/publicación, por primera vez por encima del número de seguidores, y todo el mérito es de los reels: 45 de media (73/28/34) frente a 5 de los carruseles (4-8). La apuesta del 3-ago por 4 reels/semana queda CONFIRMADA y el primer dato del 29-jul (alcance 7) era ruido de publicación nocturna. Ganchos sin tocar (congelado vigente por seguidores <300). Sin incidencias: 7 ejecuciones programadas seguidas en verde y token renovado.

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
