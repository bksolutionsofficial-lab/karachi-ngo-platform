# Local development stack

```bash
cp .env.example .env          # then set POSTGRES_PASSWORD and JWT_SECRET
docker compose up --build
```

The API comes up on <http://localhost:8080>, PostgreSQL on 5432.

## Why the secrets are not in the file

`docker-compose.yml` used to ship `JWT_SECRET` and `SPRING_DATASOURCE_PASSWORD` as
literal defaults. They were obviously development values — the keys decoded to
strings containing `dev-only` and `change-me` — but a credential committed to source
control is a credential, and the person who copies this file to a staging host does
not necessarily change it.

Both now come from the environment, and `JWT_SECRET` has no fallback: the
application refuses to start under the `prod` profile without a real one
(`StartupSecurityValidator`), so a forgotten value fails loudly instead of signing
tokens with a key that is public on GitHub.

Generate a key:

```bash
openssl rand -base64 48
```
