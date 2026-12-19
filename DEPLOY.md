# Panduan Deploy Moman App di AWS Learner Lab

Panduan langkah demi langkah untuk men-deploy **Moman App** di **AWS Learner Lab** menggunakan arsitektur yang simpel, stabil, dan hemat budget: **1× EC2 (Nginx + Node.js/PM2) + 1× RDS PostgreSQL**.

Arsitektur satu-origin melalui Nginx (`http://<PUBLIC_IP>`) dipilih agar cookie login **Better Auth** (`credentials: 'include'`) dan CORS berjalan lancar tanpa perlu domain atau CloudFront.

```text
Browser ──► EC2 (Port 80 / Nginx)
              ├── /           ──► Frontend static (Moman_App/dist)
              ├── /api/*      ──► Backend Express (localhost:4000, PM2)
              └── /api-docs   ──► Swagger UI (localhost:4000)
                                        │
                                        ▼ (Port 5432, private via Security Group)
                                  RDS PostgreSQL
```

---

## Ringkasan Layanan AWS yang Dipakai

| Layanan | Peran | Catatan Batasan Learner Lab |
| --- | --- | --- |
| **Amazon EC2** | Menjalankan Nginx + backend Express.js (PM2) | Region `us-east-1` (key pair `vockey`), ukuran `t3.micro`/`t3.small`, storage ≤ 100 GB, attach `LabInstanceProfile`. |
| **Amazon RDS (PostgreSQL)** | Database utama pengganti Docker lokal | Class `db.t3.micro`/`db.t4g.micro`, storage `gp2` ≤ 100 GB, **matikan Enhanced Monitoring**. |
| **Amazon VPC & Security Groups** | Firewall jaringan | Pakai Default VPC, hindari NAT Gateway & VPN. |
| **AWS IAM** | Izin resource | Tidak bisa buat user/role baru; gunakan `LabRole` & `LabInstanceProfile`. |
| **Amazon CloudWatch / SSM** *(opsional)* | Monitoring dasar & terminal browser | Tersedia bawaan. |

### Layanan di `README.md` yang Tidak Tersedia di Learner Lab
- **CloudFront** → sajikan frontend langsung lewat **Nginx di EC2** (atau S3 static hosting).
- **Amazon Cognito** → tidak diperlukan; autentikasi sudah ditangani **Better Auth** di Express + PostgreSQL.
- **Amazon SES** → gunakan `EMAIL_PROVIDER=console` (tautan reset password dicetak ke log PM2) atau `EMAIL_PROVIDER=smtp` dengan SMTP eksternal.
- **Route 53 (registrasi domain)** → tidak bisa daftar domain baru di Lab.

---

## Tahap 1 — Persiapan di AWS Console (Region `us-east-1`)

1. Klik **Start Lab**, tunggu indikator hijau, lalu buka **AWS Console**.
2. Pastikan region di pojok kanan atas adalah **N. Virginia (`us-east-1`)** agar key pair `vockey` tersedia.
3. Buat **2 Security Group** di menu **EC2 → Security Groups** (gunakan Default VPC):
   - **`moman-ec2-sg`**
     - Inbound: **SSH (TCP 22)** dari *My IP* (atau `0.0.0.0/0` jika menggunakan terminal browser Learner Lab)
     - Inbound: **HTTP (TCP 80)** dari `0.0.0.0/0`
   - **`moman-rds-sg`**
     - Inbound: **PostgreSQL (TCP 5432)** dengan Source **`moman-ec2-sg`** *(database hanya bisa diakses dari EC2, bukan publik)*

---

## Tahap 2 — Buat Database RDS PostgreSQL

1. Buka **RDS → Databases → Create database**.
2. Isi konfigurasi berikut:
   - **Creation method:** Standard create
   - **Engine:** PostgreSQL (versi `16`, sesuai `docker-compose.yml`)
   - **Templates:** Free tier / Dev/Test
   - **DB instance identifier:** `moman-db`
   - **Master username:** `postgres`
   - **Master password:** *(buat password kuat dan catat)*
   - **Instance configuration:** Burstable classes → **`db.t3.micro`** (atau `db.t4g.micro`)
   - **Storage:** General Purpose SSD (`gp2`), **20 GB**, matikan *Enable storage autoscaling*
   - **Connectivity:** Default VPC, Public access **No**, VPC security group pilih **`moman-rds-sg`**
   - **Additional configuration:**
     - Initial database name: **`moman_db`**
     - **WAJIB uncheck** *Enable Enhanced monitoring*
     - Matikan *Deletion protection* agar mudah dibersihkan saat selesai
