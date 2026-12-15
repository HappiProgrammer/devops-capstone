# Member 5 - Observability and Enablement

## You own: deploy/observability/ ansible/ docs/

## Issues: #8 (monitoring) #9 (Ansible + hardening) #10 (docs + demo)

## Day 0
Follow docs/forking.md

## Day 4 - Issue 8 (branch feat/8-monitoring)
1. make obs-install (installs Prometheus + Grafana + Loki into the cluster)
2. kubectl -n monitoring port-forward svc/monitoring-grafana 3001:80
3. Open http://localhost:3001 (admin / admin)
4. Verify the Task API dashboard shows request rate
5. Run a load loop: for i in 1..50 do curl localhost:8080/tasks
6. Watch the graph move
7. Scale app to 0: kubectl -n tasks scale deploy/task-api --replicas=0
8. Wait 1 minute and watch the TaskApiPodsDown alert fire
9. Scale back to 2

## Day 5-6 - Issue 9 (branch feat/9-ansible)
1. cd ansible && ansible-playbook -i inventory.ini playbook.yml
2. Run it a second time and confirm 0 changed tasks (idempotency)
3. Add Dependabot config if not present
4. Test secret scanning: plant a fake token in a branch and confirm gitleaks blocks it

## Day 6-7 - Issue 10 (branch feat/10-docs-freeze)
1. Update docs/demo-runbook.md with any corrections from the actual run
2. Update docs/architecture.md if anything changed
3. Update your member guide and all others to match reality
4. Run a full end-to-end rehearsal with the team
5. Fill in DEMO.md checklist

## Done when
Dashboard moves under load, alert fires and resolves, Ansible is idempotent, docs pass the stranger test.

## Demo
Generate load, show dashboard rising, scale app to 0, alert fires, scale back
