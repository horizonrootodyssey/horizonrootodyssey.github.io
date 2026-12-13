# HRO API (waitlist and contact)

A small Node API for this site. Two routes, no dependencies:

- `POST /api/waitlist` with `{ "email": "you@example.com" }`
- `POST /api/contact` with `{ "name": "...", "email": "...", "message": "..." }`
- `GET /health` for a health check

It is **not deployed**. The public site is static and its waitlist uses
FormSubmit, so nothing here is needed for the site to work today. Use it when
you want the form to reach your own endpoint.

## Run it locally

```bash
cd server
node server.js
```

Then test it:

```bash
curl -sS -X POST http://localhost:8080/api/waitlist \
  -H 'Content-Type: application/json' \
  -d '{"email":"test@example.com"}'
```

Signups are appended to `server/data/waitlist.jsonl` when no webhook is set.
Contact messages go to `server/data/contact.jsonl`. Delete that folder to clear
it. The folder is in `.gitignore`; do not commit it.

## Settings

| Variable | Default | Meaning |
|---|---|---|
| `PORT` | `8080` | Port to listen on |
| `HOST` | `0.0.0.0` | Address to bind |
| `WAITLIST_WEBHOOK_URL` | empty | If set, every signup and message is POSTed here as JSON instead of written to disk |
| `DATA_FILE` | `server/data/waitlist.jsonl` | Where signups are written |
| `CONTACT_FILE` | `server/data/contact.jsonl` | Where messages are written |
| `ALLOWED_ORIGIN` | `https://horizonrootodyssey.github.io` | The only site allowed by CORS |

Set the webhook to a form service, an automation, or a chat webhook. With no
webhook, the JSONL files are the only store, so a host without a persistent disk
loses them on restart.

## Deploy on Railway

1. Push this repository. Railway reads `server/package.json` and runs `npm start`.
2. Create a project in Railway and choose Deploy from GitHub repo.
3. Set the root directory to `server`.
4. Add the variables you need, at least `WAITLIST_WEBHOOK_URL` or a volume for
   `DATA_FILE`.
5. Deploy, then check `https://<your-service>.up.railway.app/health`.
6. Set `ALLOWED_ORIGIN` to your site, for example
   `https://horizonrootodyssey.github.io`.

## Deploy on Cloudflare Workers

`worker.js` has the same two routes as a Worker module. A Worker has no disk, so
`WAITLIST_WEBHOOK_URL` is required there.

```bash
cd server
npx wrangler dev worker.js      # try it on your machine
npx wrangler deploy worker.js   # deploy
```

Add `WAITLIST_WEBHOOK_URL` and `ALLOWED_ORIGIN` in the Workers dashboard under
Settings, then Variables.

## Point the site at this API

Open `waitlist.html` and `index.html`, find the waitlist form, and change:

```html
<form class="waitlist-form" action="https://your-api.example.com/api/waitlist" method="post">
```

Then in `main.js` replace the FormSubmit handler with a `fetch` to that address,
or keep FormSubmit. Do not do both for the same form.

## Limits you should know

- The rate limit is in memory: 10 requests per address per 10 minutes, shared by
  everyone behind the proxy. It resets when the process restarts.
- There is no email confirmation, no unsubscribe link and no duplicate check.
  The JSONL file can hold the same address twice.
- No authentication. Anyone who finds the URL can post to it.
- Errors are plain JSON with `ok: false` and one sentence.