3. Klik **Create database**, tunggu status menjadi **Available**, lalu catat **Endpoint** (contoh: `moman-db.xxxxx.us-east-1.rds.amazonaws.com`).

---

## Tahap 3 — Launch EC2 Instance

1. Buka **EC2 → Instances → Launch instances**:
   - **Name:** `moman-server`
   - **AMI:** Ubuntu Server 22.04 LTS atau 24.04 LTS (Quick Start)
   - **Instance type:** `t3.small` *(atau `t3.micro`; `t3.small` lebih lega saat build frontend Vite)*
   - **Key pair:** pilih **`vockey`**
   - **Network settings:** Default VPC, Auto-assign public IP **Enable**, pilih existing Security Group **`moman-ec2-sg`**
   - **Storage:** `20 GB` `gp3`
   - **Advanced details → IAM instance profile:** pilih **`LabInstanceProfile`**
2. Klik **Launch instance**. Setelah status **Running**, catat **Public IPv4 address** (selanjutnya disebut `<PUBLIC_IP>`).

---

## Tahap 4 — SSH ke EC2 & Install Kebutuhan

Dari menu **AWS Details** di halaman Learner Lab, download `labsuser.pem` (macOS/Linux) atau `labsuser.ppk` (Windows/PuTTY).

```bash
chmod 400 ~/Downloads/labsuser.pem
ssh -i ~/Downloads/labsuser.pem ubuntu@<PUBLIC_IP>
```

> Jika menggunakan terminal bawaan di halaman Learner Lab, jalankan:
> ```bash
> ssh -i ~/.ssh/labsuser.pem ubuntu@<PUBLIC_IP>
> ```

Di dalam EC2, install Node.js 20, Nginx, Git, PostgreSQL client, dan PM2:

```bash
sudo apt update && sudo apt upgrade -y
sudo apt install -y nginx git curl postgresql-client
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs
sudo npm install -g pm2
node -v && npm -v
```

Download bundle sertifikat CA AWS RDS untuk koneksi SSL ke RDS PostgreSQL 16 (karena `server/src/config/db.js` belum mengatur opsi `ssl` khusus):

```bash
mkdir -p ~/certs
curl -fsSL https://truststore.pki.rds.amazonaws.com/global/global-bundle.pem -o ~/certs/rds-global-bundle.pem
```

---

## Tahap 5 — Ambil Kode & Konfigurasi Backend (`server/`)

Clone repository (atau upload proyek ke `~/alfardWeb` via `scp`):

```bash
cd ~
git clone <URL_REPO_KAMU> alfardWeb
cd ~/alfardWeb/server
npm ci
```

*(Gunakan `npm install` jika belum ada `package-lock.json` di repository.)*

Generate secret minimal 32 karakter:

```bash
openssl rand -hex 32
```

Buat file `.env` (sesuai validasi di `server/src/config/env.js`):

```bash
cat <<'EOF' > ~/alfardWeb/server/.env
NODE_ENV=production
PORT=4000
CLIENT_ORIGIN=http://<PUBLIC_IP>
DATABASE_URL=postgresql://postgres:<PASSWORD_RDS>@<ENDPOINT_RDS>:5432/moman_db?sslmode=verify-full
BETTER_AUTH_SECRET=<HASIL_OPENSSL_RAND>
BETTER_AUTH_URL=http://<PUBLIC_IP>

# Karena Amazon SES tidak tersedia di Learner Lab:
EMAIL_PROVIDER=console
EMAIL_FROM=no-reply@moman.local
STORE_DRIVER=memory
EOF
```

> **Penting:**
> - Ganti `<PUBLIC_IP>`, `<PASSWORD_RDS>`, `<ENDPOINT_RDS>`, dan `<HASIL_OPENSSL_RAND>`.
> - Jika password RDS mengandung karakter khusus (`@`, `#`, `:`, `/`, dll.), lakukan URL-encode terlebih dahulu.

Jalankan migrasi & seed database (`server/src/db/migrate.js`):

