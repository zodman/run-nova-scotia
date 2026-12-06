# Run Nova Scotia — Troubleshooting & FAQ

Quick fixes for the most common issues during local development, PocketBase setup, cPanel hosting, and GitHub Pages builds.

---

## Table of Contents

1. [cPanel Hosting Issues](#1-cpanel-hosting-issues)
2. [PocketBase Issues](#2-pocketbase-issues)
3. [Local Development & Build Issues](#3-local-development--build-issues)
4. [GitHub Pages CI/CD Issues](#4-github-pages-cicd-issues)

---

## 1. cPanel Hosting Issues

### Blank White Screen After Upload
- **Why:** `build.zip` extracted into a nested folder (`public_html/dist/index.html`) instead of directly in `public_html/`.
- **Fix:** In cPanel **File Manager**, move everything out of `public_html/dist/` directly into `public_html/` so `index.html` is at the root.

### 404 Error on Refresh or Deep Links
- **Why:** `.htaccess` is missing from `public_html/`.
- **Fix:** Copy `public/.htaccess` into `public_html/` and verify it includes `RewriteEngine On` and `RewriteRule ^ index.html [L]`.

### Can't See `.htaccess` in File Manager
- **Why:** cPanel hides dotfiles (files starting with `.`) by default.
- **Fix:** Click **Settings** (top right of File Manager), check **Show Hidden Files (dotfiles)**, and click **Save**.

### `403 Forbidden` Error
- **Why:** File or folder permissions are too restrictive.
- **Fix:** Right-click items → **Change Permissions** → set folders to **`755`** and files to **`644`**.

### Old Version Still Appears After Deploy
- **Why:** Browser, Cloudflare, or cPanel NGINX cache is serving an older `index.html`.
- **Fix:** Hard refresh (`Ctrl + F5` on Windows, `Cmd + Shift + R` on Mac). If applicable, purge Cloudflare cache or click **Clear NGINX Cache** in cPanel.

---

## 2. PocketBase Issues

### Site Loads Static Fallback Instead of PocketBase Data
- **Why:** PocketBase isn't running locally, or `VITE_USE_POCKETBASE` is set to `false`.
- **Fix:** Run `npm run dev:all` so PocketBase starts on `http://127.0.0.1:8090`, and check `.env.local` has `VITE_POCKETBASE_URL=http://127.0.0.1:8090`.

### Uploaded Logos Don't Appear in `public/uploads/`
- **Why:** `pocketbase/pb_data/storage` isn't linked to `public/uploads/`.
- **Fix (Windows PowerShell):**
  ```powershell
  cmd /c mklink /J pocketbase\pb_data\storage public\uploads
  ```
- **Fix (cPanel SSH):**
  ```bash
  ln -s ~/public_html/uploads ~/pocketbase/pb_data/storage
  ```

### `/api/*` Returns 500 or 404 on cPanel
- **Why:** Apache `mod_proxy` / `mod_proxy_http` isn't enabled, or PocketBase stopped running.
- **Fix:** Check `~/pocketbase/pb.log` and confirm the 5-minute `cpanel-watchdog.sh` cron job is active. If Apache rejects `[P]` rules in `.htaccess`, ask host support to enable `mod_proxy` and `mod_proxy_http`.

---

## 3. Local Development & Build Issues

### PowerShell Rejects `&&`
- **Why:** Windows PowerShell 5.1 does not support bash-style `&&` chaining.
- **Fix:** Use `;` instead (e.g. `npm test; npm run build`) or run commands separately.

### Build Fails After Adding a New Lucide Icon
- **Why:** `vite.config.js` aliases `lucide-react` to `src/icons.js` to keep bundles small.
- **Fix:** Export the new icon name from `src/icons.js` and re-run `npm run build`.

### `EPERM` File-Lock Error During `npm run build`
- **Why:** Dropbox occasionally locks files inside `dist/` while syncing.
- **Fix:** Keep `build.emptyOutDir: false` in `vite.config.js` and retry `npm run build`.

### `EADDRINUSE: port 3000 already in use`
- **Why:** Another process is already listening on port `3000`.
- **Fix:** Let Vite pick the next port automatically, or stop the existing process in PowerShell:
  ```powershell
  Get-Process -Id (Get-NetTCPConnection -LocalPort 3000).OwningProcess | Stop-Process
  ```

### Node.js Syntax Errors on Build
- **Why:** Node.js version is older than `v18`.
- **Fix:** Upgrade to Node.js `v20 LTS` from [nodejs.org](https://nodejs.org/) and confirm with `node -v`.

### Tailwind Classes Not Applying
- **Why:** The file path isn't matched by `content` in `tailwind.config.js`.
- **Fix:** Confirm `tailwind.config.js` includes `./src/**/*.{js,ts,jsx,tsx}`.

---

## 4. GitHub Pages CI/CD Issues

### Workflow Fails With Permission Denied
- **Fix:** Open **Settings → Actions → General → Workflow permissions** and enable **Read and write permissions**.

### Build Succeeds, But GitHub Pages Site Is Blank
- **Why:** Asset paths are absolute (`/assets/`) instead of relative (`./assets/`).
- **Fix:** Ensure `vite.config.js` has `base: './'`, run `npm run build`, and push to `main`.
