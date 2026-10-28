// Borrador de una duda NUEVA para «La duda del opositor» (dudas.json), máx. 1 por día y solo con IA.
// Flujo: si un tema `duda_legal` está caliente y dudas.json no lo cubre, la IA propone
// {pregunta, ley_id, articulo_num}; el literal sale de `ley_articulos`; la IA redacta
// explicación/cita/subrayado SOLO desde ese literal (y el código verifica que cita y subrayado son
// subcadenas); `validar-dudas.mjs` valida una COPIA temporal; solo si pasa se escribe dudas.json.
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import { RAIZ, sql } from '../../lib/util.mjs';
import { sinTildes, tokens } from './comun.mjs';
import * as ia from './ia.mjs';

const raiz = t => t.slice(0, 5);

export async function borradorDuda({ patrones, fecha, ficheroDudas = path.join(RAIZ, 'dudas.json'), escribir = true, log = console.log }) {
  const pesoTema = Object.fromEntries((patrones.patrones?.temas ?? []).map(t => [t.tema, t.peso]));
  const top = Object.entries(pesoTema).filter(([t]) => t !== 'otro').sort((a, b) => b[1] - a[1]).slice(0, 3).map(([t]) => t);
  if ((pesoTema.duda_legal ?? 0) < 0.08 && !top.includes('duda_legal')) return null;   // no está caliente
  const banco = JSON.parse(readFileSync(ficheroDudas, 'utf8'));
  if (banco.some(d => d.radar === fecha)) return null;                                   // ya hay uno de este día

  const piezas = (patrones.ganadoras ?? []).filter(g => g.clasificacion?.tema === 'duda_legal').slice(0, 3);
  const bancoRaices = banco.map(d => new Set(tokens(d.pregunta).map(raiz)));
  const sinCubrir = piezas.filter(g => {
    const rs = [...new Set(tokens(`${g.texto} ${g.clasificacion?.gancho_texto ?? ''}`).map(raiz))];
    return rs.length && !bancoRaices.some(set => rs.filter(r => set.has(r)).length / rs.length >= 0.5);
  });
  if (!sinCubrir.length) { log('  borrador: lo caliente de dudas ya está cubierto en dudas.json'); return null; }

  const leyes = [...new Map(banco.map(d => [d.ley_id, { ley_id: d.ley_id, ejemplo: d.ley_larga }])).values()];
  const prop = await ia.proponerDuda({
    temas_calientes: sinCubrir.map(g => g.clasificacion?.gancho_texto || g.texto),
    dudas_existentes: banco.map(d => d.pregunta), leyes_permitidas: leyes,
  });
  if (!prop) { log('  borrador: la IA no propuso ninguna duda válida'); return null; }
  const esc = s => String(s).replace(/'/g, "''");
  const filas = await sql(`select contenido from ley_articulos where ley_id = '${esc(prop.ley_id)}' and articulo_num = '${esc(prop.articulo_num)}' limit 1`);
  if (!filas[0]?.contenido) { log(`  borrador: ${prop.ley_id} art. ${prop.articulo_num} no existe en ley_articulos`); return null; }

  const molde = banco.find(d => d.ley_id === prop.ley_id);   // referencia / ley_larga / bloque salen de una duda de la misma ley
  const siguiente = Math.max(...banco.map(d => Number(/^d(\d+)-/.exec(d.id)?.[1] ?? 0))) + 1;
  const slug = sinTildes(prop.pregunta).replace(/[^a-z0-9]+/g, '-').split('-').filter(w => w.length > 2).slice(0, 5).join('-');
  const dir = mkdtempSync(path.join(os.tmpdir(), 'radar-dudas-'));
  let aviso = '';
  for (let intento = 0; intento < 2; intento++) {
    const red = await ia.redactarDuda({ pregunta: prop.pregunta, ley_id: prop.ley_id, articulo_num: prop.articulo_num, contenido_literal: filas[0].contenido, aviso });
    if (!red) { log(`  borrador: la IA no dio una cita literal (intento ${intento + 1})`); aviso = 'la cita y el subrayado deben ser subcadenas literales del artículo'; continue; }
    const duda = {
      id: `d${String(siguiente).padStart(2, '0')}-${slug}`, pregunta: prop.pregunta, veredicto: red.veredicto, explicacion: red.explicacion,
      cita: red.cita, subrayado: red.subrayado, ley_id: prop.ley_id, articulo_num: prop.articulo_num,
      referencia: molde.referencia.replace(/^Art\. \S+/, `Art. ${prop.articulo_num}`),
      ley_larga: molde.ley_larga.replace(/^Art[ií]culo \S+/, `Artículo ${prop.articulo_num}`),
      bloque: molde.bloque, radar: fecha,   // `radar`: marca de origen y tope de 1 al día
    };
    const tmp = path.join(dir, 'dudas.json');
    const nuevoBanco = JSON.stringify([...banco, duda], null, 1) + '\n';
    writeFileSync(tmp, nuevoBanco);
    const r = spawnSync('node', ['validar-dudas.mjs', tmp], { cwd: RAIZ, encoding: 'utf8' });
    if (r.status === 0) {
      if (escribir) writeFileSync(ficheroDudas, nuevoBanco);
      log(`  borrador: nueva duda ${duda.id} ${escribir ? 'añadida a dudas.json' : '(validada, NO escrita)'}: ${duda.pregunta}`);
      return duda;
    }
    aviso = (r.stdout + r.stderr).split('\n').filter(l => l.startsWith('✗')).join(' | ').slice(0, 400) || 'validar-dudas.mjs falló';
    log(`  borrador: validar-dudas rechazó el intento ${intento + 1}: ${aviso}`);
  }
  return null;
}
