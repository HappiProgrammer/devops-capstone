# DevOps Capstone — Team of 5

A Node.js task-manager API taken through the full DevOps lifecycle:
Git flow → CI (lint/test/scan) → Docker image → GHCR → Terraform → Helm →
kind/Kubernetes → Argo CD GitOps → Prometheus/Grafana/Loki observability.

**Start here:** `docs/onboarding.md`
**Your role:** see `docs/members/member1.md` … `member5.md`
**How to contribute (fork workflow):** see `CONTRIBUTING.md` and `docs/forking.md`

## Quickstart (local, no Kubernetes needed)
    git clone https://github.com/HappiProgrammer/devops-capstone.git
    cd devops-capstone
    npm ci
    npm test
    npm start          # http://localhost:3000

## Quickstart (full local platform)
    make cluster       # creates kind cluster + ingress (Docker required)
    make deploy        # terraform apply of the Helm chart
    # app: http://localhost:8080
