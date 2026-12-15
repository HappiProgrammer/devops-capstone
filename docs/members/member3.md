# Member 3 - Containers and Supply-chain Security

## You own: Dockerfile docker-compose.yml

## Your GitHub Issue: #4 - Containerization + Trivy gate + GHCR publish
## Branch to create: feat/4-docker

## Day 0 - Fork setup
Follow docs/forking.md one-time setup (5 minutes).

## Day 1 - Verify the container works
1. docker compose up
2. curl localhost:3000/healthz  (should return ok)
3. docker compose down
4. Check the image is non-root: docker exec <container_id> id

## Day 2-3 - Your tasks
1. Review the multi-stage Dockerfile already in the repo
2. Run a local Trivy scan:
   docker run --rm -v /var/run/docker.sock:/var/run/docker.sock aquasec/trivy image devops-devops-capstone-api
3. Verify the build.yml workflow pushes to GHCR after a merge to main
4. Demo the Trivy gate: add a known-vulnerable old dependency, push branch,
   watch build fail, then revert and confirm green

## Day 5-7
Pair with Member 5 on Dependabot and secret scanning.

## Definition of done
docker compose up healthy. GHCR shows sha-* and latest tags.
Trivy gate proven to fail on HIGH/CRITICAL vulnerability.

## Demo (2 min)
docker run -p 3000:3000 ghcr.io/HappiProgrammer/devops-capstone:latest
curl localhost:3000/healthz
Show GHCR Packages tab on GitHub
