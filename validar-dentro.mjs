// Valida dentro.json («La policía por dentro») contra el texto LITERAL de ley_articulos en Supabase
// y comprueba que cada pieza tiene su ilustración en marca/policia-dentro/<id>.webp.
//   node validar-dentro.mjs [fichero.json]   (por defecto dentro.json)
import { readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { RAIZ, sql } from './lib/util.mjs';

const fichero = process.argv[2] ?? path.join(RAIZ, 'dentro.json');
const banco = JSON.parse(readFileSync(fichero, 'utf8'));
const norm = s => s.replace(/\s+/g, ' ').trim();
const esc = s => s.replace(/'/g, "''");

const pares = [...new Set(banco.map(c => `('${esc(c.ley_id)}','${esc(c.articulo_num)}')`))];
const filas = await sql(`select ley_id, articulo_num, contenido from ley_articulos where (ley_id, articulo_num) in (${pares.join(',')})`);
const texto = new Map(filas.map(f => [`${f.ley_id}#${f.articulo_num}`, norm(f.contenido)]));

let errores = 0; const ids = new Set();
for (const c of banco) {
  const mal = m => { errores++; console.log(`✗ ${c.id ?? '?'}: ${m}`); };
  for (const k of ['id', 'unidad', 'gancho', 'explicacion', 'cita', 'subrayado', 'ley_id', 'articulo_num', 'referencia', 'ley_larga'])
    if (!c[k] || typeof c[k] !== 'string') mal(`falta ${k}`);
  if (ids.has(c.id)) mal('id repetido'); ids.add(c.id);
  if (!existsSync(path.join(RAIZ, 'marca', 'policia-dentro', `${c.id}.webp`))) mal('falta la ilustración (tools/policia-dentro/generar.sh)');
  if (!Array.isArray(c.datos) || c.datos.length !== 3 || c.datos.some(d => d.length < 8 || d.length > 62)) mal('datos: 3 frases de 8-62 caracteres');
  const t = texto.get(`${c.ley_id}#${c.articulo_num}`);
  if (!t) { mal(`no existe ${c.ley_id} art. ${c.articulo_num} en ley_articulos`); continue; }
  for (const trozo of c.cita.split('…').map(norm).filter(Boolean))
    if (!t.includes(trozo)) mal(`trozo no literal: «${trozo}»`);
  if (!c.cita.includes(c.subrayado)) mal('el subrayado no está en la cita');
  if (!/^¿.*\?$/.test(c.gancho) || c.gancho.length > 60) mal('gancho: entre ¿? y como mucho 60 caracteres');
  if (c.unidad.length > 34) mal(`unidad de ${c.unidad.length} caracteres (máx. 34)`);
  if (c.explicacion.length < 140 || c.explicacion.length > 330) mal(`explicación de ${c.explicacion.length} caracteres (140-330)`);
  if (/\b(art[íi]culo|art\.|orden ministerial|apartado)|\d+\/\d{4}/i.test(c.explicacion) || /\b(LO|INT|CE|RD)\b/.test(c.explicacion))
    mal('la explicación se lee en voz: sin normas ni números');
}
console.log(errores ? `\n${errores} errores` : `OK: ${banco.length} piezas literales con ilustración`);
process.exit(errores ? 1 : 0);
