// Muestras de las plantillas v2. NO publica nada: deja los vídeos en muestras/v2/.
//   node muestras-v2.mjs            → todas
//   node muestras-v2.mjs sino s03   → una concreta del banco impacto.json (sino | ruleta + id)
import { readFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { RAIZ } from './lib/util.mjs';
import { capturarFotogramas, montarReel, audio } from './lib/reel.mjs';
import { reelSiNo, lineaDeTiempoSiNo, reelRuleta, lineaDeTiempoRuleta } from './plantillas-v2.mjs';

const DUDAS = JSON.parse(readFileSync(path.join(RAIZ, 'dudas.json'), 'utf8'));
const IMPACTO = JSON.parse(readFileSync(path.join(RAIZ, 'impacto.json'), 'utf8'));
const cual = process.argv[2], idPedido = process.argv[3];
const dirDe = (n) => { const d = path.join(RAIZ, 'muestras', 'v2', n); mkdirSync(d, { recursive: true }); return d; };
const MUSICA = { fichero: audio('musica-launch.mp3'), desde: 8.4, volumen: 0.22 };

const SONIDO_REV = (tl) => [{ fichero: audio('boom.mp3'), t: tl.tRev, volumen: 0.8 }, { fichero: audio('correct_answer.mp3'), t: tl.tRev + 0.05, volumen: 0.6 }];
async function sino(id = 's01') {
  const d = IMPACTO.sino.find(x => x.id.startsWith(id));
  const tl = lineaDeTiempoSiNo(), dir = dirDe(d.id);
  const frames = await capturarFotogramas(reelSiNo(d, tl), { duracion: tl.duracion, fps: 30, dir });
  montarReel({ dirFrames: frames, fps: 30, duracion: tl.duracion, salida: path.join(dir, 'reel.mp4'), musica: MUSICA, pistas: [
    { fichero: audio('boom.mp3'), t: 0, volumen: 0.6 },
    ...[0, 1, 2].map(i => ({ fichero: audio('tap.mp3'), t: tl.tCuenta + i * tl.paso, volumen: 0.9 })),
    ...SONIDO_REV(tl), { fichero: audio('pop.mp3'), t: tl.tRazon, volumen: 0.6 },
  ] });
}

async function ruleta(id = 'r05') {
  const r = IMPACTO.ruleta.find(x => x.id.startsWith(id));
  const tl = lineaDeTiempoRuleta(), dir = dirDe(r.id);
  const frames = await capturarFotogramas(reelRuleta(r, tl), { duracion: tl.duracion, fps: 30, dir });
  montarReel({ dirFrames: frames, fps: 30, duracion: tl.duracion, salida: path.join(dir, 'reel.mp4'), musica: MUSICA, pistas: [
    { fichero: audio('boom.mp3'), t: 0, volumen: 0.6 }, { fichero: audio('riser.mp3'), t: tl.tFreno - 0.4, volumen: 0.5, hasta: 2 }, ...SONIDO_REV(tl),
  ] });
}

const TODAS = { sino, ruleta };
await Promise.all(Object.entries(TODAS).filter(([n]) => !cual || n === cual).map(([, f]) => f(idPedido)));
console.log('Muestras en muestras/v2/');
process.exit(0);
