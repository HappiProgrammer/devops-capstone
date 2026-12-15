# Member 4 - Infrastructure and Orchestration

## You own: deploy/ infra/terraform/ kind-config.yaml Makefile

## Issues: #5 (kind+K8s) #6 (Helm+Terraform) #7 (Argo CD)

## Day 0
Follow docs/forking.md

## Day 3 - Issue 5 (branch feat/5-k8s-cluster)
1. make cluster
2. kubectl apply -f deploy/k8s/base/
3. kubectl -n tasks rollout status deploy/task-api
4. curl http://localhost:8080/healthz
5. Delete a pod and watch self-healing

## Day 4 - Issue 6 (branch feat/6-helm-terraform)
1. helm upgrade --install task-api deploy/helm/app -n tasks --create-namespace
2. cd infra/terraform and run terraform init then plan then apply
3. Change replicas and re-apply to show minimal diff

## Day 5 - Issue 7 (branch feat/7-argocd)
1. make argo-install
2. kubectl -n argocd port-forward svc/argocd-server 9090:80
3. Open http://localhost:9090 (password: kubectl -n argocd get secret argocd-initial-admin-secret -o jsonpath=.data.password | base64 -d)
4. Merge any change and watch Argo CD auto-sync
5. Manually scale pods and watch selfHeal revert

## Done when
Cluster boots via Makefile, app at :8080, Argo CD auto-syncs, self-healing shown.

## Demo
make destroy then make cluster then make deploy, show :8080, delete pod, self-heal
