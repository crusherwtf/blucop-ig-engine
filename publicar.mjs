// Publica en Instagram la carpeta de cola indicada (o la de hoy) vía Graph API.
//
//   node publicar.mjs                     → publica la entrada de hoy
//   node publicar.mjs cola/2026-07-29-... → publica una carpeta concreta
//
// Necesita en ~/.zshenv:
//   export META_IG_TOKEN=...       (token de larga duración, ver GUIA-TOKEN-META.md)
//   export META_IG_USER_ID=...     (opcional: se autodetecta con /me)
// Sin token: sale con código 2 y deja el post como "preparado" (aviso al usuario).
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { RAIZ, URL_SUPABASE, hoyMadrid, claveServicio, leerToken, anotarPublicacion, envDeZshenv } from './lib/util.mjs';

const GRAPH = process.env.META_GRAPH_BASE ?? 'https://graph.instagram.com/v23.0';
// El token vive en la base de datos (para poder publicar desde cualquier máquina);
// leerToken cae a fichero local y a ~/.zshenv si hiciera falta.
const token = await leerToken();

const carpeta = process.argv[2]
  ? path.resolve(process.argv[2])
  : (() => {
      const hoy = hoyMadrid();
      const dirs = readdirSync(path.join(RAIZ, 'cola')).filter(d => d.startsWith(hoy));
      if (!dirs.length) { console.error(`No hay entrada en cola para ${hoy}. Ejecuta generar.mjs antes.`); process.exit(1); }
      return path.join(RAIZ, 'cola', dirs[0]);
    })();

const meta = JSON.parse(readFileSync(path.join(carpeta, 'meta.json'), 'utf8'));

if (!token) {
  console.error(`SIN_TOKEN: el post ${path.basename(carpeta)} queda PREPARADO (no publicado).`);
  console.error('Sigue GUIA-TOKEN-META.md para activar la publicación 100% automática.');
  process.exit(2);
}

