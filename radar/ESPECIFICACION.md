# Radar BluCop — especificación (2026-10-28)

Sistema AUTÓNOMO que cada día lee el mercado del nicho (Policía Nacional / oposiciones) en
TikTok e Instagram, mide nuestras propias piezas, extrae patrones de lo que funciona y decide
qué publica el motor al día siguiente (tipo, tema, gancho, hashtags). Nunca pide aprobación:
el motor existente (`generar.mjs` + workflows) sigue publicando solo; el radar solo cambia
QUÉ publica. Inspirado en el bucle «explorador → minero de patrones → borradores → tablero».

## Sensores
- **Mercado TikTok e Instagram: Apify** (`APIFY_TOKEN`). Ni TikTok ni Instagram dan vídeos
  ajenos sin sesión (comprobado el 28-oct: la página pública de TikTok solo trae
  `stats.followerCount`, no la lista de vídeos; Instagram devuelve la página de login). Nuestro
  token de Instagram es «Instagram Login» (graph.instagram.com) y NO permite hashtag search ni
  business discovery (eso exige Facebook Login + página de Facebook).
  - TikTok: actor `clockworks~tiktok-scraper`. Entrada: `profiles` (lista de vigilancia,
    `profileSorting: "latest"`), `searchQueries`, `hashtags`, `resultsPerPage`. Salida por vídeo:
    `id`, `text`, `createTimeISO`, `playCount`, `diggCount`, `shareCount`, `commentCount`,
    `collectCount`, `videoMeta.duration`, `webVideoUrl`, `authorMeta.{name,fans}`, `hashtags`.
  - Instagram: actor `apify~instagram-hashtag-scraper` (`hashtags`, `resultsType: "reels"`,
    `resultsLimit`). Salida: `id`, `caption`, `url`, `ownerUsername`, `timestamp`,
    `likesCount` (−1 si oculto), `commentsCount`, `videoPlayCount`, `videoDuration`, `type`.
  - Llamada: `POST https://api.apify.com/v2/acts/{actor}/run-sync-get-dataset-items?token=…`
    (timeout ≥ 5 min; si devuelve 408/timeout, lanzar run asíncrono y sondear el dataset).
  - Precio: ~2,6-3,7 $/1000 resultados en el plan Free, que regala 5 $/mes ⇒ **presupuesto por
    defecto 45 resultados/día en total** (`radar/config.json → presupuesto`), ampliable.
- **Propias Instagram: Graph API** (token que ya usa el motor, ver `lib/util.mjs` /
  `refrescar-token.mjs`): `me/media` de los últimos 14 días + `/{id}/insights`. Métricas de
  reels: `views` (antes `plays`), `reach`, `saved`, `shares`, `likes`, `comments`,
  `total_interactions`, `ig_reels_avg_watch_time`. Probar `views` y caer a `plays` si la API lo
  rechaza. Seguidores propios: `me?fields=followers_count`.
- **Propias TikTok: Apify** con `profiles: ["blucop.app"]` (cuenta en el presupuesto).

## Tabla `radar_piezas` (Supabase del proyecto BluCop, misma que `ig_engine_kv`)
Crear con la Management API (helper `sql()` como en `validar-dudas.mjs`). RLS activada sin
políticas (solo service key), como el resto de tablas del motor.

| columna | tipo | nota |
|---|---|---|
| plataforma | text | 'tiktok' / 'instagram' |
| id_externo | text | id del vídeo/post; PK = (plataforma, id_externo) |
| cuenta | text | usuario sin @ |
| propia | boolean | true si es de @blucop.app / @blucop_app |
| url, texto | text | |
| publicado_en | timestamptz | |
| duracion_s | int | |
| vistas, likes, comentarios, compartidos, guardados | int | null si la fuente no lo da |
| alcance | int | solo propias IG |
| tiempo_medio_s | numeric | solo propias IG |
| seguidores_cuenta | int | de la cuenta al capturar |
| fuente | text | 'apify_perfil' / 'apify_busqueda' / 'apify_hashtag' / 'graph_insights' / 'demo' |
| tipo_motor | text | propias: tipo de generar.mjs (cruzar con `registro` / `tiktok_registro` del kv por fecha y url/media_id) |
| primera_captura, capturado_en | timestamptz | upsert: se actualizan métricas y capturado_en |
| clasificacion | jsonb | lo rellena minar.mjs: `{tema, gancho_tipo, gancho_texto, formato, cta, con_cara}` |
| puntuacion | numeric | ver abajo |

