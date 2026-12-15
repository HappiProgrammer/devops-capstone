# Member 3 - Containers and Supply-chain Security

## You own: Dockerfile docker-compose.yml

## Issue: #4 - Branch: feat/4-docker

## Day 0
Follow docs/forking.md

## Day 1 - Verify container
1. docker compose up
2. curl localhost:3000/healthz
3. docker compose down

## Day 2-3 - Your tasks
1. Review the Dockerfile (multi-stage, non-root user)
2. Run local Trivy scan on the built image
3. Merge to main and verify image appears in GHCR Packages tab
4. Demo Trivy gate: add old lodash, push, watch build fail, revert

## Day 5-7
Pair with Member 5 on hardening.

## Done when
docker compose up healthy, GHCR has sha-* and latest tags, Trivy gate proven.

## Demo
docker run -p 3000:3000 ghcr.io/HappiProgrammer/devops-capstone:latest then curl /healthz
