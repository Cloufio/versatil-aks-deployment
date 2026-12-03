# Perubahan pada infrastruktur versatIL

Dokumen ini menjelaskan apa yang diubah dan alasannya. Kode aplikasi di
`versatIL-backend/` dan `versatIL-frontend/` **tidak diubah sama sekali**.

File yang diubah atau ditambahkan:

| File | Status |
| --- | --- |
| `provider.tf` | diubah |
| `main.tf` | diubah |
| `docker-compose.yaml` | diubah |
| `kube/*.yaml` | diubah |
| `kube/db-config.yaml` | baru |
| `kube/db-secret.yaml.example` | baru (template) |
| `terraform.tfvars.example`, `.env.example`, `.gitignore` | baru |

## 1. Terraform (`provider.tf`, `main.tf`)

| Perubahan | Alasan |
| --- | --- |
| `subscription_id` dipindah ke variabel (`TF_VAR_subscription_id` atau `terraform.tfvars`). | ID subscription Azure sebelumnya tertulis langsung di kode. Repo publik tidak boleh memuatnya. |
| Nama ACR menjadi variabel `acr_name` (dengan validasi). | Nama ACR harus unik secara global, dan sebelumnya memuat NIM. Sekarang setiap orang bisa memakai nama sendiri. |
| Variabel baru: `project_name`, `location`, `aks_node_count`, `aks_vm_size`, `aks_zones`, `kubernetes_version`. | Nilai yang tadinya tertulis mati kini bisa diatur tanpa mengubah kode. Default-nya sama dengan konfigurasi lama. |
| `required_version >= 1.5` dan provider `azurerm ~> 4.43`. | Versi yang dikunci persis (`4.43.0`) menghalangi pembaruan patch. `~>` tetap aman tetapi lebih fleksibel. |
| ACR: `anonymous_pull_enabled` sekarang `false` secara default, dan ditambah `azurerm_role_assignment` **AcrPull** untuk kubelet AKS. | Sebelumnya siapa pun bisa menarik image tanpa login. Sekarang hanya cluster yang punya hak. Jika akunmu tidak boleh membuat role assignment, set `grant_aks_acr_pull = false` dan `acr_anonymous_pull = true`. |
| NSG: ditambah aturan HTTPS (443). | Aplikasi nanti hampir pasti memakai HTTPS. |
| Tag `project` dan `managed_by` pada semua resource. | Memudahkan pelacakan biaya dan kepemilikan di Azure. |
| `automatic_upgrade_channel = "patch"` pada AKS. | Cluster menerima patch keamanan otomatis. |
| Output: `acr_login_server`, `cluster_name`, `resource_group_name`, `get_credentials_command`. Output `client_certificate` dihapus. | Output baru dipakai untuk mengisi nama image dan menghubungkan `kubectl`. `client_certificate` tidak dipakai dan sudah termuat di `kube_config`. |
| Komentar di bagian jaringan. | **Temuan:** AKS memakai jaringan terkelola sendiri (kubenet), bukan VNet/subnet/NSG yang dibuat di file ini, jadi NSG belum melindungi cluster. Saya tidak mengubahnya karena menyambungkan AKS ke subnet kustom memerlukan route table dan peran tambahan, dan itu berisiko merusak deployment yang sudah berjalan. |

## 2. Docker Compose (`docker-compose.yaml`)

| Perubahan | Alasan |
| --- | --- |
| Password diambil dari `.env` (`DB_PASS`), dan Compose berhenti dengan pesan jelas jika kosong. | Sebelumnya password database kosong di backend dan ada typo `POStGRES_PASSWORD`, sehingga password tidak pernah terpasang. |
| `POSTGRES_HOST_AUTH_METHOD: trust` dihapus. | Mode itu membolehkan siapa pun login tanpa password. |
| Port database hanya dibuka ke `127.0.0.1`. | Sebelumnya `5432` terbuka ke seluruh jaringan. |
| Backend menunggu database sehat (`healthcheck` + `condition: service_healthy`). | `depends_on` biasa hanya menunggu container hidup, bukan Postgres siap. Backend bisa gagal start karena race condition. |
| Frontend `depends_on` backend. | Nginx gagal start jika nama host `versatil-backend` belum ada. |
| Container sidecar `versatil-backend-port80` (socat). | Nginx di frontend meneruskan `/api` ke `versatil-backend:80` (cocok dengan Service Kubernetes: 80 ke 8080), tetapi di Compose backend hanya mendengarkan di 8080, sehingga `/api` tidak bisa terjangkau. Sidecar meneruskan port 80 ke 8080 tanpa mengubah kode aplikasi atau `nginx.conf`. |
| `name: versatil` dan variabel default `${DB_USER:-postgres}`. | Nama project dan default yang konsisten. |