**Puntuación de mercado** (cuánto supera una pieza a su propia base, como los umbrales 5k/10k
del post de X pero relativos): `vistas / max(seguidores_cuenta, 500)`. «Estrella» si
`vistas ≥ 50000` o `puntuacion ≥ 10`. Ganadora si `puntuacion ≥ 2` o `vistas ≥ 10000`.
**Puntuación propia** (lo que reparte Instagram, NO las vistas):
`5·compartidos + 3·guardados + 2·comentarios + max(0, alcance − seguidores_propios)/10`
(en TikTok, sin alcance: `5·compartidos + 3·guardados + 2·comentarios + vistas/50`).

## Temas (categorías cerradas) y a qué tipo del motor se traducen
| tema | tipo del motor |
|---|---|
| convocatoria (examen, plazas, nota de corte, fechas, novedades) | `reel_dato` |
| duda_legal (¿puede la policía…?, derechos, calle) | `reel_duda` (banco `dudas.json`) |
| policia_por_dentro (unidades, Ávila, vehículos, destinos, sueldo) | `reel_dentro` (banco `dentro.json`) |
| material (armas, insignias, señales, uniformes) | `reel_que_es` (banco `que-es.json`) |
| articulo (artículo/concepto literal) | `reel_concepto` (banco `conceptos.json`) |
| test (pregunta tipo examen, trampa) | `reel` / `reel_trampa` |
| psico | `reel_psico` |
| motivacion / historia_personal | `reel_numero` (no tenemos cara; es el más cercano) |
| otro | — |

Tipos de gancho (cerrados): `pregunta_directa`, `dato_cifra`, `polemica`, `error_comun`,
`lista`, `historia`, `reto`, `noticia`. Formato: `cara`, `texto_sobre_video`, `captura_pantalla`,
`animacion`, `otro`. CTA: `comentar`, `compartir`, `guardar`, `seguir`, `enlace`, `ninguna`.

## Claves del kv (`ig_engine_kv`)
- `radar_patrones`: `{fecha, ventana_dias, ganadoras:[{plataforma,id_externo,cuenta,url,vistas,puntuacion,estrella,clasificacion}], patrones:{temas:[{tema,peso,n,ejemplos:[url]}], ganchos:[{gancho_tipo,peso,ejemplos:[texto]}], formatos:[…], ctas:[…], duracion_mediana_s}, propias:{seguidores_ig, seguidores_tt, por_tipo:{tipo:{n, puntos_media, alcance_mediana, vistas_mediana}}, mejor:[…], peor:[…]}, resumen_md}`
- `radar_decision`: `{fecha (el día PARA el que vale), generado_en, franjas:{manana_tiktok:{tipo, ids:{IG_DUDA_ID?,IG_DENTRO_ID?,IG_QUE_ES_ID?,IG_CONCEPTO_ID?}, gancho, hashtags:[…], motivo}, mediodia:{…}, concepto:{…}, tarde:{…}}, borradores_nuevos:[{banco:'dudas', id}]}`
- `radar_historial`: lista (máx. 60) de `{fecha, franja, tipo_decidido, tipo_publicado|null, hecho:boolean}`.
- Configuración NO va en el kv: va en `radar/config.json` (editable en el repo).

## `radar/config.json` (valores iniciales)
```json
{
  "presupuesto": { "resultados_dia": 45, "domingo_multiplicador": 3 },
  "tiktok": { "cuentas": ["comunidadopn", "policia_prime", "aspiranteapolicia", "mdamiancab", "policia"],
              "busquedas": ["oposiciones policía nacional", "opositor policía nacional", "escala básica policía"],
              "hashtags": ["policianacional", "oposicionespolicianacional", "opositorpolicia"] },
  "instagram": { "hashtags": ["policianacional", "oposicionespolicianacional", "opositores"] },
  "propias": { "tiktok": "blucop.app", "instagram": "blucop_app" },
  "franjas_permitidas": {
    "manana_tiktok": ["reel_psico", "reel_trampa", "reel_duda", "reel_dato", "reel_que_es", "reel_dentro"],
    "mediodia": ["reel", "reel_trampa", "reel_duda", "reel_que_es", "reel_psico", "reel_dentro", "reel_dato"],
    "concepto": ["reel_concepto"],
    "tarde": ["reel_duelo", "reel_numero", "reel_dato", "reel_duda"]
  },
  "objetivo_diario_puntos": 20
}
```
El reparto diario del presupuesto: ~50 % perfiles TikTok (latest, 2-3 por cuenta), ~25 %
búsquedas TikTok, ~25 % hashtags Instagram; el domingo ×3 (barrido profundo). Las propias
de TikTok (1 perfil, 10 resultados) van aparte y se descuentan del presupuesto.

