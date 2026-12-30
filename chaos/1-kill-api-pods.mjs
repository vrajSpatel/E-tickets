// Deletes a random API pod every 30 seconds while tickets are being sold.
//   node chaos/1-kill-api-pods.mjs [minutes, default 10]
import { apiPods, kube, log, readyReplicas, report, sleep, startLoad, waitUntil } from './lib.mjs';

const minutes = Number(process.argv[2] ?? 10);
const load = await startLoad({ seconds: minutes * 60 });

const recoveries = [];
for (let kill = 0; kill < minutes * 2 - 1; kill++) {
  await sleep(kill === 0 ? 10_000 : 30_000 - recoveries.at(-1) * 1000);
  const pods = apiPods();
  const pod = pods[Math.floor(Math.random() * pods.length)].metadata.name;
  const wanted = readyReplicas();
  kube('delete', 'pod', pod, '--wait=false');
  // First wait for the count to drop, then for the replacement to be ready
  await waitUntil(() => readyReplicas() < wanted, 10).catch(() => {});
  recoveries.push(await waitUntil(() => readyReplicas() >= wanted, 29));
  log(`killed ${pod}, replacement ready after ${recoveries.at(-1).toFixed(1)}s`);
}

const average = recoveries.reduce((sum, value) => sum + value, 0) / recoveries.length;
report(await load.finish(), {
  podsKilled: recoveries.length,
  averageRecoverySeconds: average,
  slowestRecoverySeconds: Math.max(...recoveries),
});