## 3. Kubernetes (`kube/`)

| Perubahan | Alasan |
| --- | --- |
| **Bug:** variabel backend `DB_PASSWORD` diganti `DB_PASS`. | Kode Go membaca `DB_PASS`, sehingga password tidak pernah sampai ke backend. |
| **Bug:** indentasi `containers` di `frontend-deployment.yaml` diperbaiki. | `containers` berada di level yang salah, sehingga manifest tidak valid. |
| Password database dipindah ke `Secret`, pengaturan lain ke `ConfigMap` (`db-config.yaml`). | Password sebelumnya tertulis di YAML. File template `db-secret.yaml.example` memakai ekstensi `.example` supaya `kubectl apply -f kube/` tidak ikut menerapkannya. |
| Database: `Pod` biasa menjadi `StatefulSet` dengan `PersistentVolumeClaim` 5 GiB. | Pod biasa tidak dibuat ulang jika node mati dan datanya hilang saat pod dihapus. Nama file `database-pod.yaml` dipertahankan agar sesuai dengan laporan. |
| `PGDATA` diarahkan ke sub-folder. | Volume baru berisi `lost+found`, yang membuat `initdb` menolak berjalan. |
| `POSTGRES_HOST_AUTH_METHOD: trust` dihapus, versi Postgres disamakan ke 15 (sebelumnya 14 di K8s dan 15 di Compose), dan nama database disamakan (`versatil_database`). | Keamanan dan konsistensi antara Compose dan Kubernetes. |
| Probe `startup`, `readiness`, dan `liveness` ditambahkan. | Kubernetes hanya mengirim trafik ke pod yang siap dan me-restart pod yang macet. `startupProbe` backend diberi waktu hingga 150 detik karena container backend menjalankan `air` yang meng-compile kode saat start. |
| `initContainer` menunggu database di backend. | Backend langsung berhenti jika database belum siap. |
| `resources` (requests dan limits) ditambahkan. | Mencegah satu pod menghabiskan memori node dan membuat scheduler bekerja lebih baik. |
| `RollingUpdate` dengan `maxUnavailable: 0`. | Update tidak membuat aplikasi mati sesaat. |
| Tag image `:latest` dan `imagePullPolicy: Always`, serta komentar tempat mengganti nama registry. | Tag eksplisit dan perilaku pull yang jelas. |
| Anotasi health probe pada `frontend-service`, port diberi nama. | Load balancer Azure memeriksa `/` agar kesehatan pod terdeteksi benar. |
| Label `app.kubernetes.io/part-of: versatil`. | Memudahkan filter dengan `kubectl get -l`. |

## 4. File pendukung

- `.gitignore`: mencegah `.env`, `*.tfvars`, state Terraform, `node_modules`, dan `tmp/` ikut ter-commit.
- `.env.example` dan `terraform.tfvars.example`: contoh konfigurasi tanpa data rahasia.

## 5. Cara memakai

**Lokal (Docker Compose)**

```bash
cp .env.example .env        # lalu isi DB_PASS
docker compose up --build
```

**Azure**

```bash
cp terraform.tfvars.example terraform.tfvars   # isi subscription_id dan acr_name
terraform init && terraform apply
az aks get-credentials --resource-group versatil-rg --name versatil-aks

# Ganti 2702353972versatilacr.azurecr.io di kube/*-deployment.yaml dengan
# nilai output acr_login_server, lalu build dan push image ke ACR.

kubectl create secret generic versatil-db-credentials \
  --from-literal=DB_PASS="<password acak yang panjang>"
kubectl apply -f kube/
```

## 6. Yang belum diuji dan hal yang tidak diubah

- Perubahan ini **belum dijalankan di Azure atau Docker** (tidak ada akses ke keduanya dari lingkungan ini). Yang sudah dicek: format Terraform (`terraform fmt`) dan validitas semua manifest Kubernetes terhadap skema Kubernetes 1.30. `terraform validate`, `terraform apply`, `docker compose up`, dan `kubectl apply` perlu kamu jalankan sendiri.
- Kode aplikasi tidak diubah, jadi ini masih berlaku: password pengguna disimpan polos di database, endpoint tidak memakai autentikasi, dan Dockerfile backend masih menjalankan mode pengembangan (`air`). Sebelum dipakai sungguhan, hal-hal ini perlu diperbaiki di aplikasinya.
- Beberapa perbaikan lain sengaja ditunda: `NetworkPolicy` (butuh Calico), HTTPS dengan Ingress, dan menyambungkan AKS ke subnet kustom.
