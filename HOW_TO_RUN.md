# How to run

There are two ways to run this project. Everything is free and runs on your own computer.

| | What you get | What you need |
| --- | --- | --- |
| **A. Just the app** | The ticketing website | Node.js 22.9+ and MongoDB |
| **B. Chaos Day** | The app on Kubernetes, with monitoring and the break-it-on-purpose experiments | Docker Desktop, and Node.js 22.9+ for the experiments |

## A. Just the app

Double-click `start.bat`. The first run installs the packages and adds demo data. Then open http://localhost:5173.

## B. Chaos Day

### 1. Install Docker Desktop (once)

1. Open PowerShell as administrator, run `wsl --install`, and restart the computer.
2. Install [Docker Desktop](https://www.docker.com/products/docker-desktop/) and keep "Use WSL 2" ticked.
3. Start Docker Desktop and wait until it says the engine is running.

Leave about 5 GB of memory free. Close other heavy apps and containers first: if Windows runs out of memory, the cluster fails to start or the results are slower than they should be.

### 2. Start it

Double-click `chaos-day.bat`. The first run downloads a few GB of images. When it finishes it prints these addresses:

| | Address | Login |
| --- | --- | --- |
| The app | http://localhost:8088 | "Use demo account" on the login page |
| Grafana (graphs) | http://localhost:3030/d/e-tickets | `admin` / `chaos-day` |
| Argo CD (deployments) | http://localhost:8089 | `admin`, the password is printed |
| Prometheus (raw metrics) | http://localhost:9095 | none |

It is safe to run again if something was interrupted.

### 3. Break it

Open Grafana, then run one of these in a terminal in the project folder:

```bash
node chaos/1-kill-api-pods.mjs      # delete a random API pod every 30 s for 10 minutes (add 1 for a 1-minute run)
node chaos/2-kill-mongodb.mjs       # delete the database pod
node chaos/3-drain-node.mjs         # empty one of the servers
node chaos/4-bad-release.mjs        # release a broken version, then roll back with git
node chaos/5-traffic-spike.mjs      # send six times the normal traffic
```

Each one prints its results at the end. `oversold` must always be `0`.

### 4. Clean up

```bash
.tools\kind.exe delete cluster --name chaos-day
docker image rm grafana/k6 kindest/node
```

Then delete the `node_modules` and `.tools` folders. They are downloaded again when you need them.

## Tests

```bash
npm install
npm test -w server
```

The first run downloads a MongoDB for testing (about 900 MB on Windows). It is kept, so later runs take about 10 seconds.

## If something goes wrong

- **"Docker is not running"**: start Docker Desktop and wait for the engine.
- **"out of memory" or the cluster won't start**: close other apps, then run `chaos-day.bat` again.
- **"port is already allocated"**: something else uses 8088, 8089, 3030 or 9095. Change `hostPort` in `cluster/kind.yaml`, delete the cluster and start again.
- **The app doesn't appear**: `kubectl --context kind-chaos-day -n e-tickets get pods` shows what each pod is waiting for.
