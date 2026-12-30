# Chaos Day report

**Date:** 2026-12-29. **System:** the ticketing app on a three-node kind cluster: 3 to 8 API pods, 2 web pods, one MongoDB pod.

**Steady state:** 30 buyers per second open an event page and try to buy 1 to 3 tickets. Each event has about 70% of the tickets they want, so it sells out during the run.

**Must always be true:** no more tickets than seats, and nobody pays without getting a ticket.

**Targets:** 99.5% of purchases succeed, 95% in under 300 ms.

## Summary

No experiment oversold a ticket. After the fixes, no purchase failed in any of them. The API recovers without buyers noticing. The database is the weak point: while it restarts, purchases wait, and the latency target is missed.

The most useful result was a bug. Deleting the database in the middle of a sale left two orders paid for, with four tickets that were never created.

## 1. Kill a random API pod every 30 seconds

**Hypothesis:** buyers notice nothing, because other pods take over and a stopping pod finishes its work first.

**What happened:** a first one-minute run had no failures, but p95 was 689 ms. The pods were hitting their CPU limit of half a core.

**What we changed:** raised the limit to one core and the request to 0.2, and checked readiness every 2 seconds instead of 5.

**Result:** 10 minutes, 19 pods killed, 17,985 purchases, none failed. p95 was 145 ms, and a replacement was ready 4.3 seconds after a kill on average (6.7 at worst).

![Grafana during the experiment](screenshots/grafana.png)

## 2. Delete the MongoDB pod

**Hypothesis:** purchases wait for the database and then go through.

**What happened:** the database was back in 14 seconds, but two purchases failed and four paid tickets didn't exist. An order was marked paid first and its tickets were created second. The database went away between the two, and the app gave up on it after 5 seconds.

**What we changed, step by step:**

1. Tickets are created first, and creating them twice is harmless. Only then is the order marked paid.
2. The app waits up to 30 seconds for the database, and pods stay "ready" that long too. Otherwise all of them would leave the Service together.
3. With that, nothing failed, but the slowest purchase took 27 seconds although the database was back after 15. The driver was still trying the old pod's address. A 2-second connect timeout brought the slowest purchase down to 9 seconds.

**Result:** 2,676 purchases, none failed, every paid ticket exists. p95 was 2.2 seconds, so the latency target is still missed during a database restart. Only a second database member could avoid that.

## 3. Drain a node

**Hypothesis:** the disruption budget keeps at least two API pods serving while the others move.

**What happened:** four API pods moved to the other worker. The node was empty after 7.9 seconds and all pods were ready after 8.2. 2,700 purchases, none failed, p95 44 ms.

**What we changed:** nothing. One limit to know about: MongoDB's disk is tied to its node in kind, so the script drains the other worker. Draining MongoDB's node would mean downtime until the node is back.

## 4. Release a broken version

**Hypothesis:** the new pod never becomes ready, so the old version keeps serving until someone reverts.

**What happened:** Argo CD applied a tag that doesn't exist. The new pod got stuck in `ImagePullBackOff`, and never fewer than 7 pods of the old version were ready. `git revert` restored a healthy state in 33.7 seconds, most of it Argo CD's 30-second check. 4,501 purchases, none failed, p95 31 ms.

**What we changed:** nothing in the app. `maxUnavailable: 0` did its job.

The broken commit goes to a small git server inside the cluster, so the experiment never touches GitHub.

## 5. Traffic spike

**Hypothesis:** the autoscaler adds pods before buyers notice.

**What happened:** traffic went from 15 to 90 buyers per second within 5 seconds. The first new pod was ready after 18.9 seconds and all 8 after 35. 11,811 purchases, none failed. p95 was 291 ms, just inside the target, and the slowest purchase took 2.2 seconds: the three original pods carried the whole crowd until help arrived.

**What we changed:** the first attempt at this experiment ran MongoDB out of memory at the very end. Counting the tickets starts a database shell inside the MongoDB pod, and the two together went over its 512 MB limit. The limit is now 1 GB. The autoscaler also removes extra pods after 2 quiet minutes instead of 5.

## Known limits

- The cluster, the load generator and the monitoring share one laptop, so the latencies are only comparable with each other.
- Pods were deleted the way Kubernetes normally does it, which gives them time to finish. A power cut wouldn't. The order of writes protects paid orders in that case too, but the seats of a half-finished order would stay reserved (see [incomplete.md](../incomplete.md)).
- The runs lasted 1.5 to 10 minutes, not the 30 minutes the targets are defined over.
