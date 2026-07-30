# BluCop IG Engine — publicaciones de Instagram automáticas

Sistema que genera y publica cada día una publicación distinta en @blucop_app usando el
contenido REAL de BluCop (60.070 preguntas, conceptos clave, esquemas) con la marca de la app.
Montado el 2026-07-28 en sustitución del "sistema" anterior (publicación manual esporádica).

## Calendario semanal (1 post/día, ~12:00)

| Día | Tipo | Formato |
|-----|------|---------|
| Lunes | `pregunta` — pregunta REAL de examen oficial (con año) | Carrusel 2 slides (pregunta → respuesta + porqué) |
| Martes | `sabias` — dato de conceptos clave del temario | Imagen |
| Miércoles | `reel` ⇄ `reel_anuncio` (alterna) | Reel 9:16 (pregunta sobre vídeo de la app / anuncios montados) |
| Jueves | `psico` — serie numérica generada | Carrusel 2 (reto → solución con regla) |
| Viernes | `pregunta_dificil` — pregunta trampa (dificultad `dificil`) | Carrusel 2 |
| Sábado | `esquema` — esencial de un tema (tabla `esquemas`) | Imagen |
| Domingo | `reto` — simulacro + contador real de plazas Fundador | Imagen |

Todos los captions: gancho (rotativo con semilla diaria) + CTA de comentario + CTA
app/fundadores + ~7 hashtags del nicho. Banco en `copys.mjs`.

## Piezas

- `generar.mjs` — trae contenido (SQL vía Management API), renderiza slides (Playwright,
  1080x1350 JPG) o monta el reel (ffmpeg, overlays PNG 1080x1920 sobre el vídeo demo del
  Escritorio), y deja todo en `cola/YYYY-MM-DD-tipo/` (`meta.json` + `caption.txt`).
- `publicar.mjs` — sube los ficheros al bucket público `ig-posts` (Supabase Storage) y
  publica vía **Instagram Graph API** (imagen, carrusel o reel). Sin token → exit 2
  (el post queda "preparado"). Token: `~/.blucop-ig-token.json` > `META_IG_TOKEN` en `~/.zshenv`.
- `refrescar-token.mjs` — renueva el token de 60 días (lo lanza la tarea semanal).
- `motor.sh` — generar + publicar, con candado anti-doble-publicación (`registro.md`).
- `estado.json` — ids ya usados (no se repite contenido) y alternancia de reels.
- `plantillas.mjs` — todo el diseño (HTML → captura). Marca: navy + azul eléctrico, sans grueso.

## Automatización (scheduled tasks de Claude)

- **blucop-ig-motor** — diario 11:50: ejecuta `motor.sh`; si no hay token, avisa con el
  post listo para subir a mano; si hay error, un reintento con tipo alternativo.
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
node generar.mjs esquema 2026-08-09                            # un tipo/fecha concreto
node publicar.mjs cola/2026-08-09-esquema                      # publicar una carpeta
```

## Dónde corre esto (2026-07-30)

Dos ejecuciones al día, con el mismo candado compartido en Supabase (`ig_engine_kv`):

1. **Mac · 11:50** — tarea programada `blucop-ig-motor`. Solo si el ordenador está encendido.
2. **GitHub Actions · 12:20** (10:20 UTC) — repo privado `crusherwtf/blucop-ig-engine`.
   Si el Mac ya publicó, esta ejecución se para sola en el candado. Si el Mac estaba
   apagado, publica ella. **Es la que garantiza que no falte ningún día.**

El token de Meta y el estado (contenido usado, registro) viven en la tabla `ig_engine_kv`
de Supabase, no en disco: por eso da igual desde qué máquina se ejecute.

Único secreto en GitHub: `SUPABASE_ACCESS_TOKEN` (de él se saca todo lo demás).

Para probar sin publicar: Actions → *Publicación diaria en Instagram* → *Run workflow*
con **ensayo = true**. Deja las imágenes como artefacto descargable.
