# Run Nova Scotia — Local Development Guide

Everything you need to run, test, and edit the Run Nova Scotia app on your own machine.

---

## Table of Contents

1. [Prerequisites](#1-prerequisites)
2. [Quick Setup](#2-quick-setup)
3. [NPM Scripts](#3-npm-scripts)
4. [Vite & Tailwind Setup](#4-vite--tailwind-setup)
5. [Contributing Guidelines](#5-contributing-guidelines)

---

## 1. Prerequisites

Make sure you have:

- **Node.js** `v18+` (`v20 LTS` recommended) — check with `node -v`
- **npm** `v9+` — check with `npm -v`
- **Git** — check with `git --version`

> **Windows PowerShell Note:** Never chain commands with `&&` in Windows PowerShell 5.1. Use `;` or run commands one line at a time.

---

## 2. Quick Setup

### Step 1: Clone & Install
```powershell
git clone https://github.com/zodman/run-nova-scotia.git
cd run-nova-scotia
npm install
```

### Step 2: Set Up Local PocketBase *(Optional)*
You can run Vite by itself (it falls back to static data), or enable local PocketBase for full admin & API testing:

1. Download the PocketBase binary into `pocketbase/pocketbase.exe` (Windows) or `pocketbase/pocketbase` (macOS/Linux).
2. Link PocketBase's storage folder to `public/uploads/` so uploaded logos stay in `public/uploads/`:
   ```powershell
   # Windows PowerShell (no admin privileges required)
   cmd /c mklink /J pocketbase\pb_data\storage public\uploads
   ```
3. Copy `.env.example` to `.env.local`, run migrations, create a local admin, and seed data:
   ```powershell
   npm run pb:migrate
   .\pocketbase\pocketbase.exe superuser upsert admin@admin.com adminadmin --dir=pocketbase\pb_data
   npm run pb:seed
   ```

### Step 3: Start Developing
```powershell
# Recommended: start PocketBase (8090) and Vite (3000) together
npm run dev:all

# Or start Vite alone (uses bundled static fallback data)
npm run dev
```

- **Website:** `http://localhost:3000/`
- **PocketBase Admin:** `http://127.0.0.1:8090/_/` (also proxied at `http://localhost:3000/_/`)

---

## 3. NPM Scripts

| Command | What It Does |
| :--- | :--- |
| `npm run dev:all` | Runs PocketBase and Vite together in one terminal with prefixed logs. |
| `npm run dev` | Starts Vite on port `3000` with HMR and `/api` + `/_` proxy to PocketBase. |
| `npm test` | Runs all Vitest unit tests once. |
| `npm run test:watch` | Runs Vitest in live watch mode for Red → Green → Refactor TDD. |
| `npm run pb:serve` | Starts PocketBase alone on `http://127.0.0.1:8090`. |
| `npm run pb:migrate` | Applies schema & data migrations from `pocketbase/pb_migrations/`. |
| `npm run pb:seed` | Idempotently seeds collections and uploads club/sponsor logos. |
| `npm run build` | Builds static fallback `public/events.ics` and compiles production assets to `dist/`. |
| `npm run build:calendar` | Regenerates static fallback `public/events.ics` only. |
| `npm run sync:events` | Audits Atlantic Chip, Route 541, and Race Roster (add `--push-pb` to create drafts). |
| `npm run preview` | Previews the built `dist/` folder locally on port `3000`. |

---

## 4. Vite & Tailwind Setup

### Key Vite Settings (`vite.config.js`)
- **`base: './'`:** Keeps all asset links relative (`./assets/...`, `./images/...`) so the exact same build works on root domains, cPanel subfolders, and GitHub Pages.
- **Icon Alias (`lucide-react` → `src/icons.js`):** Keeps the production bundle small by exporting only used icons.
- **`build.emptyOutDir: false`:** Prevents Dropbox file-lock `EPERM` errors during local builds.
- **Dev Proxy:** Forwards `/api` and `/_` to `http://127.0.0.1:8090` so local development matches production cPanel same-origin routing.

### Brand Colors & Fonts (`tailwind.config.js`)
- **Colors:** `volt` (`#FEF000` Sunbeam Yellow), `ocean` (`#0ea5e9` / `#0284c7`), and dark slate surfaces (`dark-950` `#040b17`, `dark-850` `#0b1627`, `dark-750` `#132238`).
- **Fonts:** `font-athletic` (`Oswald` for headings & badges), `font-sans` (`Jost` for body copy), `font-mono` (dates, times, member numbers).

---

## 5. Contributing Guidelines

1. **Test first (TDD):** Add or update unit tests in `tests/` before changing API logic, helpers, or components.
2. **Export new icons:** Whenever you import a new icon from `lucide-react`, also export it in `src/icons.js`.
3. **Preserve anchor IDs:** Keep navigation IDs (`#events`, `#clubs`, `#membership`, `#sponsors`, `#about`, `#contact`) intact.
4. **Keep contrast accessible:** Any badge or button using `bg-volt` (`#FEF000`) must pair with dark text (`text-black font-bold`).
5. **Verify before committing:**
   ```powershell
   npm test
   npm run build
   ```
