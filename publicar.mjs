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

async function esperarContenedor(id, minutos = 6) {
  for (let i = 0; i < minutos * 12; i++) {
    const res = await fetch(`${GRAPH}/${id}?fields=status_code&access_token=${token}`);
    const { status_code } = await res.json();
    if (status_code === 'FINISHED') return;
    if (status_code === 'ERROR') throw new Error('El contenedor de vídeo falló al procesarse');
    await new Promise(r => setTimeout(r, 5000));
  }
  throw new Error('Timeout esperando el procesado del vídeo');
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
    hijos.push(h.id);
  }
  creacion = await graph(`${igUser}/media`, {
    media_type: 'CAROUSEL', children: hijos.join(','), caption: meta.caption,
  });
} else if (meta.formato === 'imagen') {
  const url = await subir(meta.slides[0], clave);
  creacion = await graph(`${igUser}/media`, { image_url: url, caption: meta.caption });
} else if (meta.formato === 'reel') {
  const url = await subir(meta.video, clave);
  creacion = await graph(`${igUser}/media`, { media_type: 'REELS', video_url: url, caption: meta.caption });
  await esperarContenedor(creacion.id);
} else {
  throw new Error(`Formato desconocido: ${meta.formato}`);
}

const publicado = await graph(`${igUser}/media_publish`, { creation_id: creacion.id });
await anotarPublicacion({ carpeta: path.basename(carpeta), formato: meta.formato, via: 'api', media_id: publicado.id });
console.log(`PUBLICADO ✓ ${path.basename(carpeta)} → media ${publicado.id}`);
