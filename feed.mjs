// Publica el post del día en un feed RSS público que Zapier vigila.
// Zapier (RSS by Zapier → Instagram for Business) lo detecta y publica en @blucop_app.
// Esta es la vía SIN token de Meta: el motor sigue generando igual, y el feed es el puente.
//
//   node feed.mjs cola/2026-07-29-pregunta   → añade ese post al feed y sube su imagen
//
// El feed vive en:
//   https://dtmuscsxwtexybqkoxhd.supabase.co/storage/v1/object/public/ig-posts/feed.xml
import { readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { RAIZ, URL_SUPABASE, escaparHtml, claveServicio, anotarPublicacion } from './lib/util.mjs';

const FEED_URL = `${URL_SUPABASE}/storage/v1/object/public/ig-posts/feed.xml`;
const MAX_ITEMS = 20;

async function subir(rutaLocal, destino, clave, tipo) {
  const res = await fetch(`${URL_SUPABASE}/storage/v1/object/ig-posts/${destino}`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${clave}`, 'Content-Type': tipo, 'x-upsert': 'true' },
    body: readFileSync(rutaLocal),
  });
  if (!res.ok) throw new Error(`storage ${res.status}: ${await res.text()}`);
  return `${URL_SUPABASE}/storage/v1/object/public/ig-posts/${destino}`;
}

async function subirSinCache(rutaLocal, destino, clave) {
  const res = await fetch(`${URL_SUPABASE}/storage/v1/object/ig-posts/${destino}`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${clave}`, 'Content-Type': 'image/jpeg',
      'x-upsert': 'true', 'Cache-Control': 'no-cache, max-age=0',
    },
    body: readFileSync(rutaLocal),
  });
  if (!res.ok) throw new Error(`storage hoy.jpg ${res.status}: ${await res.text()}`);
  return `${URL_SUPABASE}/storage/v1/object/public/ig-posts/${destino}`;
}

async function subirTexto(texto, destino, clave) {
  const res = await fetch(`${URL_SUPABASE}/storage/v1/object/ig-posts/${destino}`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${clave}`, 'Content-Type': 'application/rss+xml; charset=utf-8', 'x-upsert': 'true', 'Cache-Control': 'max-age=60' },
    body: texto,
  });
  if (!res.ok) throw new Error(`storage feed ${res.status}: ${await res.text()}`);
}

// Zapier solo publica UNA foto por acción: en los carrusels va la slide 1 y la
// respuesta se añade al final del caption (con aviso de spoiler).
function captionParaZapier(meta, carpeta) {
  let caption = meta.caption;
  if (meta.formato === 'carrusel' && meta.slides?.length > 1) {
    const respuesta = leerRespuesta(carpeta);
    if (respuesta) caption += `\n\n⬇️ SPOILER — la respuesta: ${respuesta}`;
  }
  return caption;
}

// La letra correcta se guarda en meta.json cuando existe (generar.mjs la escribe desde v2).
function leerRespuesta(carpeta) {
  try {
    const m = JSON.parse(readFileSync(path.join(carpeta, 'meta.json'), 'utf8'));
    return m.respuesta_correcta ?? null;
  } catch { return null; }
}

const carpeta = path.resolve(process.argv[2] ?? '');
if (!carpeta || !existsSync(path.join(carpeta, 'meta.json'))) {
  console.error('Uso: node feed.mjs <carpeta-de-cola>');
  process.exit(1);
}

const meta = JSON.parse(readFileSync(path.join(carpeta, 'meta.json'), 'utf8'));
const nombre = path.basename(carpeta);
const clave = await claveServicio();

// Zapier no publica vídeo por RSS de forma fiable → los reels quedan fuera de esta vía.
if (meta.formato === 'reel') {
  console.error('REEL_NO_SOPORTADO: los reels no se publican por la vía Zapier (súbelo a mano o usa el token).');
  process.exit(3);
}

const fichero = meta.slides[0];
const urlImagen = await subir(path.join(carpeta, fichero), `${nombre}/${fichero}`, clave, 'image/jpeg');
// Copia en ruta FIJA: el Zap apunta siempre aquí, así no depende de mapear campos
// del feed (frágil en Zapier). Sin caché para que Zapier lea siempre la del día.
await subirSinCache(path.join(carpeta, fichero), 'hoy.jpg', clave);
const caption = captionParaZapier(meta, carpeta);

// Leemos el feed actual y anteponemos el item nuevo.
let previos = [];
try {
  const xml = await (await fetch(`${FEED_URL}?t=${Date.now()}`)).text();
  previos = [...xml.matchAll(/<item>[\s\S]*?<\/item>/g)].map(m => m[0]);
} catch { /* feed nuevo */ }

const item = `<item>
      <title>${escaparHtml(nombre)}</title>
      <description>${escaparHtml(caption)}</description>
      <link>${urlImagen}</link>
      <enclosure url="${urlImagen}" type="image/jpeg" length="0"/>
      <guid isPermaLink="false">${escaparHtml(nombre)}</guid>
      <pubDate>${new Date().toUTCString()}</pubDate>
    </item>`;

const items = [item, ...previos.filter(p => !p.includes(`>${nombre}<`))].slice(0, MAX_ITEMS);
const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel>
    <title>BluCop · publicaciones para Instagram</title>
    <link>https://blucop.es</link>
    <description>Cola de publicaciones generadas por ig-engine</description>
    ${items.join('\n    ')}
</channel></rss>`;

await subirTexto(xml, 'feed.xml', clave);
await anotarPublicacion({ carpeta: nombre, formato: meta.formato, via: 'feed' });
console.log(`FEED_OK ${nombre} → ${urlImagen}`);
console.log(`Feed: ${FEED_URL} (${items.length} items)`);
