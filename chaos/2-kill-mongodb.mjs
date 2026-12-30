// Deletes the only MongoDB pod while tickets are being sold.
//   node chaos/2-kill-mongodb.mjs
import { kube, log, report, secondsUntilHealthy, sleep, startLoad, waitUntil } from './lib.mjs';

const mongoReady = () => kube('get', 'sts', 'mongo', '-o', 'jsonpath={.status.readyReplicas}') === '1';

const load = await startLoad({ seconds: 90 });
await sleep(20_000);

const brokenAt = Date.now();
kube('delete', 'pod', 'mongo-0', '--wait=false');
log('deleted mongo-0');
await waitUntil(() => !mongoReady());
await waitUntil(mongoReady);
const mongoBackSeconds = (Date.now() - brokenAt) / 1000;
log(`MongoDB ready again after ${mongoBackSeconds.toFixed(1)}s`);

const result = await load.finish();
report(result, { mongoBackSeconds, purchasesHealthyAfterSeconds: secondsUntilHealthy(result.failures, brokenAt) });
