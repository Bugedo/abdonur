# Admin panel access — Abdonur

Copy this file to `CREDENCIALES_ADMIN.md` in the same folder and fill in real values.

**This example file can be committed. The file with real passwords is in `.gitignore`.**

Each account's password is read from its own environment variable — there is no
shared/default password. An account with no matching env var set simply cannot
log in (fails closed). Set these in Vercel project settings (and in `.env.local`
for local dev).

---

## Entry URL

- Production: https://abdonur.vercel.app/admin
- Local: http://localhost:3000/admin

## Super Admin

| Field | Value |
|-------|-------|
| Username | `admin` |
| Env var | `ADMIN_SUPER_PASSWORD` |
| Password | *(fill in locally)* |

## Branches

| Branch | Username | Env var | Password |
|----------|---------|---------|------------|
| San Vicente (incluye Nueva Córdoba) | `sanvicente` | `ADMIN_PASSWORD_SAN_VICENTE` | *(fill in)* |
| Alta Córdoba | `altacordoba` | `ADMIN_PASSWORD_ALTA_CORDOBA` | *(fill in)* |
| Alberdi | `alberdi` | `ADMIN_PASSWORD_ALBERDI` | *(fill in)* |
| Marqués | `marques` | `ADMIN_PASSWORD_MARQUES` | *(fill in)* |
| Gral. Pueyrredón | `pueyrredon` | `ADMIN_PASSWORD_PUEYRREDON` | *(fill in)* |

Nueva Córdoba has no login of its own — its orders and WhatsApp route to San
Vicente, so it has no `ADMIN_PASSWORD_NUEVA_CORDOBA` entry.

Also required in every environment (local + Vercel):

| Env var | Purpose |
|---------|---------|
| `ADMIN_SESSION_SECRET` | Signs the admin session cookie. The app refuses to start signing sessions in production without it. |
