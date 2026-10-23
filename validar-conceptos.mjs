// Valida conceptos.json contra el texto LITERAL de ley_articulos (BOE) en Supabase.
//   node validar-conceptos.mjs [fichero.json]   (por defecto conceptos.json)
// Cada trozo de la cita (separados por «…») tiene que estar tal cual en el artículo; el
// subrayado, dentro de la cita; y las longitudes, dentro de lo que cabe en la tarjeta.
import { readFileSync } from 'node:fs';
import { sql } from './lib/util.mjs';

const fichero = process.argv[2] ?? new URL('./conceptos.json', import.meta.url).pathname;
const banco = JSON.parse(readFileSync(fichero, 'utf8'));
const norm = s => s.replace(/\s+/g, ' ').trim();
const esc = s => s.replace(/'/g, "''");

const pares = [...new Set(banco.map(c => `('${esc(c.ley_id)}','${esc(c.articulo_num)}')`))];
const filas = await sql(`select ley_id, articulo_num, contenido from ley_articulos where (ley_id, articulo_num) in (${pares.join(',')})`);
const texto = new Map(filas.map(f => [`${f.ley_id}#${f.articulo_num}`, norm(f.contenido)]));

let errores = 0; const ids = new Set(); const arts = new Set();
for (const c of banco) {
  const mal = m => { errores++; console.log(`✗ ${c.id ?? '?'}: ${m}`); };
  for (const k of ['id', 'titular', 'cita', 'subrayado', 'ley_id', 'articulo_num', 'referencia', 'ley_larga', 'contexto', 'pregunta', 'bloque'])
    if (!c[k] || typeof c[k] !== 'string') mal(`falta ${k}`);
  if (ids.has(c.id)) mal('id repetido'); ids.add(c.id);
  const clave = `${c.ley_id}#${c.articulo_num}`;
  if (arts.has(clave)) mal(`artículo repetido ${clave}`); arts.add(clave);
  const t = texto.get(clave);
  if (!t) { mal(`no existe ${clave} en ley_articulos`); continue; }
  for (const trozo of c.cita.split('…').map(norm).filter(Boolean))
    if (!t.includes(trozo)) mal(`trozo no literal: «${trozo}»`);
  if (!c.cita.includes(c.subrayado)) mal('el subrayado no está en la cita');
  if (c.cita.length < 50 || c.cita.length > 230) mal(`cita de ${c.cita.length} caracteres (50-230)`);
  if (c.subrayado.length > 70) mal(`subrayado de ${c.subrayado.length} caracteres (máx. 70)`);
  if (c.titular.length > 45) mal(`titular de ${c.titular.length} caracteres (máx. 45)`);
  if (c.contexto.length > 280) mal(`contexto de ${c.contexto.length} caracteres (máx. 280)`);
}
console.log(errores ? `\n${errores} errores` : `OK: ${banco.length} conceptos literales`);
process.exit(errores ? 1 : 0);
