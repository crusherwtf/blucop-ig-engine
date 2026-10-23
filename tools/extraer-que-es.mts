// Saca el banco de la serie «¿SABRÍAS DECIR QUÉ…?» (reel_que_es) del Laboratorio de la web.
// Todo el contenido (y las ilustraciones) ya existe y está verificado allí: armas (Reglamento
// de Armas, literales cotejados con el BOE), malware (temario TEC-T41) y autores (temario SOC).
// Las imágenes se sirven desde blucop.es, así que el runner de la nube no necesita la web.
//
//   cd ~/Projects/blucop && npx -y tsx ../blucop-growth/ig-engine/tools/extraer-que-es.mts
//
// Escribe ig-engine/que-es.json. Volver a ejecutarlo cuando el Laboratorio crezca: los ids son
// estables, así que lo ya publicado (estado.usados_que_es) no se repite.
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CATEGORIAS, ARMAS_PARA_CLASIFICAR, REGLAMENTO } from '../../../blucop/src/content/laboratorio/armas';
import { BICHOS } from '../../../blucop/src/content/laboratorio/ciber/vitrina';
import { CUADROS } from '../../../blucop/src/content/laboratorio/autores/index';
import { TEXTOS } from '../../../blucop/src/content/laboratorio/autores/textos';

const WEB = 'https://blucop.es/laboratorio';
const SALIDA = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'que-es.json');

// Barajado determinista (mismo banco en cada ejecución) para que la correcta no caiga siempre en la A.
let semilla = 7;
const rnd = () => ((semilla = (semilla * 9301 + 49297) % 233280) / 233280);
const conCorrecta = (correcta: string, otras: string[]) => {
  const ops = [correcta, ...otras.slice(0, 2)].sort(() => rnd() - 0.5);
  return { opciones: ops, correcta: ops.indexOf(correcta) };
};
// Primera frase (o dos) hasta ~220 caracteres: la revelación tiene que leerse en 4 s.
const corta = (s: string, max = 220) => {
  const frases = s.match(/[^.!?]+[.!?]+/g) ?? [s];
  let out = '';
  for (const f of frases) { if ((out + f).trim().length > max) break; out += f; }
  return (out || s.slice(0, max)).trim();
};

// ── Armas: «¿Qué categoría es?» (Tema 42) ───────────────────────────────────
const catDe = (sub: string) => CATEGORIAS.find(c => c.sub.some(s => s.id === sub))!;
// Distractores: las categorías que el alumno mezcla con esa (las vecinas en número).
const vecinas = (n: number) => CATEGORIAS.map(c => c.num).filter(x => x !== n).sort((a, b) => Math.abs(a - n) - Math.abs(b - n) || a - b);
const etqCat = (n: number) => { const c = CATEGORIAS.find(x => x.num === n)!; return `${c.etiqueta} · ${c.nombre}`; };
const armas = ARMAS_PARA_CLASIFICAR.map(a => {
  const cat = catDe(a.sub);
  const sub = cat.sub.find(s => s.id === a.sub)!;
  return {
    id: `armas-${a.id}`, serie: 'armas', imagen: `${WEB}/armas/${a.id}.webp`,
    kicker: 'TEMA 42 · ARMAS', pregunta: '¿Qué categoría de arma es?', pista: `${a.nombre}. ${a.detalle}.`,
    ...conCorrecta(etqCat(cat.num), vecinas(cat.num).slice(0, 2).map(etqCat)),
    revelacion: `Categoría ${sub.etiqueta}: «${sub.literal.replace(/\s+;/g, ';')}»`,
    fuente: `Art. 3 · ${REGLAMENTO}`,
    titular: `¿Qué categoría es: ${a.nombre.toLowerCase()}?`,
  };
});

// ── Malware: «¿Qué malware es?» (Tema 41) ─────────────────────────────────────
const nombreBicho = (id: string) => { const b = BICHOS.find(x => x.id === id)!; return b.ingles && b.ingles.toLowerCase() !== b.nombre.toLowerCase() ? `${b.nombre} (${b.ingles})` : b.nombre; };
const ciber = BICHOS.map(b => ({
  id: `ciber-${b.id}`, serie: 'ciber', imagen: `${WEB}/ciber/${b.id}.webp`,
  kicker: 'TEMA 41 · CIBERDELINCUENCIA', pregunta: '¿Qué malware es?', pista: `${b.propagacion.chip}. ${b.finalidad}`,
  ...conCorrecta(nombreBicho(b.id), b.parecidos.map(nombreBicho)),
  revelacion: corta(b.rasgo),
  fuente: 'Tema 41 · El software malicioso',
  titular: '¿Sabrías decir qué malware es?',
}));

// ── Autores: «¿Quién lo dijo?» (temas 28-35) ──────────────────────────────────
const autores = CUADROS.filter(c => TEXTOS[c.id]).map(c => {
  const deSala = CUADROS.filter(x => x.sala === c.sala && x.autorId !== c.autorId);
  const confunde = (c.confundeCon ?? []).map(id => CUADROS.find(x => x.id === id)).filter(x => x && x.autorId !== c.autorId);
  const otros = [...new Set([...confunde, ...deSala].map(x => x!.autor))];
  const t = TEXTOS[c.id];
  return {
    id: `autores-${c.id}`, serie: 'autores', imagen: `${WEB}/autores/${c.id}.webp`,
    kicker: `TEMA ${c.tema} · SOCIALES`, pregunta: '¿De quién es esta idea?', pista: c.titulo,
    ...conCorrecta(c.autor, otros),
    revelacion: corta(t.resumen),
    fuente: c.obra ? `${c.autor} · ${c.obra}` : `Tema ${c.tema}`,
    titular: `¿De quién es «${c.titulo.replace(/[«»]/g, '')}»?`,
  };
}).filter(x => x.opciones.length === 3);

// Orden de publicación: armas y malware primero alternando (son las que más enganchan), y los
// autores intercalados uno de cada tres; cuando se acaban armas y malware, solo autores.
const banco: object[] = [];
const colas = [armas, ciber];
let i = 0;
while (colas.some(c => c.length) || autores.length) {
  const c = colas[i % 2];
  if (c.length) banco.push(c.shift()!);
  if (i % 2 === 1 && autores.length) banco.push(autores.shift()!);
  if (!colas.some(c => c.length)) { banco.push(...autores.splice(0)); break; }
  i++;
}
writeFileSync(SALIDA, JSON.stringify(banco, null, 1));
console.log(`que-es.json: ${banco.length} piezas (armas ${ARMAS_PARA_CLASIFICAR.length}, malware ${BICHOS.length}, autores ${banco.length - ARMAS_PARA_CLASIFICAR.length - BICHOS.length})`);
