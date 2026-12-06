<p align="center">
  <a href="https://zodman.github.io/run-nova-scotia/">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="public/images/rns-logo-white.png">
      <source media="(prefers-color-scheme: light)" srcset="public/images/rns-logo.png">
      <img src="public/images/rns-logo.png" alt="Run Nova Scotia Logo" width="220" />
    </picture>
  </a>
</p>

<h1 align="center">Run Nova Scotia — Web Platform</h1>

<p align="center">
  <a href="https://github.com/zodman/run-nova-scotia/actions/workflows/deploy.yml"><img src="https://github.com/zodman/run-nova-scotia/actions/workflows/deploy.yml/badge.svg" alt="Deploy to GitHub Pages"></a>
  <a href="https://zodman.github.io/run-nova-scotia/"><img src="https://img.shields.io/badge/Live_Site-GitHub_Pages-FEF000?style=flat&logo=github&logoColor=black" alt="Live Demo"></a>
  <a href="https://react.dev/"><img src="https://img.shields.io/badge/React-18.3.1-61DAFB?style=flat&logo=react&logoColor=black" alt="React"></a>
  <a href="https://vitejs.dev/"><img src="https://img.shields.io/badge/Vite-6.4-646CFF?style=flat&logo=vite&logoColor=white" alt="Vite"></a>
  <a href="https://tailwindcss.com/"><img src="https://img.shields.io/badge/Tailwind_CSS-3.4-38B2AC?style=flat&logo=tailwind-css&logoColor=white" alt="Tailwind CSS"></a>
  <a href="https://opensource.org/licenses/MIT"><img src="https://img.shields.io/badge/License-MIT-yellow.svg" alt="License: MIT"></a>
</p>

A fast, mobile-first web platform for **[Run Nova Scotia](https://runnovascotia.ca/)**, Nova Scotia's road running association since 1983. Built with React, Vite, Tailwind CSS, and a lightweight self-hosted **PocketBase** backend designed to run easily on standard cPanel hosting.

- **Live Preview:** [zodman.github.io/run-nova-scotia](https://zodman.github.io/run-nova-scotia/)
- **Repository:** [github.com/zodman/run-nova-scotia](https://github.com/zodman/run-nova-scotia)

---

## Documentation

| Guide | What You'll Find Inside |
| :--- | :--- |
| **[Backend & Cutover Plan](docs/POCKETBASE_BACKEND_PLAN.md)** | PocketBase architecture, roadmap, cPanel proxy setup, and pre-cutover feature parity TODOs. |
| **[Collections Reference](docs/POCKETBASE_COLLECTIONS.md)** | Plain-English guide to every PocketBase collection and field for board admins & developers. |
| **[Platform Features](docs/FEATURES.md)** | Overview of the race calendar, live `.ics` feed, Performance Series, run clubs, and themes. |
| **[Technical Architecture](docs/ARCHITECTURE.md)** | React component tree, data hooks, PocketBase fallback layer, and utility helpers. |
| **[Local Development](docs/DEVELOPMENT.md)** | Prerequisites, running PocketBase + Vite together, TDD tests, and styling conventions. |
| **[cPanel Deployment](docs/DEPLOYMENT_CPANEL.md)** | Step-by-step instructions to host the React app and PocketBase together on cPanel. |
| **[GitHub Pages CI/CD](docs/DEPLOYMENT_GITHUB_PAGES.md)** | Automated static preview deployments via GitHub Actions. |
| **[Troubleshooting & FAQ](docs/TROUBLESHOOTING.md)** | Quick fixes for common cPanel, PocketBase, local dev, and build issues. |
| **[2027 Management Board](docs/MANAGEMENT_BOARD_2027.md)** | Official 2027 volunteer board roster, AGM updates, and monthly meeting schedule. |

---

## Quick Start

### 1. Clone & Install
```bash
git clone https://github.com/zodman/run-nova-scotia.git
cd run-nova-scotia
npm install
```

### 2. Run Locally
```bash
# Run PocketBase (127.0.0.1:8090) and Vite (localhost:3000) together
npm run dev:all

# Or run Vite alone (uses bundled static data automatically)
npm run dev
```

- **App:** [http://localhost:3000](http://localhost:3000)
- **PocketBase Admin:** [http://127.0.0.1:8090/_/](http://127.0.0.1:8090/_/)

### 3. Test & Build
```bash
npm test        # Run Vitest unit test suite
npm run build   # Build dist/ and static fallback public/events.ics
```

---

## Project Layout

```text
run-nova-scotia/
├── docs/                 # Project guides & backend plan
├── pocketbase/           # Migrations (01–13), JS hooks (auto-slug, .ics, sync, private contact routing), watchdog
├── public/               # Static assets, Apache .htaccess, local uploads/, fallback events.ics
├── scripts/              # Local dev runner, PB seeder, partner race sync, .ics builder
├── src/
│   ├── components/       # UI sections & modals (Navbar, HeroBanner, EventExplorer, Community, etc.)
│   ├── context/          # RnsDataProvider (shared PocketBase + fallback state)
│   ├── hooks/            # useEvents, useCommunity, useSponsors, useMembership, useSiteSettings, useResources
│   ├── lib/ & services/  # PocketBase client & API normalizers
│   └── data/             # Bundled static fallback data + date/UTM helpers
└── tests/                # Vitest + React Testing Library unit tests
```

---

## Tech Stack

| Tool | Role |
| :--- | :--- |
| **React 18 + Vite 6** | Fast UI, code splitting, HMR, and `/api` + `/_` dev proxy |
| **PocketBase** | Single-binary Go + SQLite backend, Admin UI (`/_/`), local uploads, and JS hooks |
| **Tailwind CSS 3** | Responsive layouts, light/dark themes, and `Oswald` / `Jost` typography |
| **Vitest & Testing Library** | Unit tests following Red → Green → Refactor TDD |
| **Lucide React** | Tree-shaken SVG icons (exported via `src/icons.js`) |

---

## Quick Static Deploy to cPanel

1. Run `npm run build` locally.
2. Open `dist/`, select all files inside (including `.htaccess`), and zip them as `build.zip`.
3. Upload `build.zip` to `public_html/` in **cPanel File Manager** and click **Extract**.
4. Delete `build.zip` and verify `index.html` and `.htaccess` sit directly inside `public_html/`.

*For full SPA + PocketBase cPanel instructions, see the **[cPanel Deployment Guide](docs/DEPLOYMENT_CPANEL.md)**.*

---

## License & Credits

- **Association:** [Run Nova Scotia](https://runnovascotia.ca/) — promoting road running across Nova Scotia since 1983.
- **License:** [MIT License](https://opensource.org/licenses/MIT).
