# Running the platform on your own machine

Two supported paths. Use **Docker** if you want to click around; use **manual** if you are
developing the backend and want fast rebuilds.

Requires: Docker Desktop (or Docker Engine + Compose v2), Node.js 22, and — for the manual
backend path — JDK 21 and Maven.

### Windows: `'docker' is not recognized`

Docker Desktop puts `docker.exe` in `C:\Program Files\Docker\Docker\resources\bin`, and that
directory reaches `PATH` only after Docker Desktop has started once — and only for command
prompts opened *afterwards*. A terminal that was already open, or a machine where Docker Desktop
has never been launched, reports `'docker' is not recognized` while the binary sits there.

Check the binary exists:

```bat
dir "C:\Program Files\Docker\Docker\resources\bin\docker.exe"
```

If it does, start the engine and fix the path for the current window:

```bat
start "" "C:\Program Files\Docker\Docker\Docker Desktop.exe"
set PATH=%PATH%;C:\Program Files\Docker\Docker\resources\bin
docker version
```

`docker version` must print both `Client:` and `Server:`. Client alone means the engine is still
booting — wait a minute. `set PATH` lasts only for that window; to make it permanent, add the
directory in *System Properties → Environment Variables → Path* (prefer the GUI over
`setx PATH "%PATH%;..."`, which truncates a long `PATH`), then open a new terminal.

If the binary is **not** there, the installation is incomplete: launch Docker Desktop and use
*Settings → Troubleshoot → Reset to factory defaults*, or reinstall.

### Windows: many built-in commands are "not recognized"

`curl`, `findstr` and even `powershell` live in `C:\Windows\System32`. If several of them fail
from a command prompt while the machine is plainly working, the problem is not Docker or Node — it
is that `C:\Windows\System32` is missing from `PATH`. Anything installed afterwards inherits the
broken `PATH` too.

Test it in the same window:

```bat
set PATH=%PATH%;C:\Windows\System32
curl.exe http://localhost:8080/actuator/health
```

If that works, fix it permanently through *System Properties → Environment Variables → Path* —
add `C:\Windows\System32` if it is absent — and open a new terminal. Note that the Docker
commands earlier in this guide need both directories: `System32` for `curl` and
`...\Docker\resources\bin` for `docker`.

In PowerShell, `powershell` is not a command — you are already in it. Run
`Invoke-RestMethod http://localhost:8080/actuator/health` directly.

---

## Path A — Docker (fastest way to see the UI)

PostgreSQL and the API run in containers. The Angular dev server runs on the host so it keeps its
fast rebuild loop.

Every command below runs **from the repository root** — the folder that contains
`backend/`, `frontend/` and `infrastructure/`. The `-f` flag points Docker at the compose
file; it does not change the directory the command runs in, so `infrastructure/docker/...`
must be a path relative to the root.

```bash
git clone https://github.com/bksolutionsofficial-lab/karachi-ngo-platform.git
cd karachi-ngo-platform          # ← repository root, not infrastructure/docker

# 1. Start PostgreSQL and the API.
docker compose -f infrastructure/docker/docker-compose.yml up -d --build

# 2. Wait for the API to answer (first build downloads Maven dependencies, ~2-5 min).
curl -s http://localhost:8080/actuator/health
# → {"status":"UP"}
```

```bash
# 3. Frontend, in a second terminal.
cd frontend
npm ci
npm start
# → http://localhost:4200
```

### Sign in

| | |
|---|---|
| URL | <http://localhost:4200/admin/login> |
| Email | `admin@ngo.local` |
| Password | `ChangeMe-Local-Only-1!` |

You are forced to change the password on first sign-in — that is the seeded
`must-change-password` flag, not a bug.

Override any of it before first start, in `infrastructure/docker/.env`:

```env
BOOTSTRAP_ADMIN_EMAIL=you@example.com
BOOTSTRAP_ADMIN_PASSWORD=Something-Strong-1!
POSTGRES_PASSWORD=change-me-local-only
JWT_SECRET=                       # blank is fine locally — see below
```

### Why the admin is created at all

`BootstrapSeeder` runs **only** when the `app_user` table is empty *and*
`BOOTSTRAP_ADMIN_EMAIL` is set. Without the second condition it logs a warning and creates
nothing, leaving a working API you cannot sign in to. `docker-compose.yml` therefore supplies a
default local admin. It is a development credential and is overridable.

### Why `JWT_SECRET` can stay blank

`JwtService` generates an ephemeral 48-byte signing key when the secret is blank, and logs
`Using an ephemeral JWT signing key — development only`. That is fine locally: restarting the API
invalidates issued tokens, which you will notice as a re-login. The `prod` and `staging` profiles
refuse to start without a real secret (`StartupSecurityValidator`), so this cannot reach a
deployment by accident.

---

## Path B — Manual (backend without Docker)

Useful when you are changing Java and want `mvn spring-boot:run` rather than an image rebuild.

```bash
# 1. PostgreSQL 16 — either Docker just for the database...
docker compose -f infrastructure/docker/docker-compose.yml up -d postgres

# ...or a local install. Then create the database:
createdb -U postgres ngo_platform
```

