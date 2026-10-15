// Publica en TikTok la misma pieza que acaba de salir en Instagram, vía Upload-Post
// (https://docs.upload-post.com). TikTok no deja publicar en público con una app propia sin
// pasar su auditoría; Upload-Post tiene la suya aprobada y nos sirve de puente.
//
//   node publicar-tiktok.mjs cola/2026-10-15-reel_psico
//   TIKTOK_ENSAYO=1 node publicar-tiktok.mjs cola/...   → valida y enseña qué mandaría, sin publicar
//
// Necesita UPLOAD_POST_API_KEY (secreto de GitHub o ~/.zshenv). UPLOAD_POST_USER es el nombre
// del perfil en el panel de Upload-Post (Manage Users) que tiene conectada la cuenta de TikTok;
// por defecto `blucop`.
//
// Formatos: reel → vídeo; carrusel e imagen → publicación de fotos (con música automática).
// Las historias no van a TikTok. Salida 0 también cuando no toca o no hay clave: un fallo de
// TikTok nunca debe tumbar la publicación de Instagram (motor.sh ya ha publicado antes).
import { readFileSync, existsSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { envDeZshenv, kvLeer, kvGuardar } from './lib/util.mjs';

const API = 'https://api.upload-post.com';
const ENSAYO = !!process.env.TIKTOK_ENSAYO;
const clave = envDeZshenv('UPLOAD_POST_API_KEY');
const usuario = envDeZshenv('UPLOAD_POST_USER') ?? 'blucop';

if (!process.argv[2]) { console.error('Uso: node publicar-tiktok.mjs cola/<carpeta>'); process.exit(1); }
const carpeta = path.resolve(process.argv[2]);
const nombre = path.basename(carpeta);
const meta = JSON.parse(readFileSync(path.join(carpeta, 'meta.json'), 'utf8'));

if (!['reel', 'carrusel', 'imagen'].includes(meta.formato)) {
  console.log(`TikTok: el formato «${meta.formato}» no se publica allí. Nada que hacer.`);
  process.exit(0);
}
if (!clave && !ENSAYO) {
  console.log('TikTok: falta UPLOAD_POST_API_KEY; no se publica (Instagram no se ve afectado).');
  process.exit(0);
}

// ── Candado propio: una carpeta, una vez. Si el Mac ya la subió, la nube no repite. ──
const registro = ENSAYO ? { publicaciones: [] } : ((await kvLeer('tiktok_registro')) ?? { publicaciones: [] });
if (registro.publicaciones.some(p => p.carpeta === nombre)) {
  console.log(`TikTok: ${nombre} ya está publicado. Nada que hacer.`);
  process.exit(0);
}

// ── Texto ────────────────────────────────────────────────────────────────────
// El caption de Instagram vale casi tal cual. Lo único que no encaja es «link en bio»:
// en TikTok el enlace del perfil no siempre está disponible, así que se nombra la web.
const caption = String(meta.caption ?? '')
  .replace(/→\s*link en bio/gi, '→ blucop.es')
  .replace(/🔗 El enlace está en la bio de este perfil\./g, '🔗 blucop.es')
  .slice(0, 2200);
// Las fotos llevan título aparte (máx. 90): la primera línea del caption, que es el gancho.
const titulo = (caption.split('\n').find(l => l.trim()) ?? 'BluCop').slice(0, 90);

// ── Comprobaciones de los límites de TikTok antes de gastar una subida ───────
function sondaVideo(fichero) {
  try {
    const out = execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0',
      '-show_entries', 'stream=width,height,r_frame_rate:format=duration', '-of', 'json', fichero], { encoding: 'utf8' });
    const j = JSON.parse(out);
    const [n, d] = j.streams[0].r_frame_rate.split('/').map(Number);
    return { ancho: j.streams[0].width, alto: j.streams[0].height, fps: n / (d || 1), dur: Number(j.format.duration) };
  } catch { return null; } // sin ffprobe: confiamos en el render (siempre 1080x1920 a 24 fps)
}

const form = new FormData();
form.append('user', usuario);
form.append('platform[]', 'tiktok');
form.append('privacy_level', 'PUBLIC_TO_EVERYONE');
form.append('post_mode', 'DIRECT_POST');
let endpoint;

