# Member 4 - Infrastructure and Orchestration

## You own: deploy/ infra/terraform/ kind-config.yaml Makefile

## Your GitHub Issues: #5 #6 #7
Issue #5: kind cluster + base Kubernetes manifests
Issue #6: Helm chart + Terraform apply
Issue #7: Argo CD GitOps auto-sync

## Day 0 - Fork setup
Follow docs/forking.md one-time setup (5 minutes).

## Day 3 - Issue #5: kind cluster + K8s manifests
Branch: feat/5-k8s-cluster
1. make cluster  (creates kind cluster + ingress-nginx)
2. kubectl apply -f deploy/k8s/base/
3. kubectl -n tasks rollout status deploy/task-api
4. Open http://localhost:8080  (app should respond)
5. kubectl -n tasks delete pod -l app=task-api  (watch self-healing)

## Day 4 - Issue #6: Helm + Terraform
Branch: feat/6-helm-terraform
1. helm upgrade --install task-api deploy/helm/app -n tasks --create-namespace
2. cd infra/terraform && terraform init && terraform plan
3. terraform apply -auto-approve
4. Change replicas value and re-apply - show minimal diff

## Day 5 - Issue #7: Argo CD GitOps
Branch: feat/7-argocd
1. make argo-install
2. kubectl -n argocd port-forward svc/argocd-server 9090:80
3. Open http://localhost:9090 (admin / get password below)
   kubectl -n argocd get secret argocd-initial-admin-secret -o jsonpath='{.data.password}' | base64 -d
4. Merge any change to main and watch Argo CD auto-sync
5. Manually scale pods and watch selfHeal revert the drift

## Definition of done
Cluster boots from scratch via Makefile. App reachable at :8080.
Argo CD syncs automatically on merge. Self-healing demonstrated.

## Demo (2 min)
make destroy && make cluster && make deploy
Show app at :8080, delete a pod, show self-healing
