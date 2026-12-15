# Demo Runbook
1. ansible-playbook -i ansible/inventory.ini ansible/playbook.yml
2. npm ci and npm test
3. make cluster then make deploy
4. kubectl -n tasks rollout status deploy/task-api
5. Open http://localhost:8080/healthz
6. make argo-install and open Argo CD UI on :9090
7. make obs-install and open Grafana on :3001
8. Generate load: 100x curl localhost:8080/tasks
9. Scale to 0 replicas, watch alert fire, scale back