if (meta.formato === 'reel') {
  const fichero = path.join(carpeta, meta.video);
  if (!existsSync(fichero)) throw new Error(`No existe ${fichero}`);
  const v = sondaVideo(fichero);
  if (v && (v.dur < 3 || v.dur > 600 || v.fps < 23 || v.fps > 60 || Math.min(v.ancho, v.alto) < 360)) {
    throw new Error(`El vídeo no cumple los límites de TikTok: ${JSON.stringify(v)}`);
  }
  endpoint = '/api/upload';
  form.append('video', new Blob([readFileSync(fichero)], { type: 'video/mp4' }), meta.video);
  form.append('title', caption);
  // Portada: el mismo fotograma que en Instagram (la pregunta ya en pantalla).
  if (Number.isFinite(meta.portada_ms)) form.append('cover_timestamp', String(meta.portada_ms));
  console.log(`TikTok · vídeo ${meta.video}${v ? ` (${v.ancho}x${v.alto}, ${v.fps} fps, ${v.dur.toFixed(1)} s)` : ''}`);
} else {
  const slides = meta.slides.slice(0, 35);
  for (const s of slides) {
    if (!/\.(jpe?g|webp)$/i.test(s)) throw new Error(`TikTok solo admite JPG/WebP en fotos: ${s}`);
    const f = path.join(carpeta, s);
    if (statSync(f).size > 20 * 1024 * 1024) throw new Error(`${s} pasa de 20 MB`);
    form.append('photos[]', new Blob([readFileSync(f)], { type: 'image/jpeg' }), s);
  }
  endpoint = '/api/upload_photos';
  form.append('title', titulo);
  form.append('description', caption);
  form.append('auto_add_music', 'true');
  console.log(`TikTok · ${slides.length} foto(s)`);
}

if (ENSAYO) {
  console.log(`ENSAYO ✓ ${endpoint} como «${usuario}»\n── título ──\n${titulo}\n── texto ──\n${caption}`);
  process.exit(0);
}

// ── Envío ────────────────────────────────────────────────────────────────────
const cabeceras = { Authorization: `Apikey ${clave}`, 'Idempotency-Key': `blucop-${nombre}` };
const res = await fetch(API + endpoint, { method: 'POST', headers: cabeceras, body: form });
const json = await res.json().catch(() => ({}));
if (!res.ok || json.success === false) {
  throw new Error(`Upload-Post ${res.status}: ${JSON.stringify(json)}`);
}

// Las subidas de más de 59 s pasan solas a segundo plano: entonces hay que preguntar.
let resultado = json.results?.tiktok;
if (!resultado && json.request_id) {
  const pausa = ms => new Promise(r => setTimeout(r, ms));
  for (let i = 0; i < 60 && !resultado; i++) {
    await pausa(10000);
    const r = await fetch(`${API}/api/uploadposts/status?request_id=${encodeURIComponent(json.request_id)}`,
      { headers: { Authorization: `Apikey ${clave}` } });
    const st = await r.json().catch(() => ({}));
    const tk = st.results?.tiktok ?? (Array.isArray(st.results) ? st.results.find(x => x.platform === 'tiktok') : null);
    if (tk && (tk.success !== undefined || tk.error)) resultado = tk;
  }
  if (!resultado) throw new Error(`Upload-Post: sin respuesta final para ${json.request_id} tras 10 min`);
}
if (!resultado?.success) throw new Error(`TikTok rechazó ${nombre}: ${JSON.stringify(resultado ?? json)}`);
if (json.warnings?.length) console.log(`Avisos de Upload-Post: ${JSON.stringify(json.warnings)}`);

const fresco = (await kvLeer('tiktok_registro')) ?? { publicaciones: [] };
fresco.publicaciones = [{ carpeta: nombre, formato: meta.formato, url: resultado.url ?? null, cuando: new Date().toISOString() },
  ...fresco.publicaciones].slice(0, 400);
await kvGuardar('tiktok_registro', fresco);
console.log(`TIKTOK ✓ ${nombre}${resultado.url ? ` → ${resultado.url}` : ''}`);