## Flujo diario (`.github/workflows/radar.yml`, 05:30 UTC, antes del reel de TikTok de las 07:00)
1. `node radar/explorar.mjs` — mercado + propias → upsert en `radar_piezas`.
2. `node radar/minar.mjs` — puntúa, elige ganadoras (14 días), clasifica (IA; sin
   `ANTHROPIC_API_KEY`, clasificación por palabras clave), agrega patrones y estadística propia
   por tipo → kv `radar_patrones`.
3. `node radar/decidir.mjs` — decisión para MAÑANA (hoy si se fuerza `--hoy`) por franja,
   ponderando (a) rendimiento propio por tipo (dobla lo que destaca, ver
   «Distribution 101»), (b) temas calientes del mercado traducidos a tipos, (c) no repetir el
   mismo tipo dos días seguidos en la misma franja salvo `reel_concepto`. Elige el id concreto
   del banco más afín al tema caliente (texto similar; usar IA si hay clave) y que NO esté en
   `usadas_*` del `estado`. Gancho: una primera línea de caption nueva con el gancho_tipo que
   gana (IA; fallback: `copys.mjs`), SIN cifras inventadas (regla intocable del motor: los
   únicos números son los del banco). Hashtags: los 5 más presentes en las ganadoras que estén
   en `HASHTAGS` de copys.mjs o en las ganadoras del nicho. Borrador nuevo (máx. 1/día, solo
   con IA): si un tema `duda_legal` caliente no está cubierto en `dudas.json`, la IA propone
   `{pregunta, ley_id, articulo_num}`, el script saca `contenido` literal de `ley_articulos`,
   la IA redacta `explicacion/cita/subrayado` SOLO a partir de ese literal, pasa
   `node validar-dudas.mjs`; si pasa, se añade a `dudas.json` y se usa como `IG_DUDA_ID`.
   → kv `radar_decision` + `radar_historial`.
4. `node radar/informe.mjs` — escribe `radar/INFORME.md` (tablero: puntos propios de ayer vs
   objetivo, chip HECHO/NO HECHO por franja de ayer cruzando `registro`/`tiktok_registro`, top
   del mercado de 7 días con ⭐, patrones, decisión de mañana con motivo, presupuesto gastado) y
   el workflow commitea `radar/INFORME.md` + bancos tocados con mensaje `radar: <fecha> [skip ci]`.

Secretos: `APIFY_TOKEN`, `ANTHROPIC_API_KEY` (nuevos), `SUPABASE_SERVICE_KEY`,
`SUPABASE_ACCESS_TOKEN` (existentes). Sin `APIFY_TOKEN`: explorar solo mide propias IG y avisa.
Sin `ANTHROPIC_API_KEY`: todo sigue con fallbacks deterministas.

## Integración en el motor
- `motor.sh` exporta `RADAR_FRANJA` (`manana` → `manana_tiktok`, mediodía → `mediodia`,
  `tarde` → `tarde`); `serie-concepto.mjs` usa `concepto`.
- `generar.mjs`: SOLO cuando el tipo viene de calendario (`auto`/`tarde`, no forzado a mano) y
  no hay `IG_SIN_RADAR=1`: lee `radar_decision`; si `fecha === hoy` y la franja tiene decisión
  con `tipo` dentro de `franjas_permitidas`, sustituye el tipo, pone los `ids` en `process.env`
  (si no están ya puestos y el id no está en `usadas_*`), y deja `gancho`/`hashtags` en
  `process.env.IG_GANCHO_RADAR` / `IG_HASHTAGS_RADAR` para que la construcción del caption los
  use (primera línea y hashtags). Imprime una línea «radar: …» en el log. Si algo falla, sigue
  con el calendario de siempre (el radar nunca rompe la publicación).
- En campaña (`enCampania`) el radar NO manda (la campaña tiene su propio calendario).

## Modo demo (sin claves)
`--demo` en explorar/minar/decidir/informe: explorar carga `radar/demo/piezas.json` (lista de
filas con la forma de `radar_piezas`, ≥ 40 piezas realistas del nicho con las cifras conocidas:
OPN 14K seguidores con vídeos de 821K/760K/600K/424K/420K, policia_prime 14,6K con 609K/360K/
237K/203K, aspiranteapolicia 30K con 160K, más ~25 piezas normales de 2-30K y 8 propias de
50-480 de alcance con 0-2 guardados) y las escribe en la tabla con `fuente:'demo'`; minar y
decidir funcionan igual; informe escribe `radar/INFORME.md`. `--demo` nunca llama a Apify ni a
la IA, y no commitea.
