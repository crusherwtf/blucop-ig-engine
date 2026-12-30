// Guarda un token nuevo de Instagram cuando Meta ha anulado el anterior (error 190).
// Lo pide sin mostrarlo, comprueba que es de @blucop_app y SOLO ENTONCES lo guarda en la
// base (vale para el Mac y para GitHub) y en ~/.blucop-ig-token.json.
//   node guardar-token-instagram.mjs
import { guardarToken } from './lib/util.mjs';

const CUENTA = 'blucop_app';

function pedir() {
  return new Promise((listo) => {
    const e = process.stdin;
    if (!e.isTTY) { console.error('Ábrelo en una ventana de Terminal.'); process.exit(1); }
    console.log('Pega el token de Instagram y pulsa Intro (no se verá al pegarlo):');
    let t = '';
    e.setRawMode(true); e.resume(); e.setEncoding('utf8');
    const leer = (trozo) => {
      for (const c of trozo.replace(/\x1b\[20[01]~/g, '')) {
        if (c === '\x03') { e.setRawMode(false); process.exit(1); }
        if (c === '\r' || c === '\n') { e.off('data', leer); e.setRawMode(false); e.pause(); return listo(t.replace(/\s/g, '')); }
        t = c === '\x7f' ? t.slice(0, -1) : t + c;
      }
    };
    e.on('data', leer);
  });
}

const token = await pedir();
if (!token) { console.log('✗ No has pegado nada.'); process.exit(1); }
const pedirApi = async (ruta) =>
  (await fetch(`https://graph.instagram.com/v23.0${ruta}${ruta.includes('?') ? '&' : '?'}access_token=${encodeURIComponent(token)}`)).json();

const yo = await pedirApi('/me?fields=user_id,username');
if (yo.error) { console.log(`✗ Instagram no acepta ese token (código ${yo.error.code}). Cópialo entero y vuelve a probar.`); process.exit(1); }
if (yo.username !== CUENTA) { console.log(`✗ Ese token es de @${yo.username}, no de @${CUENTA}. No guardo nada.`); process.exit(1); }
const cupo = await pedirApi(`/${yo.user_id}/content_publishing_limit`);
if (cupo.error) { console.log('✗ El token vale, pero no tiene permiso para publicar. Genéralo otra vez aceptando todos los permisos.'); process.exit(1); }

await guardarToken(token, 60 * 86400);
console.log(`✓ Guardado. @${CUENTA} puede volver a publicar.`);
process.exit(0);
