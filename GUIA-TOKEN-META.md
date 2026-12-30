# Token de Meta — ACTIVADO el 2026-07-30

**Ya está hecho.** El motor publica por la API oficial de Instagram (carruseles completos y reels).
Esta guía se conserva solo como historial y por si hay que rehacerlo.

## Cómo quedó montado

- App de Meta: **BluCop Publicador** (id `27623351253987440`), propiedad de la cuenta de Facebook
  **personal de Alejandro** (la cuenta nueva "Blucop App" no pudo verificarse).
- Caso de uso *Administrar mensajes y contenido en Instagram* + permiso
  `instagram_business_content_publish` añadido a mano en Permisos y funciones.
- @blucop_app añadida en **Roles → Evaluador de Instagram** y la invitación aceptada desde
  Instagram → Configuración → Apps y sitios web → Invitaciones de prueba.
- Token de larga duración (60 días) en **`~/.blucop-ig-token.json`** (tiene prioridad sobre
  `~/.zshenv`). La tarea semanal lo renueva con `refrescar-token.mjs`.
- IG user id de publicación: `17841421480964495` (se autodetecta con `/me`).

## Si Instagram anula el token (error 190, «session has been invalidated»)

Pasa al cambiar la contraseña o si Meta cierra la sesión (ocurrió el 2026-12-29). `refrescar-token.mjs` no lo arregla: hay que generar otro (paso 3 de abajo, app **BluCop Publicador**) y guardarlo, para el Mac y para GitHub a la vez, con:

    node guardar-token-instagram.mjs

## Los tres atascos que costaron la mañana (por si se repiten)

1. **La verificación por SMS de Meta nunca llega.** Se resolvió verificando la cuenta de
   desarrollador **con tarjeta** (Centro de cuentas → Meta Pay → Añadir método de pago).
2. **El nombre de la app no puede llevar "IG"** (Meta lo rechaza por marca).
3. **La ventana emergente de "Añadir cuenta"** del panel no siempre abre. Alternativa que sí
   funciona: configurar la URL de redirección (paso 4) y abrir a mano
   `https://www.instagram.com/oauth/authorize?client_id=<IG_APP_ID>&redirect_uri=<redirect>&response_type=code&scope=instagram_business_basic,instagram_business_content_publish`,
   autorizar, y canjear el `code` de la URL por el token con `client_secret`.

---

<!-- Guía original (pasos manuales), por si hubiera que empezar de cero -->

El motor ya genera las publicaciones solo. Para que también las **publique** solo necesita
un token oficial de la API de Instagram. Esto es lo ÚNICO que tienes que hacer tú (Meta
exige que el dueño de la cuenta autorice el acceso; no puedo hacerlo yo por ti).

## Pasos

1. **Pasa @blucop_app a cuenta profesional** (si no lo es ya): app de Instagram →
   Configuración → Tipo de cuenta y herramientas → Cambiar a cuenta profesional →
   **Empresa** (o Creador, cualquiera vale). Gratis.

2. **Crea la app de Meta**: entra en https://developers.facebook.com con tu cuenta
   (acepta darte de alta como desarrollador si te lo pide) → **My Apps → Create App**:
   - Caso de uso: **"Instagram"** (Manage messaging and content on Instagram / gestionar contenido).
   - Tipo: Business. Nombre: `BluCop Motor IG` (da igual).

3. **Genera el token**: dentro de la app → menú lateral **Instagram → API setup with
   Instagram login** → sección **"Generate access tokens"** → **Add account** → inicia
   sesión con **@blucop_app** y autoriza → botón **Generate token** → copia el token
   (empieza por `IG...`, es de larga duración: 60 días).
   - Asegúrate de que los permisos incluyen `instagram_business_content_publish`
     (vienen marcados por defecto en ese flujo).
   - **Y también `instagram_business_manage_insights`**, que NO viene por defecto: hay que
     añadirlo a mano en **Permisos y funciones** antes de generar el token. Sin él,
     `/{media-id}/insights` responde `Application does not have permission` (código 10) y
     nos quedamos sin alcance, guardados ni visitas al perfil — es decir, sin forma de saber
     si un post funciona. Los likes solos no valen: con pocos seguidores son todo ruido.
     Si el token ya está generado sin este permiso, hay que añadirlo y **regenerar el token**.

4. **Guárdalo en el Mac**: añade esta línea a `~/.zshenv`:

```bash
echo 'export META_IG_TOKEN=PEGA_AQUI_EL_TOKEN' >> ~/.zshenv
```

5. Listo. No hay paso 5.

## Qué pasa después (todo solo)

- La tarea diaria detecta el token y empieza a **publicar automáticamente** cada día a las ~12:00.
- La tarea semanal **renueva el token** cada domingo (`refrescar-token.mjs` lo extiende
  otros 60 días y lo guarda en `~/.blucop-ig-token.json`), así que **no caduca nunca**
  mientras el Mac se encienda al menos una vez cada 2 meses.
- Mientras NO haya token: el motor deja cada día el post preparado en `cola/` y te avisa
  para que lo subas a mano desde el móvil (30 segundos).

## Verificar que funciona

```bash
cd ~/Projects/blucop-growth/ig-engine && ./motor.sh
```

Si dice `PUBLICADO ✓` y ves el post en @blucop_app, ya está: no vuelvas a tocar nada.
