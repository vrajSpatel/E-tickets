// Releases an image tag that doesn't exist, then rolls back with git revert.
// Uses a git server inside the cluster, so the broken commit never reaches GitHub.
//   node chaos/4-bad-release.mjs
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { kube, kubectl, log, readyReplicas, report, startLoad, sleep, waitUntil } from './lib.mjs';
import { currentRepo, pushFix, startGitServer, useRepo } from './local-git.mjs';

const originalRepo = currentRepo();
const server = await startGitServer();
useRepo(server.clusterUrl);

const folder = mkdtempSync(path.join(tmpdir(), 'chaos-'));
const git = (...args) =>
  execFileSync(
    'git',
    ['-C', folder, ...pushFix, '-c', 'user.name=chaos', '-c', 'user.email=chaos@localhost', ...args],
    { encoding: 'utf8', stdio: 'pipe' },
  ).trim();
const syncedTo = () =>
  kubectl('-n', 'argocd', 'get', 'app', 'e-tickets', '-o', 'jsonpath={.status.sync.revision} {.status.sync.status} {.status.health.status}');

try {
  git('clone', '-q', server.localUrl, '.');
  await waitUntil(() => syncedTo() === `${git('rev-parse', 'HEAD')} Synced Healthy`);

  const load = await startLoad({ seconds: 150 });
  await sleep(10_000);

  const values = path.join(folder, 'gitops/values.yaml');
  writeFileSync(values, readFileSync(values, 'utf8').replace(/tag: .+/, 'tag: does-not-exist')); // the first tag is the API's
  git('commit', '-qam', 'release a broken image');
  git('push', '-q');
  log('pushed a release with a missing image');

  await waitUntil(() => /ImagePullBackOff|ErrImagePull/.test(kube('get', 'pods', '-l', 'app=api')));
  log('the new pod cannot start (ImagePullBackOff)');
  let lowestReady = readyReplicas();
  for (let i = 0; i < 30; i++) {
    await sleep(1000);
    lowestReady = Math.min(lowestReady, readyReplicas());
  }
  log(`after 30s the old version is still serving, never fewer than ${lowestReady} pods ready`);

  git('revert', '--no-edit', 'HEAD');
  git('push', '-q');
  const fixed = git('rev-parse', 'HEAD');
  const rollbackSeconds = await waitUntil(() => syncedTo() === `${fixed} Synced Healthy`);
  log(`git revert applied after ${rollbackSeconds.toFixed(1)}s`);

  report(await load.finish(), { lowestReadyPods: lowestReady, rollbackSeconds });
} finally {
  useRepo(originalRepo);
  server.stop();
  rmSync(folder, { recursive: true, force: true });
}
