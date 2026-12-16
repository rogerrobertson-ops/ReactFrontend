# ReactFrontend

[![CI](https://github.com/rogerrobertson-ops/ReactFrontend/actions/workflows/ci.yml/badge.svg)](https://github.com/rogerrobertson-ops/ReactFrontend/actions/workflows/ci.yml)

A task list UI built with **React 19** and **Vite**. It is the frontend half of a full-stack pair:
[NodeBackend](https://github.com/rogerrobertson-ops/NodeBackend) is the Express API it talks to.
In production it is a static build served by nginx, which also forwards `/api` to the backend, so
the browser only ever talks to one origin and no CORS is needed.

```
Browser ──► nginx (this repo) ──/api/*──► NodeBackend
              └── serves the React build
```

## Run it

**Everything in containers** (builds NodeBackend straight from GitHub):

```bash
docker compose up --build
```

Open <http://localhost:8080>.

**For development**, run [NodeBackend](https://github.com/rogerrobertson-ops/NodeBackend) on port 3000, then:

```bash
npm install
npm run dev
```

Open <http://localhost:5173>. Vite proxies `/api` to `http://localhost:3000`; point it elsewhere with `API_URL=http://host:port npm run dev`.

## Features

- Add, complete, and delete tasks; filter by all, open, or done
- Clear error banner with retry when the API is unreachable, and the server's validation messages shown as-is
- Accessible: labelled controls, `aria-live` summary, keyboard-friendly, visible focus
- Follows the system light or dark theme

## Scripts

| Command | What it does |
|---------|--------------|
| `npm run dev` | Development server with hot reload |
| `npm test` | Component tests (Vitest + Testing Library) |
| `npm run lint` | ESLint, including the React Hooks rules |
| `npm run build` | Production build to `dist/` |

## Tests

`src/App.test.jsx` drives the UI the way a user does (typing, clicking, filtering) against an
in-memory fake of the API, covering loading, adding, completing, filtering, deleting, blank input,
server validation errors, and recovering when the API is down.

GitHub Actions runs lint, tests, the build and `npm audit`, then starts this frontend with NodeBackend
using Docker Compose and checks the real thing through nginx: the page, the single-page-app fallback,
creating and updating a task through the `/api` proxy, the security headers, and that nginx runs as non-root.

## Container

- Multi-stage build: Node 24 builds the site; the final image is `nginx-unprivileged`, running as a non-root user on port 8080
- `API_UPSTREAM` (default `http://backend:3000`) sets where `/api/*` goes, so one image works in every environment
- Security headers on every response: Content-Security-Policy, `X-Frame-Options: DENY`, `nosniff`, Referrer-Policy, Permissions-Policy; nginx version hidden
- Fingerprinted assets cached for a year; `index.html` never cached; `/healthz` for health checks

## Deploy (AWS)

`buildspec.yml` is for an AWS CodeBuild project (privileged mode on) in a CodePipeline. It logs in to
Amazon ECR with the build's own account, builds and pushes the image tagged with the commit SHA, and
writes `imagedefinitions.json` for the ECS deploy action. Set `IMAGE_REPO_NAME` and `CONTAINER_NAME`
to match your ECR repository and task definition, and set `API_UPSTREAM` in the task definition to
the backend's internal address (for example through ECS Service Connect).

## License

[MIT](LICENSE)
