// Drains a worker node, as you would before patching it, while tickets are being sold.
// MongoDB's disk lives on one node and can't move in kind, so this drains the other worker.
//   node chaos/3-drain-node.mjs
import { apiPods, kube, kubectl, log, readyReplicas, report, secondsUntilHealthy, sleep, startLoad, waitUntil } from './lib.mjs';

const mongoNode = kube('get', 'pod', 'mongo-0', '-o', 'jsonpath={.spec.nodeName}');
const node = ['chaos-day-worker', 'chaos-day-worker2'].find((name) => name !== mongoNode);
const moving = apiPods().filter((pod) => pod.spec.nodeName === node).length;
const wanted = readyReplicas();

const load = await startLoad({ seconds: 90 });
await sleep(20_000);

try {
  const brokenAt = Date.now();
  log(`draining ${node} (${moving} API pods)`);
  kubectl('drain', node, '--ignore-daemonsets', '--delete-emptydir-data', '--timeout=60s');
  const drainSeconds = (Date.now() - brokenAt) / 1000;
  await waitUntil(() => readyReplicas() >= wanted);
  const allPodsBackSeconds = (Date.now() - brokenAt) / 1000;
  log(`node empty after ${drainSeconds.toFixed(1)}s, all API pods ready after ${allPodsBackSeconds.toFixed(1)}s`);

  const result = await load.finish();
  report(result, {
    podsMoved: moving,
    drainSeconds,
    allPodsBackSeconds,
    purchasesHealthyAfterSeconds: secondsUntilHealthy(result.failures, brokenAt),
  });
} finally {
  kubectl('uncordon', node);
}
