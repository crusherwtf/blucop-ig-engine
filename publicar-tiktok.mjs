// Publica en TikTok la misma pieza que acaba de salir en Instagram.
//
//   node publicar-tiktok.mjs cola/2026-10-15-reel_psico
//   TIKTOK_ENSAYO=1 node publicar-tiktok.mjs cola/...   → valida y enseña qué mandaría, sin publicar
//
// TikTok no deja publicar en público con una app propia sin pasar su auditoría, así que se
// usa un intermediario que ya la tiene aprobada. Dos vías, por orden de preferencia:
//   1. Buffer (GRATIS: el plan Free incluye API y publicación automática en TikTok; la cola
//      admite 10 posts pendientes por canal, y aquí se publica al momento, así que no se llena).
//      Necesita BUFFER_API_KEY. BUFFER_TIKTOK_CHANNEL_ID es opcional (si no, se busca solo).
//   2. Upload-Post (de pago, 16-24 $/mes). Necesita UPLOAD_POST_API_KEY y UPLOAD_POST_USER
//      (perfil del panel; por defecto `blucop`).
// Las claves se leen del entorno (secretos de GitHub) o de ~/.zshenv.
//
// Formatos: reel → vídeo; carrusel e imagen → publicación de fotos. Las historias no van a
// TikTok. Salida 0 también cuando no toca o no hay clave: un fallo de TikTok nunca debe
// tumbar la publicación de Instagram (motor.sh ya ha publicado antes).
import { readFileSync, existsSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { envDeZshenv, kvLeer, kvGuardar, claveServicio, URL_SUPABASE } from './lib/util.mjs';

const UPLOAD_POST = 'https://api.upload-post.com';
const BUFFER = 'https://api.buffer.com';
const ENSAYO = !!process.env.TIKTOK_ENSAYO;
const claveBuffer = envDeZshenv('BUFFER_API_KEY');
const claveUP = envDeZshenv('UPLOAD_POST_API_KEY');
const usuarioUP = envDeZshenv('UPLOAD_POST_USER') ?? 'blucop';
const via = claveBuffer ? 'buffer' : claveUP ? 'upload-post' : (process.env.TIKTOK_VIA ?? 'buffer');

if (!process.argv[2]) { console.error('Uso: node publicar-tiktok.mjs cola/<carpeta>'); process.exit(1); }
const carpeta = path.resolve(process.argv[2]);
const nombre = path.basename(carpeta);
const meta = JSON.parse(readFileSync(path.join(carpeta, 'meta.json'), 'utf8'));
const pausa = ms => new Promise(r => setTimeout(r, ms));

if (!['reel', 'carrusel', 'imagen'].includes(meta.formato)) {
  console.log(`TikTok: el formato «${meta.formato}» no se publica allí. Nada que hacer.`);
  process.exit(0);
}
// Desde el 2026-10-16 (decisión del usuario) a TikTok solo van los reels de preguntas y
// psicotécnicos: nada de carruseles ni anuncios. Sale con 4 para que motor.sh genere un reel
// de los buenos en su lugar. TIKTOK_FORZAR=1 se salta el filtro (piezas especiales a mano).
const TIPOS_TIKTOK = new Set(['reel', 'reel_trampa', 'reel_psico', 'reel_duelo', 'reel_numero', 'reel_concepto', 'reel_que_es', 'reel_duda', 'reel_dentro', 'reel_historia', 'reel_sino', 'reel_ruleta']);
if (!process.env.TIKTOK_FORZAR && !TIPOS_TIKTOK.has(meta.tipo)) {
  console.log(`TikTok: «${meta.tipo}» no es un reel de preguntas ni de psicos; no se sube.`);
  process.exit(4);
}
if (!claveBuffer && !claveUP && !ENSAYO) {
  console.log('TikTok: falta BUFFER_API_KEY (o UPLOAD_POST_API_KEY); no se publica (Instagram no se ve afectado).');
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
// Desde el 2026-10-29 la web se nombra como blucop.es/tt: redirige al diagnóstico con
// utm_source=tiktok y así las altas que vienen de TikTok se pueden contar.
let caption = String(meta.caption ?? '')
  .replace(/→\s*link en bio/gi, '→ blucop.es')
  .replace(/🔗 El enlace está en la bio de este perfil\./g, '🔗 blucop.es')
  .replace(/blucop\.es(?![\w/-]|\.\w)/g, 'blucop.es/tt')
  .slice(0, 2200);
// TikTok acepta como mucho 5 hashtags por post (Buffer rechaza el resto); hoy los captions
// llevan justo 5, pero si algún día llevan más se quedan los primeros.
{ let n = 0; caption = caption.replace(/#[\p{L}\p{N}_]+/gu, h => (++n <= 5 ? h : '')).replace(/[ \t]+$/gm, ''); }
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

function validar() {
  if (meta.formato === 'reel') {
    const fichero = path.join(carpeta, meta.video);
    if (!existsSync(fichero)) throw new Error(`No existe ${fichero}`);
    const v = sondaVideo(fichero);
    if (v && (v.dur < 3 || v.dur > 600 || v.fps < 23 || v.fps > 60 || Math.min(v.ancho, v.alto) < 360)) {
      throw new Error(`El vídeo no cumple los límites de TikTok: ${JSON.stringify(v)}`);
    }
    console.log(`TikTok · vídeo ${meta.video}${v ? ` (${v.ancho}x${v.alto}, ${v.fps} fps, ${v.dur.toFixed(1)} s)` : ''}`);
    return;
  }
  // Fotos: Buffer admite 10 por post; Upload-Post, 35.
  const max = via === 'buffer' ? 10 : 35;
  if (meta.slides.length > max) throw new Error(`TikTok (vía ${via}) admite como mucho ${max} fotos; hay ${meta.slides.length}`);
  for (const s of meta.slides) {
    if (!/\.(jpe?g|webp)$/i.test(s)) throw new Error(`TikTok solo admite JPG/WebP en fotos: ${s}`);
    if (statSync(path.join(carpeta, s)).size > 20 * 1024 * 1024) throw new Error(`${s} pasa de 20 MB`);
  }
  console.log(`TikTok · ${meta.slides.length} foto(s)`);
}

async function anotar(entrada) {
  const fresco = (await kvLeer('tiktok_registro')) ?? { publicaciones: [] };
  // `franja` (manana / mediodia / tarde) la pone motor.sh; la usa lib/candado-tiktok.mjs.
  fresco.publicaciones = [{ carpeta: nombre, formato: meta.formato, tipo: meta.tipo, via, franja: process.env.TIKTOK_FRANJA ?? null, ...entrada, cuando: new Date().toISOString() },
    ...fresco.publicaciones].slice(0, 400);
  await kvGuardar('tiktok_registro', fresco);
}

// ── Vía 1: Buffer (GraphQL) ──────────────────────────────────────────────────
// Buffer no acepta ficheros: baja los medios de una URL pública. Se suben al mismo bucket
// público que usa Instagram (ig-posts/<carpeta>/…), que además ya suele tenerlos.
async function subirPublico(fichero) {
  const k = await claveServicio();
  const destino = `${nombre}/${fichero}`;
  const tipo = fichero.endsWith('.mp4') ? 'video/mp4' : 'image/jpeg';
  const res = await fetch(`${URL_SUPABASE}/storage/v1/object/ig-posts/${destino}`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${k}`, 'Content-Type': tipo, 'x-upsert': 'true' },
    body: readFileSync(path.join(carpeta, fichero)),
  });
  if (!res.ok) throw new Error(`storage ${res.status}: ${await res.text()}`);
  return `${URL_SUPABASE}/storage/v1/object/public/ig-posts/${destino}`;
}

async function gql(query, variables = {}) {
  const res = await fetch(BUFFER, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${claveBuffer}` },
    body: JSON.stringify({ query, variables }),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || json.errors) throw new Error(`Buffer ${res.status}: ${JSON.stringify(json.errors ?? json)}`);
  return json.data;
}

async function canalTikTok() {
  const fijo = envDeZshenv('BUFFER_TIKTOK_CHANNEL_ID');
  if (fijo) return fijo;
  const { account } = await gql('{ account { organizations { id } } }');
  for (const org of account.organizations) {
    const { channels } = await gql('query($o: OrganizationId!) { channels(input: { organizationId: $o }) { id service name isDisconnected } }', { o: org.id });
    const tk = channels.find(c => String(c.service).toLowerCase() === 'tiktok' && !c.isDisconnected);
    if (tk) { console.log(`Buffer · canal TikTok «${tk.name}» (${tk.id})`); return tk.id; }
  }
  throw new Error('Buffer: no hay ningún canal de TikTok conectado en la cuenta');
}

async function publicarBuffer() {
  const assets = meta.formato === 'reel'
    ? [{ video: { url: await subirPublico(meta.video), metadata: Number.isFinite(meta.portada_ms) ? { thumbnailOffset: meta.portada_ms } : {} } }]
    : await Promise.all(meta.slides.map(async s => ({ image: { url: await subirPublico(s) } })));
  const input = {
    text: caption, channelId: await canalTikTok(), schedulingType: 'automatic', mode: 'shareNow',
    needsApproval: false, assets, source: 'blucop-ig-engine',
    ...(meta.formato === 'reel' ? {} : { metadata: { tiktok: { title: titulo } } }),
  };
  const { createPost } = await gql(`mutation($i: CreatePostInput!) { createPost(input: $i) {
    ... on PostActionSuccess { post { id status } }
    ... on MutationError { message } } }`, { i: input });
  if (!createPost?.post) throw new Error(`Buffer rechazó ${nombre}: ${createPost?.message ?? JSON.stringify(createPost)}`);
  const id = createPost.post.id;
  // El plan Free da 3.000 peticiones cada 30 días: se pregunta cada 30 s (20 veces como mucho).
  for (let i = 0; i < 20; i++) {
    await pausa(30000);
    const { post } = await gql('query($p: PostId!) { post(input: { id: $p }) { status externalLink error { message } } }', { p: id });
    if (post.status === 'sent') return { url: post.externalLink ?? null, buffer_id: id };
    if (post.status === 'error') throw new Error(`TikTok (vía Buffer) rechazó ${nombre}: ${post.error?.message ?? 'sin detalle'}`);
  }
  throw new Error(`Buffer: el post ${id} sigue sin publicarse tras 10 min (mirar en buffer.com)`);
}

// ── Vía 2: Upload-Post (multipart) ───────────────────────────────────────────
async function publicarUploadPost() {
  const form = new FormData();
  form.append('user', usuarioUP);
  form.append('platform[]', 'tiktok');
  form.append('privacy_level', 'PUBLIC_TO_EVERYONE');
  form.append('post_mode', 'DIRECT_POST');
  let endpoint;
  if (meta.formato === 'reel') {
    endpoint = '/api/upload';
    form.append('video', new Blob([readFileSync(path.join(carpeta, meta.video))], { type: 'video/mp4' }), meta.video);
    form.append('title', caption);
    // Portada: el mismo fotograma que en Instagram (la pregunta ya en pantalla).
    if (Number.isFinite(meta.portada_ms)) form.append('cover_timestamp', String(meta.portada_ms));
  } else {
    endpoint = '/api/upload_photos';
    for (const s of meta.slides) form.append('photos[]', new Blob([readFileSync(path.join(carpeta, s))], { type: 'image/jpeg' }), s);
    form.append('title', titulo);
    form.append('description', caption);
    form.append('auto_add_music', 'true');
  }
  const cabeceras = { Authorization: `Apikey ${claveUP}`, 'Idempotency-Key': `blucop-${nombre}` };
  const res = await fetch(UPLOAD_POST + endpoint, { method: 'POST', headers: cabeceras, body: form });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || json.success === false) throw new Error(`Upload-Post ${res.status}: ${JSON.stringify(json)}`);

  // Las subidas de más de 59 s pasan solas a segundo plano: entonces hay que preguntar.
  let resultado = json.results?.tiktok;
  if (!resultado && json.request_id) {
    for (let i = 0; i < 60 && !resultado; i++) {
      await pausa(10000);
      const r = await fetch(`${UPLOAD_POST}/api/uploadposts/status?request_id=${encodeURIComponent(json.request_id)}`,
        { headers: { Authorization: `Apikey ${claveUP}` } });
      const st = await r.json().catch(() => ({}));
      const tk = st.results?.tiktok ?? (Array.isArray(st.results) ? st.results.find(x => x.platform === 'tiktok') : null);
      if (tk && (tk.success !== undefined || tk.error)) resultado = tk;
    }
    if (!resultado) throw new Error(`Upload-Post: sin respuesta final para ${json.request_id} tras 10 min`);
  }
  if (!resultado?.success) throw new Error(`TikTok rechazó ${nombre}: ${JSON.stringify(resultado ?? json)}`);
  if (json.warnings?.length) console.log(`Avisos de Upload-Post: ${JSON.stringify(json.warnings)}`);
  return { url: resultado.url ?? null };
}

// ── Envío ────────────────────────────────────────────────────────────────────
validar();
if (ENSAYO) {
  console.log(`ENSAYO ✓ vía ${via}\n── título ──\n${titulo}\n── texto ──\n${caption}`);
  process.exit(0);
}
const r = via === 'buffer' ? await publicarBuffer() : await publicarUploadPost();
await anotar(r);
console.log(`TIKTOK ✓ ${nombre} (${via})${r.url ? ` → ${r.url}` : ''}`);
