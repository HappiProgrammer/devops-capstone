# Onboarding — start here (10 minutes)

## Step 1 — Install the tools

| Tool | Why you need it | Windows (winget) |
|---|---|---|
| git | branches and PRs | `winget install Git.Git` |
| Node.js 20 | run the app locally | `winget install OpenJS.NodeJS.LTS` |
| Docker Desktop | containers and kind | `winget install Docker.DockerDesktop` |
| kubectl | control Kubernetes | `winget install Kubernetes.kubectl` |
| kind | local K8s cluster | `winget install Kubernetes.kind` |
| Helm | deploy the app chart | `winget install Helm.Helm` |
| Terraform | infrastructure as code | `winget install Hashicorp.Terraform` |
| Ansible | bootstrap playbook | `pip install ansible` |

## Step 2 — Fork and clone

Follow **docs/forking.md** for the one-time fork setup (5 minutes).

## Step 3 — Verify the app runs

    npm install
    npm test          # all tests should be green
    npm start         # app at http://localhost:3000
    curl localhost:3000/healthz   # should return: ok

## Step 4 — Read your role guide

Open your personal guide in docs/members/:

| You are | Read this file |
|---|---|
| Member 1 | docs/members/member1.md |
| Member 2 | docs/members/member2.md |
| Member 3 | docs/members/member3.md |
| Member 4 | docs/members/member4.md |
| Member 5 | docs/members/member5.md |

## Step 5 — Make your first PR

Add your name to the README team list as a docs PR.
This proves the whole Git flow works before you touch any code.

## Optional — full local platform (after Member 4 sets up the cluster)

    make cluster      # starts kind cluster with ingress
    make deploy       # deploys the app via Terraform + Helm
    # app now at http://localhost:8080
