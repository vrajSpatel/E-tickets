@echo off
rem Creates a local Kubernetes cluster and runs the app on it, with Argo CD, Prometheus and Grafana.
rem Needs Docker Desktop (running). Safe to run again. See HOW_TO_RUN.md.
setlocal
cd /d "%~dp0"
set "PATH=%~dp0.tools;%PATH%"
set "K=kubectl --context kind-chaos-day"

docker info >nul 2>&1 || (echo Docker is not running. Start Docker Desktop and try again. & goto failed)

rem kind and helm are single .exe files, kept in .tools
if not exist .tools mkdir .tools
if not exist .tools\kind.exe curl -fLo .tools\kind.exe https://kind.sigs.k8s.io/dl/v0.33.0/kind-windows-amd64 || goto failed
if not exist .tools\helm.exe (
  curl -fLo .tools\helm.zip https://get.helm.sh/helm-v3.22.2-windows-amd64.zip || goto failed
  tar -xf .tools\helm.zip -C .tools --strip-components 1 windows-amd64/helm.exe || goto failed
  del .tools\helm.zip
)

echo.
echo [1/5] Cluster
docker inspect chaos-day-control-plane >nul 2>&1 || kind create cluster --config cluster\kind.yaml --wait 120s || goto failed

echo.
echo [2/5] App images
for /f "tokens=2" %%t in ('findstr "tag:" gitops\values.yaml') do set TAG=%%t
for %%a in (api:server web:client) do for /f "tokens=1,2 delims=:" %%i in ("%%a") do (
  docker build -q -f %%j/Dockerfile -t ghcr.io/vrajspatel/e-tickets-%%i:%TAG% . || goto failed
  kind load docker-image --name chaos-day ghcr.io/vrajspatel/e-tickets-%%i:%TAG% || goto failed
)

echo.
echo [3/5] Monitoring
helm upgrade --install metrics-server metrics-server --repo https://kubernetes-sigs.github.io/metrics-server --version 3.14.0 --kube-context kind-chaos-day -n kube-system --set args={--kubelet-insecure-tls} || goto failed
helm upgrade --install monitoring kube-prometheus-stack --repo https://prometheus-community.github.io/helm-charts --version 96.13.1 --kube-context kind-chaos-day -n monitoring --create-namespace -f cluster\monitoring.yaml --wait --timeout 10m || goto failed

echo.
echo [4/5] Argo CD
helm upgrade --install argocd argo-cd --repo https://argoproj.github.io/argo-helm --version 10.20.14 --kube-context kind-chaos-day -n argocd --create-namespace -f cluster\argocd.yaml --wait --timeout 10m || goto failed

echo.
echo [5/5] App
%K% create namespace e-tickets 2>nul
rem New random secrets for this cluster only. They are never written to a file.
%K% -n e-tickets get secret api-secrets >nul 2>&1 || powershell -NoProfile -Command "$s = { $b = New-Object byte[] 32; [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($b); [BitConverter]::ToString($b) -replace '-' }; kubectl --context kind-chaos-day -n e-tickets create secret generic api-secrets --from-literal=JWT_SECRET=$(& $s) --from-literal=QR_SECRET=$(& $s)" || goto failed
%K% apply -f gitops\application.yaml || goto failed
rem "chaos-day.bat local" deploys your latest commit without pushing it to GitHub
if "%1"=="local" node chaos\local-git.mjs || goto failed

echo Waiting for Argo CD to deploy the app...
%K% -n e-tickets wait --for=create deployment/api --timeout=180s || goto failed
%K% -n e-tickets rollout status deployment/api --timeout=300s || goto failed
%K% -n e-tickets rollout status deployment/web --timeout=300s || goto failed
%K% -n e-tickets exec deploy/api -- node server/src/scripts/seed.js >nul || goto failed

for /f %%p in ('powershell -NoProfile -Command "[Text.Encoding]::UTF8.GetString([Convert]::FromBase64String((kubectl --context kind-chaos-day -n argocd get secret argocd-initial-admin-secret -o jsonpath='{.data.password}')))"') do set ARGO=%%p
echo.
echo Ready.
echo   App         http://localhost:8088
echo   Grafana     http://localhost:3030/d/e-tickets   admin / chaos-day
echo   Argo CD     http://localhost:8089               admin / %ARGO%
echo   Prometheus  http://localhost:9095
echo.
echo Remove everything: .tools\kind.exe delete cluster --name chaos-day
if "%2"=="" pause
exit /b 0

:failed
echo.
echo Stopped because the step above failed.
if "%2"=="" pause
exit /b 1
