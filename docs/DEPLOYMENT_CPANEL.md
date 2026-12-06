# Run Nova Scotia — cPanel Deployment Guide

Step-by-step instructions to deploy the Run Nova Scotia React app—and its optional self-hosted PocketBase backend—to standard cPanel web hosting.

---

## Table of Contents

1. [Before You Start](#1-before-you-start)
2. [Why React Needs `.htaccess`](#2-why-react-needs-htaccess)
3. [Deploy Frontend — Option A: cPanel File Manager (Easiest)](#3-deploy-frontend--option-a-cpanel-file-manager-easiest)
4. [Deploy Frontend — Option B: cPanel Git Version Control](#4-deploy-frontend--option-b-cpanel-git-version-control)
5. [Deploy Frontend — Option C: FTP / SFTP](#5-deploy-frontend--option-c-ftp--sftp)
6. [Hosting in a Subfolder](#6-hosting-in-a-subfolder)
7. [Apache `.htaccess` Reference](#7-apache-htaccess-reference)
8. [File Permissions](#8-file-permissions)
9. [PocketBase Backend Setup on cPanel](#9-pocketbase-backend-setup-on-cpanel)
10. [Quick Troubleshooting](#10-quick-troubleshooting)

---

## 1. Before You Start

- Have your cPanel login ready (typically `https://yourdomain.com:2083`).
- Point your domain or subdomain to your cPanel account.
- Build the production bundle locally with `npm run build`.

---

## 2. Why React Needs `.htaccess`

In a Single Page Application (SPA), React handles navigation in the browser. Without `.htaccess`, refreshing the page on an inner URL causes Apache to return a **404 Not Found** error.

This project includes a ready-to-use `public/.htaccess` (copied automatically into `dist/.htaccess` on build) that:
1. Proxies `/api/*` and `/_/*` to PocketBase on `127.0.0.1:8090` (same-origin, zero CORS).
2. Sends all other non-file routes to `index.html`.
3. Enables Gzip compression, asset caching, and security headers.

---

## 3. Deploy Frontend — Option A: cPanel File Manager (Easiest)

1. **Build locally:**
   ```bash
   npm run build
   ```
   Confirm `dist/` contains `.htaccess`, `index.html`, `assets/`, and `images/`.

2. **Zip the contents of `dist/`:**
   - **Windows:** Open `dist/`, press `Ctrl + A`, right-click → **Send to → Compressed (zipped) folder**, and name it `build.zip`.
   - **macOS / Linux:**
     ```bash
     cd dist && zip -r ../build.zip . && cd ..
     ```
   > **Important:** Zip the files *inside* `dist/`, not the `dist/` folder itself. `index.html` must sit directly at the root of `build.zip`.

3. **Upload & extract in cPanel:**
   - Open **cPanel → Files → File Manager** and navigate to `public_html/` (or your addon/subdomain folder).
   - Back up or remove old site files (keep `.well-known` and `uploads/`).
   - Click **Upload**, drop in `build.zip`, wait for 100%, then click **Reload**.
   - Right-click `build.zip` → **Extract** into `/public_html`, then delete `build.zip`.

4. **Test your live site** at `https://yourdomain.com/`.

---

## 4. Deploy Frontend — Option B: cPanel Git Version Control

1. Copy `.cpanel.yml.example` to `.cpanel.yml`, replace `YOUR_CPANEL_USERNAME` with your cPanel username, and push to GitHub. It deploys both `dist/` → `~/public_html/` and PocketBase migrations/hooks → `~/pocketbase/`.
2. In cPanel, open **Files → Git™ Version Control → Create**:
   - Toggle **Clone a Repository**
   - **Clone URL:** `https://github.com/zodman/run-nova-scotia.git`
   - **Repository Path:** `repositories/run-nova-scotia`
   - **Repository Name:** `run-nova-scotia`
3. Whenever you push updates, click **Manage → Pull or Deploy → Deploy HEAD Commit**.

---

## 5. Deploy Frontend — Option C: FTP / SFTP

1. Run `npm run build` locally.
2. Connect with FileZilla, Cyberduck, or WinSCP (Port `21` FTP or `22` SFTP).
3. Drag everything inside local `dist/` (`index.html`, `.htaccess`, `assets/`, `images/`) into remote `public_html/`.

---

## 6. Hosting in a Subfolder

To host at `https://yourdomain.com/run-ns/`:

1. **No Vite edits needed:** `vite.config.js` already uses `base: './'`.
2. **Update `.htaccess`:** Open `public_html/run-ns/.htaccess` and change `RewriteBase /` to:
   ```apache
   RewriteBase /run-ns/
   ```

---

## 7. Apache `.htaccess` Reference

Included automatically at `public/.htaccess` → `dist/.htaccess`:

```apache
<IfModule mod_rewrite.c>
  RewriteEngine On
  RewriteBase /

  # 1. Force HTTPS (uncomment once AutoSSL is active)
  # RewriteCond %{HTTPS} off
  # RewriteRule ^(.*)$ https://%{HTTP_HOST}%{REQUEST_URI} [L,R=301]

  # 2. Reverse proxy PocketBase API & Admin UI (runs locally on 127.0.0.1:8090)
  RewriteRule ^api/(.*)$ http://127.0.0.1:8090/api/$1 [P,L,QSA]
  RewriteRule ^_/(.*)$ http://127.0.0.1:8090/_/$1 [P,L,QSA]
  RewriteRule ^_$ http://127.0.0.1:8090/_/ [P,L]

  # 3. React SPA fallback (leaves physical files, folders, and /uploads untouched)
  RewriteCond %{REQUEST_FILENAME} !-f
  RewriteCond %{REQUEST_FILENAME} !-d
  RewriteRule ^ index.html [L]
</IfModule>

<IfModule mod_deflate.c>
  AddOutputFilterByType DEFLATE text/html text/plain text/xml text/css text/javascript application/javascript application/json application/xml application/rss+xml image/svg+xml
</IfModule>

<IfModule mod_expires.c>
  ExpiresActive On
  ExpiresDefault "access plus 1 month"
  ExpiresByType text/html "access plus 0 seconds"
  ExpiresByType text/css "access plus 1 year"
  ExpiresByType application/javascript "access plus 1 year"
  ExpiresByType text/javascript "access plus 1 year"
  ExpiresByType image/jpeg "access plus 1 year"
  ExpiresByType image/png "access plus 1 year"
  ExpiresByType image/webp "access plus 1 year"
  ExpiresByType image/svg+xml "access plus 1 year"
  ExpiresByType image/x-icon "access plus 1 year"
</IfModule>

<IfModule mod_headers.c>
  Header set X-Content-Type-Options "nosniff"
  Header set X-XSS-Protection "1; mode=block"
  Header set X-Frame-Options "SAMEORIGIN"
  Header set Referrer-Policy "strict-origin-when-cross-origin"
</IfModule>
```

---

## 8. File Permissions

If Apache shows `403 Forbidden` or `500 Internal Server Error`, check permissions in cPanel File Manager (**Right-click → Change Permissions**):

- **Folders** (`public_html`, `assets`, `images`, `uploads`): `755`
- **Files** (`index.html`, `.htaccess`, `.js`, `.css`, images): `644`

---

## 9. PocketBase Backend Setup on cPanel

Run PocketBase **outside `public_html/`** so your SQLite database is never publicly downloadable, while storing uploaded media inside `public_html/uploads/`:

1. **Install the Linux `amd64` binary:**
   ```bash
   mkdir -p ~/pocketbase/pb_data ~/public_html/uploads
   # Download PocketBase linux_amd64 release into ~/pocketbase/pocketbase
   chmod +x ~/pocketbase/pocketbase
   ```

2. **Symlink uploads & harden permissions:**
   ```bash
   ln -s ~/public_html/uploads ~/pocketbase/pb_data/storage
   ```
   Copy `public/uploads/.htaccess` into `~/public_html/uploads/.htaccess` so PHP/CGI scripts cannot execute there.

3. **Run migrations & create the admin account:**
   ```bash
   ~/pocketbase/pocketbase migrate up --dir=~/pocketbase/pb_data --migrationsDir=~/pocketbase/pb_migrations
   ~/pocketbase/pocketbase superuser upsert admin@runnovascotia.ca "<STRONG_PASSWORD>" --dir=~/pocketbase/pb_data
   ```

4. **Keep PocketBase alive via cPanel Cron Jobs:**
   In **cPanel → Advanced → Cron Jobs**, add a 5-minute watchdog:
   ```cron
   */5 * * * * /home/YOUR_CPANEL_USERNAME/pocketbase/cpanel-watchdog.sh >/dev/null 2>&1
   ```

5. **Verify live endpoints:**
   - `https://yourdomain.com/api/health` → `200 OK`
   - `https://yourdomain.com/api/events.ics` → valid `.ics` calendar feed
   - Enable PocketBase daily local backups (**Settings → Backups**) and cPanel **AutoSSL**.

*See **[Backend & Cutover Plan](./POCKETBASE_BACKEND_PLAN.md)** for full architecture details.*

---

## 10. Quick Troubleshooting

| Problem | Likely Cause | Fix |
| :--- | :--- | :--- |
| Blank white screen | Extracted into `public_html/dist/` | Move files directly into `public_html/`. |
| 404 on refresh | Missing `.htaccess` | Enable **Show Hidden Files** in File Manager and verify `.htaccess` is present. |
| `403 Forbidden` | Strict file permissions | Set folders to `755` and files to `644`. |
| Old site still showing | Browser or CDN cache | Hard refresh (`Ctrl+F5` / `Cmd+Shift+R`) and purge Cloudflare/NGINX cache. |
| `/api/*` returns 500 or 404 | `mod_proxy` disabled or PB stopped | Ask host to enable `mod_proxy` / `mod_proxy_http`, and check `~/pocketbase/pb.log`. |
