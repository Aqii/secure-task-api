# Secure Task API

A dependency-free Node.js REST API for per-user task management with JWT
authentication — the public showcase version of a project I built end to end
(NestJS + React dashboard originally; this repo is the API core in plain Node
so it runs anywhere with no install step). Published 22 December 2026.

## Security design
- Passwords hashed with `crypto.scrypt` + per-user random salt, compared with
  `timingSafeEqual`. Plain passwords are never stored.
- JWTs are HS256, signed with `JWT_SECRET` from the environment, with expiry.
  Signature and expiry are verified on every protected route.
- Every task endpoint is scoped to the token owner: another user's task id
  returns 404, so existence is not leaked.
- Input validation with clean JSON errors (400/401/404/409).

## Run
```bash
JWT_SECRET=change-me node src/server.js     # http://localhost:3000
node --test                                  # tests
docker build -t secure-task-api . && docker run -p 3000:3000 -e JWT_SECRET=change-me secure-task-api
```

## Endpoints
| Method | Path | Auth | Description |
|---|---|---|---|
| POST | /auth/register | – | Create account, returns JWT |
| POST | /auth/login | – | Log in, returns JWT |
| GET | /tasks | JWT | List my tasks |
| POST | /tasks | JWT | Create task `{title}` |
| PATCH | /tasks/:id | JWT | Update `{title?, done?}` |
| DELETE | /tasks/:id | JWT | Delete my task |
