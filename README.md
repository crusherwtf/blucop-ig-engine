# BluCop IG Engine — publicaciones de Instagram automáticas

Sistema que genera y publica publicaciones en @blucop_app usando el contenido REAL de
BluCop (60.070 preguntas, conceptos clave, esquemas) con la marca de la app.
Montado el 2026-07-28 en sustitución del "sistema" anterior (publicación manual esporádica).

## Calendario

**Mediodía (~12:00, todos los días).** Desde el 2026-08-03: 4 reels por semana (lunes,
miércoles, viernes y domingo; 1 de cada 4 es un anuncio ya montado, el resto pregunta real
en vídeo) y 3 días de estáticos que rotan sobre el pozo `POOL_ESTATICO` de `generar.mjs`
(`sabias`, `psico`, `esquema`, `concepto`, `tres_claves`). Motivo del cambio: las métricas
del 9-ago (un reel alcanza ~9× más que un carrusel en esta cuenta).

**Tarde (~21:00, DÍAS ALTERNOS, desde el 2026-08-11).** Tipo `motivacion`: IMAGEN 4:5
(1080x1350) con una frase de mentalidad de opositor (banco `FRASES_MOTIVACION` en
`copys.mjs`, frases propias, sin citas ajenas ni datos inventados) en grande sobre un
fondo del pozo `marca/fondos-ia/` — 12 escenas generadas con ChatGPT (cuenta del usuario,
vía navegador; sesión del 11-ago) en azul marino + azul eléctrico: cintas de cristal,
flexo de estudio, corredor, rayos entre nubes, cumbre, mar con luna, lluvia con bokeh,
escalinata, faro, carretera al amanecer, partículas y pista de atletismo. La TIPOGRAFÍA
siempre la pone el motor (`slideMotivacion` en plantillas.mjs), nunca la IA: cero riesgo
de erratas. Si el pozo faltara, cae a 6 diseños CSS de marca y el post sale igual. Es la
pata emocional del calendario (todo lo demás es técnico). La cadencia "un día sí, un día
no" la decide `lib/candado.mjs tarde` (días absolutos pares), no el cron: así Mac y nube
nunca discrepan sobre si hoy toca. Al ser imagen, la red de seguridad del feed (Zapier)
también la cubre (con los reels no podía).

**Historias (lunes, miércoles y viernes ~18:30, desde el 2026-09-11).** Tipo
`historia_examen`: una STORY 1080x1920 recordando que el día del examen publicamos el examen
oficial RESUELTO en blucop.es/examenes. Va en su propia pista (ni ocupa el post de mediodía
ni el de la tarde) y dura 24 h, así que tres a la semana no saturan el feed: cada una vive su
tarde y desaparece. Es lo único que publica stories: la API NO admite caption, enlaces ni
encuestas en stories, así que el mensaje y la URL van escritos dentro de la imagen.
**Pasado el 26-S vuelve sola a una por semana** (viernes; el recorte lo hace
`lib/candado.mjs historia`, no el cron) y la plantilla cambia sola de cuenta atrás a
"ya publicado": no hay nada que desactivar.

Todos los captions: gancho (rotativo con semilla diaria) + CTA de comentario + CTA
app/fundadores + ~7 hashtags del nicho. Banco en `copys.mjs`.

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
- `plantillas.mjs` — todo el diseño (HTML → captura). Marca: navy + azul eléctrico, sans grueso.

## Automatización (scheduled tasks de Claude)

- **blucop-ig-motor** — diario 11:50: ejecuta `motor.sh`; si no hay token, avisa con el
  post listo para subir a mano; si hay error, un reintento con tipo alternativo.
- **blucop-ig-motor-tarde** — diario 20:45: ejecuta `motor.sh tarde` (reel de motivación).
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
./motor.sh tarde                                               # reel de motivación (si toca)
./historia.sh                                                  # historia del 26-S (si toca)
node generar.mjs esquema 2026-08-09                            # un tipo/fecha concreto
node generar.mjs motivacion 2026-08-11                         # motivación forzada (siempre genera)
node publicar.mjs cola/2026-08-09-esquema                      # publicar una carpeta
```

## Dónde corre esto (2026-07-30; franja de tarde desde 2026-08-11)

Cada franja tiene dos oportunidades, con el mismo candado compartido en Supabase
(`ig_engine_kv`); el candado distingue franjas por el sufijo `-motivacion` de la carpeta:

1. **Mac · 11:50** (mediodía) y **20:45** (tarde) — tareas `blucop-ig-motor` y
   `blucop-ig-motor-tarde`. Solo si el ordenador está encendido.
2. **GitHub Actions · 12:20 y 21:15** (10:20/19:15 UTC) — repo privado
   `crusherwtf/blucop-ig-engine` (flujos `publicar.yml` y `publicar-tarde.yml`).
   Las historias van solo por aquí: `historia-semanal.yml`, lun/mié/vie 16:30 UTC.
   Si el Mac ya publicó, la ejecución de la nube se para sola en el candado. Si el Mac
   estaba apagado, publica ella. **Es la que garantiza que no falte ningún día.**

El token de Meta y el estado (contenido usado, registro) viven en la tabla `ig_engine_kv`
de Supabase, no en disco: por eso da igual desde qué máquina se ejecute.

Único secreto en GitHub: `SUPABASE_ACCESS_TOKEN` (de él se saca todo lo demás).

Para probar sin publicar: Actions → *Publicación diaria en Instagram* → *Run workflow*
con **ensayo = true**. Deja las imágenes como artefacto descargable.
