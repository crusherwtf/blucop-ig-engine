// Valida dudas.json contra el texto LITERAL de ley_articulos (BOE) en Supabase.
//   node validar-dudas.mjs [fichero.json]   (por defecto dudas.json)
// Además de la cita literal, vigila la regla de la voz: la explicación se lee en alto y no puede
// citar normas ni números de artículo (la referencia sale escrita en la tarjeta final).
import { readFileSync } from 'node:fs';
import { sql } from './lib/util.mjs';

const fichero = process.argv[2] ?? new URL('./dudas.json', import.meta.url).pathname;
const banco = JSON.parse(readFileSync(fichero, 'utf8'));
const norm = s => s.replace(/\s+/g, ' ').trim();
const esc = s => s.replace(/'/g, "''");

const pares = [...new Set(banco.map(c => `('${esc(c.ley_id)}','${esc(c.articulo_num)}')`))];
const filas = await sql(`select ley_id, articulo_num, contenido from ley_articulos where (ley_id, articulo_num) in (${pares.join(',')})`);
const texto = new Map(filas.map(f => [`${f.ley_id}#${f.articulo_num}`, norm(f.contenido)]));

let errores = 0; const ids = new Set();
for (const c of banco) {
  const mal = m => { errores++; console.log(`✗ ${c.id ?? '?'}: ${m}`); };
  for (const k of ['id', 'pregunta', 'veredicto', 'explicacion', 'cita', 'subrayado', 'ley_id', 'articulo_num', 'referencia', 'ley_larga', 'bloque'])
    if (!c[k] || typeof c[k] !== 'string') mal(`falta ${k}`);
  if (ids.has(c.id)) mal('id repetido'); ids.add(c.id);
  const t = texto.get(`${c.ley_id}#${c.articulo_num}`);
  if (!t) { mal(`no existe ${c.ley_id} art. ${c.articulo_num} en ley_articulos`); continue; }
  for (const trozo of c.cita.split('…').map(norm).filter(Boolean))
    if (!t.includes(trozo)) mal(`trozo no literal: «${trozo}»`);
  if (!c.cita.includes(c.subrayado)) mal('el subrayado no está en la cita');
  if (!/^¿.*\?$/.test(c.pregunta) || c.pregunta.length > 75) mal('pregunta: entre ¿? y como mucho 75 caracteres');
  if (c.veredicto.length > 16) mal(`veredicto de ${c.veredicto.length} caracteres (máx. 16)`);
  if (c.explicacion.length < 120 || c.explicacion.length > 330) mal(`explicación de ${c.explicacion.length} caracteres (120-330)`);
  if (/\b(art[íi]culo|art\.|ley org[áa]nica|apartado)|\d+\/\d{4}/i.test(c.explicacion) || /\b(LO|LECrim|CE|CP|RD)\b/.test(c.explicacion))
    mal('la explicación se lee en voz: sin normas ni números de artículo');
  if (c.cita.length < 40 || c.cita.length > 220) mal(`cita de ${c.cita.length} caracteres (40-220)`);
}
console.log(errores ? `\n${errores} errores` : `OK: ${banco.length} dudas literales`);
process.exit(errores ? 1 : 0);