// ── Subir los ficheros a un bucket público (el Graph API exige URLs públicas) ──
async function subir(fichero, clave) {
  const datos = readFileSync(path.join(carpeta, fichero));
  const destino = `${path.basename(carpeta)}/${fichero}`;
  const tipo = fichero.endsWith('.mp4') ? 'video/mp4' : (fichero.endsWith('.png') ? 'image/png' : 'image/jpeg');
  const res = await fetch(`${URL_SUPABASE}/storage/v1/object/ig-posts/${destino}`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${clave}`, 'Content-Type': tipo, 'x-upsert': 'true' },
    body: datos,
  });
  if (!res.ok) throw new Error(`storage ${res.status}: ${await res.text()}`);
  return `${URL_SUPABASE}/storage/v1/object/public/ig-posts/${destino}`;
}

// ── Graph API ──────────────────────────────────────────────────────────────
async function graph(ruta, params) {
  const cuerpo = new URLSearchParams({ ...params, access_token: token });
  const res = await fetch(`${GRAPH}/${ruta}`, { method: 'POST', body: cuerpo });
  const json = await res.json();
  if (json.error) throw new Error(`Graph ${ruta}: ${JSON.stringify(json.error)}`);
  return json;
}

const pausa = ms => new Promise(r => setTimeout(r, ms));

// Meta procesa TODOS los contenedores en segundo plano, no solo los de vídeo: publicar
// antes de tiempo devuelve 9007/2207027 "Media ID is not available" (nos pasó el 2026-08-01
// con un carrusel). Así que se espera a FINISHED siempre: hijos, carrusel, imagen y reel.
async function esperarContenedor(id, { minutos = 6, etiqueta = 'contenedor' } = {}) {
  for (let i = 0; i < minutos * 12; i++) {
    const res = await fetch(`${GRAPH}/${id}?fields=status_code&access_token=${token}`);
    const json = await res.json();
    if (json.error) throw new Error(`Estado del ${etiqueta} ${id}: ${JSON.stringify(json.error)}`);
    const estado = json.status_code;
    if (estado === 'FINISHED' || estado === 'PUBLISHED') return;
    if (estado === 'ERROR' || estado === 'EXPIRED') throw new Error(`El ${etiqueta} ${id} terminó en ${estado}`);
    // Si la API no informa del estado, un margen corto y adelante (lo cubre el reintento de publicar).
    if (!estado) { await pausa(5000); return; }
    await pausa(5000);
  }
  throw new Error(`Timeout esperando a que Meta procese el ${etiqueta} ${id}`);
}

// Cinturón y tirantes: aunque el contenedor diga FINISHED, media_publish puede seguir
// contestando "no está listo" unos segundos. Se reintenta solo en ese caso concreto.
async function publicar(creationId) {
  for (let intento = 1; ; intento++) {
    try {
      return await graph(`${igUser}/media_publish`, { creation_id: creationId });
    } catch (e) {
      const noListo = /2207027|"code":9007|Media ID is not available/.test(String(e.message));
      if (!noListo || intento >= 6) throw e;
      console.error(`media_publish: aún no está listo (intento ${intento}/6), reintento en 15 s…`);
      await pausa(15000);
    }
  }
}

let igUser = envDeZshenv('META_IG_USER_ID');
if (!igUser) {
  const res = await fetch(`${GRAPH}/me?fields=user_id,username&access_token=${token}`);
  const yo = await res.json();
  igUser = yo.user_id ?? yo.id;
  if (!igUser) throw new Error(`No pude autodetectar el IG user id: ${JSON.stringify(yo)}`);
}

const clave = await claveServicio();
let creacion;

if (meta.formato === 'carrusel') {
  const urls = [];
  for (const s of meta.slides) urls.push(await subir(s, clave));
  const hijos = [];
  for (const u of urls) {
    const h = await graph(`${igUser}/media`, { image_url: u, is_carousel_item: 'true' });
    await esperarContenedor(h.id, { minutos: 2, etiqueta: 'slide' });
    hijos.push(h.id);
  }
  creacion = await graph(`${igUser}/media`, {
    media_type: 'CAROUSEL', children: hijos.join(','), caption: meta.caption,
  });
  await esperarContenedor(creacion.id, { minutos: 3, etiqueta: 'carrusel' });
} else if (meta.formato === 'imagen') {
  const url = await subir(meta.slides[0], clave);
  creacion = await graph(`${igUser}/media`, { image_url: url, caption: meta.caption });
  await esperarContenedor(creacion.id, { minutos: 2, etiqueta: 'imagen' });
} else if (meta.formato === 'historia') {
  // Story (1080x1920, 24 h). La API NO admite caption en las stories: el texto tiene que
  // ir dentro de la imagen (lo pone la plantilla). Tampoco admite enlaces ni encuestas,
  // así que la URL va escrita en grande en el propio diseño.
  const url = await subir(meta.slides[0], clave);
  creacion = await graph(`${igUser}/media`, { media_type: 'STORIES', image_url: url });
  await esperarContenedor(creacion.id, { minutos: 2, etiqueta: 'historia' });
} else if (meta.formato === 'historia_video') {
  // Story en VÍDEO (1080x1920, 10-15 s, con sonido). Igual que la imagen: sin caption, sin
  // enlaces ni stickers; el texto va dentro del vídeo. Los vídeos tardan más en procesarse.
  const url = await subir(meta.video, clave);
  creacion = await graph(`${igUser}/media`, { media_type: 'STORIES', video_url: url });
  await esperarContenedor(creacion.id, { minutos: 8, etiqueta: 'historia' });
} else if (meta.formato === 'reel') {
  const url = await subir(meta.video, clave);
  // share_to_feed: el reel también aparece en la cuadrícula del perfil. thumb_offset: la
  // portada es el fotograma que diga meta.portada_ms (la pregunta ya en pantalla), no el
  // fotograma 0, que en los reels animados está casi vacío.
  const params = { media_type: 'REELS', video_url: url, caption: meta.caption, share_to_feed: 'true' };
  if (Number.isFinite(meta.portada_ms)) params.thumb_offset = String(meta.portada_ms);
  creacion = await graph(`${igUser}/media`, params);
  await esperarContenedor(creacion.id, { etiqueta: 'reel' });
} else {
  throw new Error(`Formato desconocido: ${meta.formato}`);
}

// Ensayo: crea y espera los contenedores pero NO publica (para probar el arreglo sin
// gastar el post del día).  IG_SIN_PUBLICAR=1 node publicar.mjs cola/<carpeta>
if (process.env.IG_SIN_PUBLICAR) {
  console.log(`ENSAYO ✓ contenedor listo (${meta.formato}) → ${creacion.id}. No se publica.`);
  process.exit(0);
}

const publicado = await publicar(creacion.id);
await anotarPublicacion({ carpeta: path.basename(carpeta), formato: meta.formato, via: 'api', media_id: publicado.id });
console.log(`PUBLICADO ✓ ${path.basename(carpeta)} → media ${publicado.id}`);
