// Utilidades compartidas del motor de Instagram de BluCop.
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { execSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const RAIZ = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
export const PROYECTO_SUPABASE = 'dtmuscsxwtexybqkoxhd';
export const URL_SUPABASE = `https://${PROYECTO_SUPABASE}.supabase.co`;

// El token vive en ~/.zshenv; los scheduled tasks no siempre lo heredan, así que lo leemos a mano.
export function envDeZshenv(nombre) {
  if (process.env[nombre]) return process.env[nombre];
  try {
    const linea = readFileSync(path.join(process.env.HOME, '.zshenv'), 'utf8')
      .split('\n').find(l => l.includes(`${nombre}=`));
    // slice y no split('='): las claves JWT pueden llevar '=' de relleno al final.
    if (linea) return linea.slice(linea.indexOf('=') + 1).trim().replace(/^["']|["']$/g, '');
  } catch { /* sin fichero */ }
  return null;
}

// SQL de lectura vía la función `ig_sql` (RPC de PostgREST), con la service key.
// Antes esto iba por la Management API con SUPABASE_ACCESS_TOKEN: el 2026-08-03 ese
// token caducó y tumbó el motor entero (Mac y nube a la vez, porque es el mismo).
// `ig_sql` solo acepta un SELECT, así que la service key no gana privilegios nuevos.
export async function sql(query) {
  const k = await claveServicio();
  const res = await fetch(`${URL_SUPABASE}/rest/v1/rpc/ig_sql`, {
    method: 'POST',
    headers: { apikey: k, Authorization: `Bearer ${k}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ q: query }),
  });
  if (!res.ok) throw new Error(`SQL ${res.status}: ${await res.text()}`);
  return res.json();
}

// Aleatorio con semilla (fecha) para que cada día sea reproducible pero distinto.
export function rngConSemilla(semilla) {
  let h = 2166136261;
  for (const c of String(semilla)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); }
  return () => {
    h += h << 13; h ^= h >>> 7; h += h << 3; h ^= h >>> 17; h += h << 5;
    return ((h >>> 0) % 100000) / 100000;
  };
}

export function elegir(arr, rng) { return arr[Math.floor(rng() * arr.length)]; }

// ── Clave de servicio de Supabase (cacheada) ───────────────────────────────
let _claveServicio = null;
export async function claveServicio() {
  if (_claveServicio) return _claveServicio;
  // Vía principal: la clave directa (SUPABASE_SERVICE_KEY en ~/.zshenv o secreto de GitHub).
  // Así el motor no depende de que el PAT de la cuenta siga vivo.
  const directa = envDeZshenv('SUPABASE_SERVICE_KEY');
  if (directa) { _claveServicio = directa; return _claveServicio; }
  // Respaldo: pedirla a la Management API con el PAT (como hasta el 2026-08-03).
  const t = envDeZshenv('SUPABASE_ACCESS_TOKEN');
  if (!t) throw new Error('Falta SUPABASE_SERVICE_KEY (y tampoco hay SUPABASE_ACCESS_TOKEN)');
  const res = await fetch(`https://api.supabase.com/v1/projects/${PROYECTO_SUPABASE}/api-keys?reveal=true`, {
    headers: { Authorization: `Bearer ${t}`, 'User-Agent': 'Mozilla/5.0 (Macintosh) blucop-ig-engine' },
  });
  if (!res.ok) throw new Error(`api-keys ${res.status}`);
  const claves = await res.json();
  _claveServicio = (claves.find(k => k.name === 'service_role') ?? claves.find(k => k.type === 'secret')).api_key;
  return _claveServicio;
}

// ── Estado en la base de datos (tabla ig_engine_kv) ────────────────────────
// Vive en Supabase y no en disco para que el motor pueda correr desde GitHub Actions:
// si el estado fuese local, dos máquinas repetirían contenido y el token no se podría rotar.
export async function kvLeer(clave) {
  const k = await claveServicio();
  const res = await fetch(`${URL_SUPABASE}/rest/v1/ig_engine_kv?clave=eq.${clave}&select=valor`, {
    headers: { apikey: k, Authorization: `Bearer ${k}` },
  });
  if (!res.ok) throw new Error(`kvLeer ${res.status}: ${await res.text()}`);
  const filas = await res.json();
  return filas[0]?.valor ?? null;
}

export async function kvGuardar(clave, valor) {
  const k = await claveServicio();
  const res = await fetch(`${URL_SUPABASE}/rest/v1/ig_engine_kv?on_conflict=clave`, {
    method: 'POST',
    headers: {
      apikey: k, Authorization: `Bearer ${k}`,
      'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates',
    },
    body: JSON.stringify({ clave, valor, actualizado: new Date().toISOString() }),
  });
  if (!res.ok) throw new Error(`kvGuardar ${res.status}: ${await res.text()}`);
}

const ESTADO_VACIO = { usadas_preguntas: [], usadas_sabias: [], usadas_esquemas: [], usadas_conceptos: [], usadas_frases: [], usadas_psicos: [], usados_temas_repaso: [], usados_temas_datos: [], reel_idx: 0, motiv_idx: 0, hist_idx: 0, datos_idx: 0 };
const FICHERO_ESTADO = path.join(RAIZ, 'estado.json');

export async function leerEstado() {
  const remoto = await kvLeer('estado');
  if (remoto) return { ...ESTADO_VACIO, ...remoto };
  // Primer arranque: si aún existe el estado local, se adopta (y en el primer guardado sube).
  if (existsSync(FICHERO_ESTADO)) return { ...ESTADO_VACIO, ...JSON.parse(readFileSync(FICHERO_ESTADO, 'utf8')) };
  return { ...ESTADO_VACIO };
}

export async function guardarEstado(estado) {
  await kvGuardar('estado', estado);
  // Copia local solo como respaldo legible; la fuente de verdad es la base de datos.
  try { writeFileSync(FICHERO_ESTADO, JSON.stringify(estado, null, 2)); } catch { /* CI sin escritura */ }
}

// ── Token de Meta ──────────────────────────────────────────────────────────
// Orden: base de datos → fichero local → variable de entorno.
const FICHERO_TOKEN = path.join(process.env.HOME ?? '/tmp', '.blucop-ig-token.json');

export async function leerToken() {
  try {
    const remoto = await kvLeer('token');
    if (remoto?.token) return remoto.token;
  } catch { /* sin red o sin clave: probamos local */ }
  if (existsSync(FICHERO_TOKEN)) {
    try { return JSON.parse(readFileSync(FICHERO_TOKEN, 'utf8')).token; } catch { /* sigue */ }
  }
  return envDeZshenv('META_IG_TOKEN');
}

export async function guardarToken(token, caducaEnS) {
  await kvGuardar('token', { token, refrescado: new Date().toISOString(), caduca_en_s: caducaEnS ?? null });
  try { writeFileSync(FICHERO_TOKEN, JSON.stringify({ token, refrescado: new Date().toISOString(), caduca_en_s: caducaEnS ?? null }, null, 2)); }
  catch { /* CI sin escritura */ }
}

// ── Registro de publicaciones (el candado de "una al día") ─────────────────
export async function leerRegistro() {
  return (await kvLeer('registro')) ?? { publicaciones: [] };
}

export async function anotarPublicacion(entrada) {
  const reg = await leerRegistro();
  reg.publicaciones = [{ ...entrada, cuando: new Date().toISOString() }, ...reg.publicaciones].slice(0, 400);
  await kvGuardar('registro', reg);
}

export async function yaPublicadoHoy() {
  const { publicaciones } = await leerRegistro();
  const hoy = hoyMadrid();
  return publicaciones.some(p => String(p.carpeta ?? '').startsWith(hoy));
}

export function hoyMadrid() {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Madrid' }).format(new Date());
}

export function asegurarDir(p) { mkdirSync(p, { recursive: true }); return p; }

export function escaparHtml(s) {
  return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

// Markdown mínimo de los contenidos (solo **negrita**) → HTML seguro.
export function mdMini(s) {
  return escaparHtml(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
}

// ── Vídeos base (demo y anuncios) ─────────────────────────────────────────
// En el Mac están en el Escritorio; en la nube no existe tal cosa, así que se bajan del
// bucket público `ig-posts/media/`. Devuelve la ruta local o null si no hay ni una cosa ni otra.
export async function asegurarMedia(nombre) {
  const local = path.join(process.env.HOME ?? '/tmp', 'Desktop', nombre);
  if (existsSync(local)) return local;
  const cache = path.join(RAIZ, '.media', nombre);
  if (existsSync(cache)) return cache;
  const res = await fetch(`${URL_SUPABASE}/storage/v1/object/public/ig-posts/media/${nombre}`);
  if (!res.ok) return null;
  mkdirSync(path.dirname(cache), { recursive: true });
  writeFileSync(cache, Buffer.from(await res.arrayBuffer()));
  return cache;
}

export function ffmpeg(args) {
  execSync(`ffmpeg -hide_banner -loglevel error -y ${args}`, { stdio: 'inherit' });
}