```bash
# 2. Backend.
cd backend
cp .env.example .env        # then edit the values you care about
set -a && . ./.env && set +a

export SPRING_DATASOURCE_URL=jdbc:postgresql://localhost:5432/ngo_platform
export SPRING_DATASOURCE_USERNAME=postgres
export SPRING_DATASOURCE_PASSWORD=postgres
export BOOTSTRAP_ADMIN_EMAIL=admin@ngo.local
export BOOTSTRAP_ADMIN_PASSWORD='ChangeMe-Local-Only-1!'

mvn spring-boot:run
# profile `local` is the default (application.yml sets app.profiles.default: local)
```

```bash
# 3. Frontend.
cd frontend && npm ci && npm start   # http://localhost:4200
```

The dev server proxies `/api` → `http://localhost:8080` (`src/proxy.conf.json`), and
`apiBaseUrl` is the relative `/api/v1` in every environment, so there is no CORS traffic and no
URL to edit.

---

## What to look at

**Public site** — <http://localhost:4200>

| Page | Note |
|---|---|
| `/` | Hero, stats, programmes, campaigns, news. Statistics are aggregated from the database; with no donations recorded the counters are zero, not invented. |
| `/programs`, `/projects`, `/campaigns` | Seeded `[Sample]` content — replace it from the admin panel. |
| `/impact`, `/annual-reports` | Empty until a metric is published or a report is uploaded. |
| `/privacy-policy`, `/terms-and-conditions` | CMS-managed legal pages, seeded as templates. |
| `/admin/login` | Use the credentials above. |

Every public route, if you want the list rather than the highlights:

```
/  /about  /mission-vision  /our-story  /our-team
/programs  /programs/:slug  /projects  /projects/:slug
/campaigns  /campaigns/:slug  /success-stories  /impact
/news  /news/:slug  /events  /events/:slug  /gallery
/annual-reports  /financial-transparency  /donation-information
/volunteer  /partner  /contact
/privacy-policy  /terms-and-conditions  /legal/:slug
/pages/:slug  /search
```

**Admin panel** — <http://localhost:4200/admin>

Start at the dashboard, then try: Users → Roles (the permission matrix), CMS → Pages, Media
(upload a file), Donations (record one, then verify it and watch the public counter change),
Settings (branding — change the primary colour and reload the public site), Audit log.

**API docs** — <http://localhost:8080/swagger-ui.html> and the raw spec at
<http://localhost:8080/v3/api-docs>.

---

## Running the tests

```bash
# Backend: unit tests + Testcontainers integration tests (Docker must be running).
cd backend && mvn verify

# Just the fast unit tests.
cd backend && mvn test

# Frontend.
cd frontend && npm test

# What CI runs.
cd frontend && npx prettier --check "src/**/*.{ts,html,scss}" && npx ng build

# Everything that can be checked without a browser.
cd frontend && npm run verify
#   check:tokens  every var(--…) resolves
#   check:routes  every in-app URL reaches a declared route
#   build         compiles
```

### Why `check:routes` exists, and why a 200 proves nothing

The dev server serves `index.html` for every path, so `curl` against a route returns **200 whether
or not that route exists** — Angular then renders the not-found component. Sweeping URLs with
`curl` and reading the status codes therefore verifies that the server is up and nothing more; it
was true four separate times that a dead link looked healthy.

`scripts/check-routes.mjs` compares the route table against every `routerLink`, every seeded
navigation and CTA path, and the paths a Settings row can hold. It exits 1 on a URL that would land
on the 404 page. Break a link deliberately and run it to see that it does.

`mvn verify` needs Docker: the integration test starts a `postgres:16-alpine` container rather than
using H2, because the schema relies on `jsonb`, partial indexes and check constraints that an
in-memory database would not validate.

---

## Troubleshooting

| Symptom | Cause |
|---|---|
| `'docker' is not recognized` on Windows | The CLI is installed but its directory is not on `PATH` for this terminal — see the Windows section at the top. |
| `curl`, `findstr`, `powershell` all "not recognized" | `C:\Windows\System32` is missing from `PATH`; every later installer inherits the same broken `PATH`. See the Windows sections at the top. |
| API exits with `JWT_SECRET must be provided when running the staging or production profile` | The container defaults to `prod`. Compose sets `SPRING_PROFILES_ACTIVE: local`; if you run the Dockerfile directly, pass `-e SPRING_PROFILES_ACTIVE=local` or supply a real secret. |
| `no such file or directory: infrastructure/docker/docker-compose.yml` | You are not in the repository root. `cd` to the folder containing `backend/` and `frontend/`, or run `docker compose -f docker-compose.yml up` from inside `infrastructure/docker/`. |
| `curl /actuator/health` never answers | First build resolves every Maven dependency and pulls `maven:3.9-eclipse-temurin-21-alpine` and `eclipse-temurin:21-jre-alpine` — several hundred MB on a cold machine. `docker compose logs -f api` to watch it. |
| Login says invalid credentials | The seed only runs on an empty `app_user` table. Change the values, then `docker compose down -v` (deletes the database) and start again. |
| `npm start` loads but every request 404s | The backend is not up, or is on a different port than `src/proxy.conf.json` expects. |
| Uploads disappear after a restart | `STORAGE_PROVIDER: LOCAL` writes into the container. Known issue KI-06 — mount a volume, or configure S3. |
| Password reset email never arrives | `MAIL_ENABLED=false` logs the link to the console instead of sending it. Look in `docker compose logs api`. |
| `mvn verify` fails starting a container | Docker is not running, or the daemon socket is unavailable to your user. |

Reset everything and start clean:

```bash
docker compose -f infrastructure/docker/docker-compose.yml down -v
```
