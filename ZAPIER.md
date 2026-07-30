# Vía Zapier — publicación automática sin token de Meta

Estado a 2026-07-30 · Zap **#374345087** ("BluCop IG diario (feed - Instagram)"), **ACTIVO**.
Es la vía en uso: no hay token de Meta (la cuenta de desarrollador se atasca en la
verificación por SMS, que nunca llega). `motor.sh` cae aquí solo cuando `publicar.mjs`
sale con código 2, y deja la línea en `registro.md`.

## Cómo funciona

```
motor.sh (11:50)  →  generar.mjs  →  publicar.mjs (sin token: exit 2)
                                  ↘  feed.mjs
                                       ├─ sube la imagen del día a  .../ig-posts/hoy.jpg   (URL FIJA, sin caché)
                                       └─ añade un <item> al feed   .../ig-posts/feed.xml
                                                                       ↓ (Zapier revisa cada 15 min)
                                                          Zap: RSS → Instagram Publish Photo
                                                                       ↓
                                                              publica en @blucop_app
```

- **Feed:** https://dtmuscsxwtexybqkoxhd.supabase.co/storage/v1/object/public/ig-posts/feed.xml
- **Imagen del día (URL fija):** https://dtmuscsxwtexybqkoxhd.supabase.co/storage/v1/object/public/ig-posts/hoy.jpg

## Lo que YA está hecho

- Conexión **Instagram for Business** creada en Zapier (cuenta "BluCop · Oposición Policía Nacional").
- Zap con **paso 1** = RSS by Zapier · *New Item in Feed* apuntando al feed de arriba.
- **Paso 2** = Instagram for Business · *Publish Photo(s)*, con la cuenta correcta elegida y el
  **Caption** mapeado al campo *Description* del feed.
- Feed y `hoy.jpg` verificados sirviéndose públicamente.

## Hecho el 2026-07-30 (ya no falta nada)

1. Campo **Media** del paso 2 = URL fija en texto plano a `hoy.jpg` (el token `Link` del feed
   daba "Enter a valid value" por la muestra vieja; se borró).
2. Muestra del paso 1 refrescada con *Find new records* → se eligió el item del día
   (si no, el caption sale cruzado con un post antiguo).
3. **Test step** → publicó el carrusel psicotécnico del 30-07 (media 17984047010865286).
4. **Publish** → Zap activo.

## Límites conocidos de esta vía

- **Solo imagen simple.** Los carruseles se publican con la slide 1 y la respuesta va al final
  del caption con aviso de spoiler (lo hace `feed.mjs` automáticamente).
- **Reels no.** `feed.mjs` sale con código 3 y avisa: hay que subirlos a mano, o poner el token de Meta.
- **Retardo de hasta 15 min** entre que el motor genera y Zapier publica (plan gratuito).
- Plan gratuito: 100 tareas/mes. Un post diario ≈ 30 tareas → sobra margen.

Con el token de Meta (GUIA-TOKEN-META.md) esta vía deja de usarse sola: `motor.sh` prioriza la
API oficial, que sí hace carruseles, reels y devuelve métricas.
