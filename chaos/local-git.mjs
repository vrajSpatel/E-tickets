// Runs a git server in the cluster with your latest commit on it.
// Run directly, it also points Argo CD at that server, to try a commit without pushing it.
import { execFileSync, spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { kubectl } from './lib.mjs';

const folder = path.dirname(fileURLToPath(import.meta.url));
const clusterUrl = 'git://git.argocd.svc/e-tickets.git';

// Without this, Git for Windows hangs when it pushes to a git:// address
export const pushFix = ['-c', 'sendpack.sideband=false'];

export const currentRepo = () =>
  kubectl('-n', 'argocd', 'get', 'app', 'e-tickets', '-o', 'jsonpath={.spec.source.repoURL}');

export function useRepo(repoURL) {
  const patch = JSON.stringify({ spec: { source: { repoURL } } });
  kubectl('-n', 'argocd', 'patch', 'app', 'e-tickets', '--type', 'merge', '-p', patch);
}

export async function startGitServer() {
  kubectl('apply', '-f', path.join(folder, 'git-server.yaml'));
  kubectl('-n', 'argocd', 'rollout', 'status', 'deploy/git', '--timeout=120s');

  const forward = spawn('kubectl', ['--context', 'kind-chaos-day', '-n', 'argocd', 'port-forward', 'svc/git', ':9418']);
  const port = await new Promise((resolve, reject) => {
    forward.stdout.once('data', (chunk) => resolve(String(chunk).match(/:(\d+) ->/)[1]));
    forward.on('exit', () => reject(new Error('could not reach the git server')));
  });
  const localUrl = `git://127.0.0.1:${port}/e-tickets.git`;
  execFileSync('git', ['-C', folder, ...pushFix, 'push', '-qf', localUrl, 'HEAD:refs/heads/main']);
  return { clusterUrl, localUrl, stop: () => forward.kill() };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const server = await startGitServer();
  useRepo(server.clusterUrl);
  server.stop();
}
