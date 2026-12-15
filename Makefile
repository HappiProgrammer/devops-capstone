cluster:
	kind create cluster --config kind-config.yaml
	kubectl apply -f https://raw.githubusercontent.com/kubernetes/ingress-nginx/main/deploy/static/provider/kind/deploy.yaml
	kubectl wait --namespace ingress-nginx --for=condition=ready pod --selector=app.kubernetes.io/name=ingress-nginx --timeout=300s

destroy:
	kind delete cluster

plan:
	cd infra/terraform && terraform init && terraform plan

deploy:
	cd infra/terraform && terraform init && terraform apply -auto-approve

argo-install:
	kubectl create namespace argocd --dry-run=client -o yaml | kubectl apply -f -
	kubectl apply -n argocd -f https://raw.githubusercontent.com/argoproj/argo-cd/stable/manifests/install.yaml
	kubectl apply -f deploy/argocd/application.yaml

obs-install:
	helm repo add prometheus-community https://prometheus-community.github.io/helm-charts || true
	helm repo add grafana https://grafana.github.io/helm-charts || true
	helm repo update
	helm upgrade --install monitoring prometheus-community/kube-prometheus-stack --values deploy/observability/values-stack.yaml
	helm upgrade --install loki grafana/loki-stack --values deploy/observability/values-loki.yaml
	kubectl apply -f deploy/observability/grafana-dashboard-configmap.yaml -f deploy/observability/alert-rule.yaml
