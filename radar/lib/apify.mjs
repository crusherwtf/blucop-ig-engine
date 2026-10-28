// Cliente mínimo de Apify (solo fetch, sin dependencias). Lo usa radar/explorar.mjs.
// Camino rápido: run-sync-get-dataset-items. Si responde 408 o se agota el tiempo, se
// lanza un run asíncrono y se sondea cada 10 s hasta SUCCEEDED (máx. 8 min).
import { envDeZshenv } from '../../lib/util.mjs';

const API = 'https://api.apify.com/v2';
const ESPERA_SONDEO_MS = 10_000;
const MAX_ASINCRONO_MS = 8 * 60_000;

export function tokenApify() {
  return envDeZshenv('APIFY_TOKEN');
}

const dormir = ms => new Promise(r => setTimeout(r, ms));
const idActor = a => String(a).replace('/', '~'); // la API quiere `usuario~actor`

async function json(res, contexto) {
  if (!res.ok) throw new Error(`Apify ${contexto} ${res.status}: ${(await res.text()).slice(0, 300)}`);
  return res.json();
}

// Run asíncrono + sondeo + lectura del dataset.
async function ejecutarAsincrono(actor, input, token) {
  const inicio = await json(await fetch(`${API}/acts/${actor}/runs?token=${token}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(input),
  }), 'runs');
  const runId = inicio.data.id;
  const limite = Date.now() + MAX_ASINCRONO_MS;
  let run = inicio.data;
  while (!['SUCCEEDED', 'FAILED', 'ABORTED', 'TIMED-OUT'].includes(run.status)) {
    if (Date.now() > limite) throw new Error(`Apify: el run ${runId} no terminó en ${MAX_ASINCRONO_MS / 60000} min`);
    await dormir(ESPERA_SONDEO_MS);
    run = (await json(await fetch(`${API}/actor-runs/${runId}?token=${token}`), 'actor-runs')).data;
  }
  if (run.status !== 'SUCCEEDED') throw new Error(`Apify: el run ${runId} acabó en ${run.status}`);
  const items = await json(await fetch(`${API}/datasets/${run.defaultDatasetId}/items?token=${token}&clean=true&format=json`), 'datasets');
  return items;
}

// Devuelve la lista de ítems del dataset. Lanza si no hay token o falla todo.
export async function ejecutarActor(actorId, input, { timeoutMs = 300_000 } = {}) {
  const token = tokenApify();
  if (!token) throw new Error('Falta APIFY_TOKEN');
  const actor = idActor(actorId);
  const segundos = Math.max(30, Math.round(timeoutMs / 1000));
  let items;
  try {
    const res = await fetch(`${API}/acts/${actor}/run-sync-get-dataset-items?token=${token}&timeout=${segundos}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(input),
      signal: AbortSignal.timeout(timeoutMs + 15_000),
    });
    if (res.status === 408) {
      console.log(`  apify ${actor}: 408 en modo síncrono, paso a run asíncrono`);
      items = await ejecutarAsincrono(actor, input, token);
    } else {
      items = await json(res, 'run-sync');
    }
  } catch (e) {
    // Timeout local o corte de red en el modo síncrono: el run puede seguir vivo, pero lo
    // más simple y seguro es relanzar en asíncrono (cuesta como mucho un run extra).
    if (e.name === 'TimeoutError' || e.name === 'AbortError' || /fetch failed/i.test(e.message)) {
      console.log(`  apify ${actor}: ${e.name === 'TimeoutError' ? 'tiempo agotado' : 'corte de red'} en síncrono, paso a run asíncrono`);
      items = await ejecutarAsincrono(actor, input, token);
    } else {
      throw e;
    }
  }
  if (!Array.isArray(items)) items = [];
  console.log(`  apify ${actor}: ${items.length} resultado(s)`); // el coste va por resultado
  return items;
}