```bash
NODE_EXTRA_CA_CERTS=$HOME/certs/rds-global-bundle.pem npm run db:migrate
```

Jalankan backend dengan **PM2**:

```bash
NODE_EXTRA_CA_CERTS=$HOME/certs/rds-global-bundle.pem pm2 start src/server.js --name moman-api
pm2 save
pm2 startup
```

*(Salin dan jalankan perintah `sudo env PATH=...` yang dicetak oleh `pm2 startup` agar backend otomatis menyala saat EC2 restart.)*

Cek health endpoint secara lokal di EC2:

```bash
curl http://localhost:4000/api/health
```

Respons sukses harus memuat `"status":"ok"` dan `"database":"connected"`.

---

## Tahap 6 — Build Frontend (`Moman_App/`)

Pastikan `VITE_API_BASE_URL` diisi (wajib oleh `Moman_App/src/lib/apiClient.js`):

```bash
cd ~/alfardWeb/Moman_App
echo "VITE_API_BASE_URL=http://<PUBLIC_IP>" > .env
npm ci
npm run build
```

Salin hasil build ke direktori web Nginx:

```bash
sudo rm -rf /var/www/moman
sudo mkdir -p /var/www/moman
sudo cp -r dist/* /var/www/moman/
```

---

## Tahap 7 — Konfigurasi Nginx (Reverse Proxy + SPA)

Buat konfigurasi site Nginx:

```bash
sudo tee /etc/nginx/sites-available/moman > /dev/null <<'EOF'
server {
    listen 80;
    server_name _;

    root /var/www/moman;
    index index.html;

    # Backend API & Better Auth
    location /api/ {
        proxy_pass http://127.0.0.1:4000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    # Swagger UI
    location /api-docs {
        proxy_pass http://127.0.0.1:4000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    # React Router SPA fallback
    location / {
        try_files $uri $uri/ /index.html;
    }
}
EOF

sudo ln -sf /etc/nginx/sites-available/moman /etc/nginx/sites-enabled/moman
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t && sudo systemctl reload nginx
```

---

## Tahap 8 — Verifikasi

Buka alamat berikut di browser:

- **Aplikasi:** `http://<PUBLIC_IP>`
- **Health check:** `http://<PUBLIC_IP>/api/health`
- **Swagger UI:** `http://<PUBLIC_IP>/api-docs`
- **Log backend & tautan reset password** *(karena `EMAIL_PROVIDER=console`)*:
  ```bash
  pm2 logs moman-api
  ```

---

## Troubleshooting & Catatan Learner Lab

- **Public IP EC2 berubah setiap sesi baru:**
  Jika instance di-stop lalu dijalankan lagi di sesi berikutnya (tanpa Elastic IP), update nilai `CLIENT_ORIGIN` & `BETTER_AUTH_URL` di `server/.env`, restart PM2, dan build ulang frontend:
  ```bash
  NODE_EXTRA_CA_CERTS=$HOME/certs/rds-global-bundle.pem pm2 restart moman-api --update-env
  cd ~/alfardWeb/Moman_App
  echo "VITE_API_BASE_URL=http://<PUBLIC_IP_BARU>" > .env
  npm run build
  sudo cp -r dist/* /var/www/moman/
  ```
- **Update kode terbaru (setelah `git push`):**
  ```bash
  cd ~/alfardWeb && git pull
  cd server && npm ci && NODE_EXTRA_CA_CERTS=$HOME/certs/rds-global-bundle.pem npm run db:migrate
  NODE_EXTRA_CA_CERTS=$HOME/certs/rds-global-bundle.pem pm2 restart moman-api
  cd ../Moman_App && npm ci && npm run build && sudo cp -r dist/* /var/www/moman/
  ```
- **Menjaga budget Learner Lab:**
  - **Stop EC2** (`moman-server`) saat tidak digunakan (ingat: Learner Lab akan menyalakan ulang instance yang di-stop ketika kamu memulai sesi baru).
  - **Stop atau hapus RDS** (`moman-db`) setelah selesai — RDS tidak otomatis dihentikan saat sesi berakhir, dan AWS otomatis menyalakan ulang RDS yang di-stop lebih dari 7 hari.
  - **Jangan buat NAT Gateway atau VPN Connection** karena biayanya terus berjalan per jam dan tidak otomatis dihapus saat sesi berakhir.
