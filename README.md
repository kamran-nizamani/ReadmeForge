# ReadmeForge

ReadmeForge is a full-stack project for generating polished `README.md` content through a responsive frontend form experience. It includes a React + Vite frontend and an Express backend for supporting API-powered features.

## Project Overview

- `frontend/` - React + Vite app for building README content interactively.
- `backend/` - Express API server with routes for GitHub data, bio generation, snapshot capture, and README generation.
- Root workspace uses npm workspaces to run frontend and backend together.

## Features

- Live README markdown preview
- Skill and social link selection
- GitHub and stats widget toggles
- Copy and download generated `README.md`
- Frontend and backend can run in parallel via workspace scripts

## Quick Start

Use Node.js 22.12+ and npm. The manual frontend workflow below was tested
with Node 24. Run the commands from the repository root; the lockfile covers
both npm workspaces.

### Try the manual README builder (frontend only)

```bash
git clone https://github.com/kamran-nizamani/ReadmeForge.git
cd ReadmeForge
npm ci --workspace frontend
npm run start:frontend
```

Open the local URL printed by Vite (default: `http://localhost:5173/`).

1. Under **Basic Information**, enter a title, subtitle, and work description.
   Leave GitHub username blank for this first run.
2. Under **Skills & Technologies**, search for a skill (for example, Python)
   and select it. Keep the default **Shields** badge style.
3. Leave socials and add-ons disabled and skip **Generate 3D graph**.
4. In **Markdown Preview**, use **Code** to inspect the generated Markdown or
   **Live preview** to view the rendered result. Use **Download README.md**
   to save it locally.

This manual flow does not need a backend, GitHub token, or AI API key.
Badge and skill icon images reference external image services; generated
Markdown and local downloads work even if those images cannot load.

Build the frontend with `npm run build --workspace frontend`.

### Run both frontend and backend

If you need API-backed features, install the full workspace and start both
services:

```bash
npm ci
npm run dev
```

By default, the frontend runs on port 5173 and the backend on port 4000.
API-backed contribution data and snapshot generation are separate from the
manual workflow; they may need server-side credentials and a supported
browser installation. See `.env.example` for the credential names. Never
commit credentials or put server API keys in frontend environment variables.

### Run backend only

```bash
npm run start:backend
```

## Frontend

The frontend is located in `frontend/` and includes:

- React 18
- Vite
- Tailwind CSS
- `marked` for markdown rendering

Useful commands:

```bash
cd frontend
npm run dev
npm run build
npm run preview
```

## Backend

The backend is located in `backend/` and includes:

- Express
- CORS
- Dotenv
- Puppeteer
- Jest for tests

Useful commands:

```bash
cd backend
npm run start
npm run dev
npm test
```

## Repository Structure

```text
.
├── backend/
│   ├── src/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── routes/
│   │   ├── services/
│   │   └── index.js
│   ├── Dockerfile.dev
│   ├── jest.config.js
│   └── package.json
├── frontend/
│   ├── src/
│   ├── Dockerfile.dev
│   ├── package.json
│   ├── postcss.config.js
│   ├── tailwind.config.js
│   └── vite.config.js
├── package.json
├── package-lock.json
└── docker-compose.yml
```

## Notes

- The root workspace uses npm workspaces to coordinate frontend and backend development.
- The backend serves static assets from `public/` and exposes API routes under `/api/`.
- The frontend is a standalone React app built with Vite.

## License

This repository is public but does not include a license file. The npm
workspace packages are marked private to prevent accidental npm publication.
