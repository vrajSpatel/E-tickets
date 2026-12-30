// Sends a sudden traffic spike and watches the autoscaler add pods.
//   node chaos/5-traffic-spike.mjs
import { kube, log, readyReplicas, report, sleep, startLoad } from './lib.mjs';

const wantedReplicas = () => Number(kube('get', 'hpa', 'api', '-o', 'jsonpath={.status.desiredReplicas}'));

const seconds = 150;
const before = readyReplicas();
const load = await startLoad({ rate: 15, spike: 90, seconds });
const spikeAt = Date.now() + 20_000;

let last = before;
let firstNewPodSeconds = null;
while (Date.now() < spikeAt + (seconds - 25) * 1000) {
  const ready = readyReplicas();
  if (ready !== last) {
    log(`${ready} API pods ready, autoscaler wants ${wantedReplicas()}`);
    if (ready > before) firstNewPodSeconds ??= (Date.now() - spikeAt) / 1000;
    last = ready;
  }
  await sleep(1000);
}

report(await load.finish(), { podsBefore: before, podsAfter: last, firstNewPodSeconds });
