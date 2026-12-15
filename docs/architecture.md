# Architecture

flowchart LR
  Dev[5 members] -->|feature branch + PR from forks| GitHub[HappiProgrammer/devops-capstone main]
  GitHub -->|PR| CI[Actions: lint/test/gitleaks]
  GitHub -->|merge| Build[Actions: docker build + Trivy + push GHCR]
  Build -->|bump tag in values.yaml| Repo[deploy/helm/app]
  ArgoCD[Argo CD watches main] --> K8s[kind cluster]
  Repo --> ArgoCD
  K8s --> Pods[task-api pods x2]
  Pods --> Prom[Prometheus scrapes /metrics]
  Prom --> Graf[Grafana dashboard + alerts]
  Pods --> Loki[Loki/Promtail logs]

## Owner breakdown
- app + tests: Member 1
- CI + Git rules: Member 2
- image + security: Member 3
- cluster + IaC + GitOps: Member 4
- observability + docs: Member 5
