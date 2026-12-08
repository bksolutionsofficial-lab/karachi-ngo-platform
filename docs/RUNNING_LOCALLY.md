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

## Path B — Your JDK, container only for the database

**Use this if you have Java and want the API on your machine.** It is the fastest loop while
changing Java: `spring-boot:run` restarts in seconds, where the Docker path rebuilds an image.
The only container is PostgreSQL.

Requires **JDK 21** (the build sets `<release>21</release>`, so a 17 will not compile it) and
Maven, or the Maven wrapper if one is present.

### One command

```bash
./backend/run-local.sh
```

It checks your JDK and Maven, starts only Postgres, waits for it, creates the database if the
volume is older than the compose file, and runs the API with the right environment. The first run
executes Flyway V1–V6, which takes a few seconds.

Variants:

```bash
./backend/run-local.sh --db-only     # start Postgres and stop — for running the app from your IDE
./backend/run-local.sh --no-docker   # use a PostgreSQL you already run on 5432
```

For the IDE path: run `NgoPlatformApplication` with the `local` profile and these values —

| | |
|---|---|
| URL | `jdbc:postgresql://localhost:5432/ngo_platform` |
| User | `ngo_app` |
| Password | `change-me-local-only` |

**The user is `ngo_app`, not `postgres`.** The compose file creates `ngo_app`
(`POSTGRES_USER`), and connecting as `postgres` gives `password authentication failed` — which
reads like a database fault and is really a wrong username. If you create the database yourself
with `createdb`, create the role too:

```sql
CREATE ROLE ngo_app LOGIN PASSWORD 'change-me-local-only';
CREATE DATABASE ngo_platform OWNER ngo_app;
```

### What the script sets

For reference, if you would rather run Maven yourself, these are the variables it exports:

```bash
export SPRING_PROFILES_ACTIVE=local
export SPRING_DATASOURCE_URL=jdbc:postgresql://localhost:5432/ngo_platform
export SPRING_DATASOURCE_USERNAME=ngo_app
export SPRING_DATASOURCE_PASSWORD=change-me-local-only
export BOOTSTRAP_ADMIN_EMAIL=admin@ngo.local
export BOOTSTRAP_ADMIN_PASSWORD='ChangeMe-Local-Only-1!'
export JWT_SECRET=          # blank is correct locally; see below

cd backend && mvn spring-boot:run
```

`JWT_SECRET` blank is not a mistake: `JwtService` generates an ephemeral 48-byte key and logs
`Using an ephemeral JWT signing key — development only`. Restarting the API invalidates issued
tokens, which you notice as a re-login. `prod` and `staging` refuse to start without a real
secret, so this cannot reach a deployment by accident.

### Frontend

```bash
cd frontend && npm ci && npm start   # http://localhost:4200
```

The dev server proxies `/api` → `http://localhost:8080` (`src/proxy.conf.json`), and
`apiBaseUrl` is the relative `/api/v1` in every environment, so there is no CORS traffic and no
URL to edit.

### Running the backend tests

`mvn test` needs only the JDK. `mvn verify` additionally runs the `*IT` integration tests, and
those need a **running Docker daemon** — not just the CLI — because they start `postgres:16-alpine`
rather than using H2. The schema relies on `jsonb`, partial indexes and check constraints, which an
in-memory database would not validate.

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
| `password authentication failed for user "postgres"` | The database role is `ngo_app`, not `postgres`. Compose creates it from `POSTGRES_USER`. See Path B. |
| `release version 21 not supported` / `invalid target release: 21` | Your JDK is older than 21. `java -version` in the same terminal you run Maven from — a JDK on `PATH` from another terminal is not the one Maven sees. |
| `FATAL: database "ngo_platform" does not exist` | The Postgres volume predates the compose file and the entrypoint only creates the database on first boot: `docker compose -f infrastructure/docker/docker-compose.yml exec postgres createdb -U ngo_app ngo_platform`. |
| `mvn verify` fails for a container-starting test | Testcontainers needs a running daemon, not just the CLI. `docker info` must print `Server:` as well as `Client:`. |
| Uploads disappear after a restart | `STORAGE_PROVIDER: LOCAL` writes into the container. Known issue KI-06 — mount a volume, or configure S3. |
| Password reset email never arrives | `MAIL_ENABLED=false` logs the link to the console instead of sending it. Look in `docker compose logs api`. |
| `mvn verify` fails starting a container | Docker is not running, or the daemon socket is unavailable to your user. |
| `ps` shows `Up 1 second` on a container created minutes ago, and `/actuator/health` gives `ERR_EMPTY_RESPONSE` | The API is crash-looping. `restart: unless-stopped` restarts it on every failure, so the up-time never grows. Run `./scripts/why-is-the-api-down.sh` — it prints the exception and any failed migration. |
| `Migration checksum mismatch for migration 9` | A migration file was edited **after** it had been applied. Flyway compares its recorded checksum with the file's and stops, because the database's schema is the result of the file as it stood. **Restore the file and add a new migration** — see ADR-013. Deleting the history row is the wrong fix: it re-applies statements against rows that already exist. |
| `Validate failed: Detected failed migration to version 9` | A migration aborted part-way. Flyway never rolls back, so it records the attempt as failed and refuses every later start. Flyway cannot tell whether the schema matches what the script expects. `./scripts/repair-failed-migration.sh` clears the row so the migration runs again. Every statement in the content migrations is keyed on a slug, so a half-applied run is safe to repeat. |
| A migration failed on the machine but passed in CI | CI starts from an empty database, so it never sees a *previously* failed migration, and never sees a checksum it can disagree with. Local runs keep the volume and therefore the old history. This is the difference, and it is why the first symptom is a container that will not stay up rather than a failing test. `SchemaValidationIT.appliedChecksumsMatch` now catches the checksum half of this before it reaches a start-up. |

Reset everything and start clean:

```bash
docker compose -f infrastructure/docker/docker-compose.yml down -v
```
