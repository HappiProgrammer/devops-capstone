# End-to-end demo runbook

0. ansible-playbook -i ansible/inventory.ini ansible/playbook.yml
1. npm ci and npm test (green)
2. docker compose up -d then curl localhost:3000/healthz then docker compose down
3. make cluster then make deploy
4. kubectl -n tasks rollout status deploy/task-api
5. Open http://localhost:8080/healthz
6. kubectl -n tasks delete pod -l app=task-api then watch self-heal
7. make argo-install then port-forward :9090 (Argo CD UI)
8. make obs-install then port-forward Grafana :3001
9. Load loop: for 100 iterations curl localhost:8080/tasks
10. kubectl -n tasks scale deploy/task-api --replicas=0 then watch alert fire
11. Scale back to 2
12. On GitHub: show blocked PR, GHCR packages, Argo CD sync on merge
