// Publicación PUNTUAL de aviso (imagen única), fuera del calendario.
//   node generar-aviso.mjs && node publicar.mjs cola/aviso-AAAA-MM-DD
// La carpeta NO empieza por la fecha a propósito: el candado de mediodía cuenta
// como "ya publicado hoy" todo lo que empiece por la fecha, y un aviso no debe
// quitarle el sitio al post del día.
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';
import { RAIZ, hoyMadrid, asegurarDir } from './lib/util.mjs';
import * as T from './plantillas.mjs';

const fecha = hoyMadrid();
const dir = path.join(RAIZ, 'cola', `aviso-${fecha}`);
asegurarDir(dir);

const html = T.slideAviso({
  insignia: '✅ Incidencia resuelta',
  titulo: 'Si no pudiste <span class="azul">crear tu cuenta</span>, ya puedes',
  texto: 'Estos últimos días el registro de cuentas nuevas daba error. Ya está arreglado y funciona con normalidad.',
  puntos: [
    ['🔁', 'Vuelve a intentarlo:', 'con Google, Apple o email, en la app o en blucop.es'],
    ['🎁', 'Tu mes Premium de Fundador', 'se activa igual al registrarte'],
    ['💬', '¿Te sigue fallando?', 'Escríbenos por DM y lo miramos'],
  ],
  pieTexto: '@blucop_app · <strong>Perdona las molestias</strong>',
});

const navegador = await chromium.launch();
const pagina = await navegador.newPage({ viewport: { width: 1080, height: 1350 } });
await pagina.setContent(html, { waitUntil: 'networkidle' });
await pagina.screenshot({ path: path.join(dir, '1-aviso.jpg'), type: 'jpeg', quality: 92 });
await navegador.close();

const caption = [
  '✅ Registro arreglado: ya puedes crear tu cuenta.',
  'Estos últimos días, al registrarte en BluCop salía un error y no se creaba la cuenta. Era un fallo nuestro y ya está solucionado.',
  '🔁 Si lo intentaste y no pudiste, vuelve a probar ahora: en la app o en blucop.es, con Google, Apple o email.\n🎁 El mes de Premium de Fundador se activa igual al registrarte.',
  '💬 Si te sigue dando problemas, escríbenos por DM y lo resolvemos.\n\nPerdona las molestias 💙',
  '#policianacional #oposicionespolicia #escalabasica #opositores',
].join('\n\n');

writeFileSync(path.join(dir, 'meta.json'), JSON.stringify({
  fecha, tipo: 'aviso', formato: 'imagen', slides: ['1-aviso.jpg'], caption,
}, null, 2));
writeFileSync(path.join(dir, 'caption.txt'), caption);
console.log(`OK: ${dir}`);
