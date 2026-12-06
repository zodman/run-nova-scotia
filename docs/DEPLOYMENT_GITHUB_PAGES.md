# Run Nova Scotia — GitHub Pages Preview Guide

How automated static preview builds deploy to **GitHub Pages** on every push to `main`.

> **Note:** GitHub Pages hosts a static preview of the React app (no PocketBase server). Because `rnsApi.js` falls back automatically to `src/data/` and `./events.ics`, the preview stays fully functional. For production hosting with live PocketBase editing, see the **[cPanel Deployment Guide](./DEPLOYMENT_CPANEL.md)**.

---

## 1. How the Workflow Works

Whenever code is pushed to `main` (or triggered manually), `.github/workflows/deploy.yml`:

1. Checks out the repository on Ubuntu with Node.js 20 LTS.
2. Installs dependencies via `npm ci`.
3. Builds the app and static `public/events.ics` via `npm run build`.
4. Uploads `dist/` and deploys it to GitHub Pages (typically 20–35 seconds).

---

## 2. Repository Settings

Make sure these two settings are enabled on GitHub:

1. **Settings → Pages → Build and deployment → Source:** select **GitHub Actions**.
2. **Settings → Actions → General → Workflow permissions:** ensure Actions can deploy to Pages (the workflow also requests `contents: read`, `pages: write`, and `id-token: write`).

---

## 3. Checking Deployments

- **Live Preview URL:** `https://zodman.github.io/run-nova-scotia/`
- **GitHub CLI check:**
  ```bash
  gh run list --limit 3
  gh run watch <run-id>
  ```

---

## 4. Custom Domain *(Optional)*

To connect a custom domain to GitHub Pages:

1. Go to **Settings → Pages → Custom domain**, enter your domain, and click **Save**.
2. Add DNS records at your registrar:
   - **Root domain** (`runnovascotia.ca`): add `A` records for `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, and `185.199.111.153`.
   - **Subdomain** (`races.runnovascotia.ca`): add a `CNAME` record pointing to `zodman.github.io`.
3. Enable **Enforce HTTPS**.
