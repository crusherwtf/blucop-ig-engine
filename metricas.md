# Métricas semanales de @blucop_app

Una línea por revisión semanal (tarea `blucop-ig-semanal`). Los seguidores salen del perfil
público; los likes/comentarios, de `me/media` de la Graph API.

Formato: `- FECHA · seguidores N (delta) · X posts · Y likes · Z comentarios · notas`

- 2026-08-03 · seguidores 15 (—, primera medición) · 11 posts en 7 días · 3 likes · 0 comentarios · Base de referencia. Los 6 posts del motor (psico, pregunta_dificil, esquema, reto, pregunta, reel) se quedaron en 0 likes; los 3 likes vienen de las imágenes simples "artículo de la CE/CP" de las 21:02. Sin ajuste de ganchos: hace falta una segunda semana para comparar. Incidencias: la ejecución programada del 3-ago falló (`api-keys 401`, PAT de Supabase caducado) pero el post se recuperó el mismo día tras el commit 308b5d9, que hace que el motor use `SUPABASE_SERVICE_KEY` y deje de depender del PAT. El flujo diario de las 21:02 sigue apagado desde el 31-jul.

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
