# versatil-aks-deployment

Infrastructure for deploying **versatIL**, a small task-management web app, to Azure Kubernetes Service. Terraform provisions the Azure resources, Docker packages the services, and Kubernetes manifests run them on the cluster.

## Architecture

```
                 Internet
                    |
        Azure Load Balancer (frontend-service, :80)
                    |
        frontend pods (nginx, 3 replicas)
          |  serves the React build
          |  proxies /api/* ----------------+
                                            v
                         versatil-backend Service (:80 -> :8080)
                                            |
                         backend pods (Go API, 3 replicas)
                                            |
                         database-deployment Service (:5432)
                                            |
                         postgres StatefulSet (1 replica, 5 GiB volume)
```

## The application

The app code is in `versatIL-frontend/` and `versatIL-backend/`.

| Part | Stack |
| --- | --- |
| Frontend | React, TypeScript, Vite, Tailwind CSS |
| Backend | Go, Gin, GORM |
| Database | PostgreSQL 15 |

Users register, log in, and manage tasks with priorities, due dates and subtasks.

## Repository layout

```
.
├── provider.tf               # Terraform and azurerm provider, input variables
├── main.tf                   # Resource group, network, ACR, AKS, outputs
├── terraform.tfvars.example  # Example values for the required variables
├── docker-compose.yaml       # Run the whole stack locally
├── .env.example              # Local database settings
├── kube/                     # Kubernetes manifests
├── versatIL-backend/         # Go API (Dockerfile included)
├── versatIL-frontend/        # React app and nginx config (Dockerfile included)
└── CHANGES.md                # What was changed in the infrastructure and why (Indonesian)
```

## What each part does

### Terraform

`main.tf` creates, in Southeast Asia by default:

- a resource group, virtual network, subnet and network security group (HTTP and HTTPS inbound)
- an Azure Container Registry (Standard SKU, admin user disabled)
- an AKS cluster with 2 `Standard_D2_v3` nodes across zones 2 and 3, using kubenet and a standard load balancer
- an `AcrPull` role assignment so the cluster can pull images from the registry

Everything environment-specific is a variable declared in `provider.tf`. The Azure subscription ID and the registry name have no defaults, so nothing identifying is stored in the code.

### Docker

- `versatIL-frontend/Dockerfile` is a multi-stage build: Node 20 compiles the React app, then nginx 1.25 serves the static files and proxies `/api` to the backend.
- `versatIL-backend/Dockerfile` builds the Go service on `golang:1.25-alpine` and runs it with [Air](https://github.com/air-verse/air) for live reload.
- `docker-compose.yaml` runs frontend, backend and PostgreSQL together, with a database health check and a named volume for data.

### Kubernetes (`kube/`)

| File | Resource |
| --- | --- |
| `frontend-deployment.yaml` | Frontend Deployment, 3 replicas, health probes |
| `frontend-service.yaml` | `LoadBalancer` Service that gets a public IP |
| `backend-deployment.yaml` | Backend Deployment, 3 replicas, waits for the database |
| `backend-service.yaml` | Internal Service `versatil-backend` (80 to 8080) |
| `database-pod.yaml` | PostgreSQL StatefulSet with a persistent volume |
| `database-deployment.yaml` | Internal Service `database-deployment` (5432) |
| `db-config.yaml` | ConfigMap with non-secret database settings |
| `db-secret.yaml.example` | Template for the database password Secret |

## Run locally

Requires Docker with Compose.

```bash
cp .env.example .env     # set DB_PASS
docker compose up --build
```

Open http://localhost. The API is also available on http://localhost:8080.

## Deploy to Azure

Requires the Azure CLI, Terraform 1.5 or newer, kubectl and Docker.

```bash
# 1. Provision the infrastructure
cp terraform.tfvars.example terraform.tfvars   # set subscription_id and acr_name
terraform init
terraform apply

# 2. Connect kubectl to the new cluster
az aks get-credentials --resource-group versatil-rg --name versatil-aks

# 3. Build and push the images
az acr login --name <acr_name>
docker build -t <acr_login_server>/backend:latest  ./versatIL-backend
docker build -t <acr_login_server>/frontend:latest ./versatIL-frontend
docker push <acr_login_server>/backend:latest
docker push <acr_login_server>/frontend:latest

# 4. Create the database password and deploy
kubectl create secret generic versatil-db-credentials --from-literal=DB_PASS="<long random password>"
kubectl apply -f kube/

# 5. Get the public address
kubectl get service frontend-service
```

`<acr_login_server>` is the `acr_login_server` Terraform output. The image names in `kube/*-deployment.yaml` must match it.

To remove everything: `terraform destroy`.

## Known limitations

- The application code was left unchanged, so the app itself stores user passwords in plain text and its API has no authentication.
- The backend image runs in development mode (Air), which compiles the code at start-up.
- The AKS cluster uses its own managed network, so the VNet, subnet and NSG created by Terraform are not yet attached to it.
- The Terraform, Compose and Kubernetes files have been checked for syntax and schema validity but were not applied end to end after the latest changes.

## About this project

This repository comes from **Assignment 1 of COMP7142 Popular Network Technology** at Bina Nusantara University. The versatIL application (`versatIL-frontend` and `versatIL-backend`) was provided by the course. My part was the infrastructure: the Terraform configuration, the Docker and Docker Compose setup, and the Kubernetes manifests. The infrastructure files have since been cleaned up; `CHANGES.md` lists every change and the reason for it.

Kevin Halim (2702353972)
