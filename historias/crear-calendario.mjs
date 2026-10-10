// Genera historias/calendario.json: una historia en vídeo por día, del 2026-10-11 al
// 2026-12-31 (82 días). Determinista: ejecutarlo dos veces da el mismo fichero.
//   node historias/crear-calendario.mjs
// El ritmo semanal y los especiales viven en ./ritmo.mjs.
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { entradaPorDefecto } from './ritmo.mjs';

const INICIO = '2026-10-11';
const FIN = '2026-12-31';

const calendario = [];
for (let d = Date.parse(INICIO + 'T12:00:00Z'); d <= Date.parse(FIN + 'T12:00:00Z'); d += 86400000) {
  calendario.push(entradaPorDefecto(new Date(d).toISOString().slice(0, 10)));
}

const destino = path.join(path.dirname(fileURLToPath(import.meta.url)), 'calendario.json');
writeFileSync(destino, JSON.stringify(calendario, null, 2) + '\n');
console.log(`calendario.json: ${calendario.length} días (${INICIO} → ${FIN})`);
