// Horizon Root Odyssey — small API for the static site.
//
// Two routes, no dependencies, Node 20 or newer:
//   POST /api/waitlist  { "email": "you@example.com" }
//   POST /api/contact   { "name": "...", "email": "...", "message": "..." }
//
// This is not deployed. The site on GitHub Pages stays static and uses
// FormSubmit for the waitlist. Run this server when you want the form to reach
// your own endpoint instead; see README.md in this folder.
//
// Where signups go: if WAITLIST_WEBHOOK_URL is set, each signup is POSTed to it
// as JSON (a Discord/Slack/automation webhook, or a form service). Otherwise
// the signup is appended to a JSONL file at DATA_FILE. Nothing else is stored,
// and no IP address or cookie is written.

"use strict";

const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");

const PORT = Number(process.env.PORT || 8080);
const HOST = process.env.HOST || "0.0.0.0";
const DATA_FILE = process.env.DATA_FILE || path.join(__dirname, "data", "waitlist.jsonl");
const CONTACT_FILE = process.env.CONTACT_FILE || path.join(__dirname, "data", "contact.jsonl");
const WEBHOOK = process.env.WAITLIST_WEBHOOK_URL || "";
const ALLOWED_ORIGIN = process.env.ALLOWED_ORIGIN || "https://horizonrootodyssey.github.io";
const MAX_BODY = 8 * 1024;

// A small in-memory limit: 10 requests per address per 10 minutes. It resets
// when the process restarts and is shared by every client behind the server.
const WINDOW_MS = 10 * 60 * 1000;
const LIMIT = 10;
const hits = new Map();

function rateLimited(key) {
  const now = Date.now();
  const entry = hits.get(key);
  if (!entry || now - entry.start > WINDOW_MS) {
    hits.set(key, { start: now, count: 1 });
    return false;
  }
  entry.count += 1;
  return entry.count > LIMIT;
}

setInterval(() => {
  const now = Date.now();
  for (const [key, entry] of hits) {
    if (now - entry.start > WINDOW_MS) hits.delete(key);
  }
}, WINDOW_MS).unref();

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function send(res, status, body, headers) {
  const payload = JSON.stringify(body);
  res.writeHead(status, Object.assign({
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(payload),
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff"
  }, headers || {}));
  res.end(payload);
}

function cors(req) {
  const origin = req.headers.origin || "";
  if (origin === ALLOWED_ORIGIN) {
    return {
      "Access-Control-Allow-Origin": origin,
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      "Access-Control-Max-Age": "86400",
      Vary: "Origin"
    };
  }
  return { Vary: "Origin" };
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on("data", (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY) {
        reject(new Error("too large"));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => {
      const text = Buffer.concat(chunks).toString("utf8");
      if (!text) return resolve({});
      try {
        const value = JSON.parse(text);
        if (!value || typeof value !== "object" || Array.isArray(value)) {
          return reject(new Error("not an object"));
        }
        resolve(value);
      } catch {
        reject(new Error("bad json"));
      }
    });
    req.on("error", reject);
  });
}

function clean(value, max) {
  if (typeof value !== "string") return "";
  return value.replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, max);
}

async function append(file, record) {
  await fs.promises.mkdir(path.dirname(file), { recursive: true });
  await fs.promises.appendFile(file, JSON.stringify(record) + "\n", { mode: 0o600 });
}

async function handleWaitlist(req, res, origin) {
  const body = await readJson(req);
  const email = clean(body.email, 254).toLowerCase();

  if (!EMAIL.test(email)) {
    return send(res, 400, { ok: false, error: "Enter a valid email address." }, cors(req));
  }

  const record = { email, at: new Date().toISOString(), source: clean(body.source, 40) || "site" };

  if (WEBHOOK) {
    const reply = await fetch(WEBHOOK, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: `Oasis waitlist: ${email}`, record })
    });
    if (!reply.ok) {
      return send(res, 502, { ok: false, error: "The waitlist service did not accept the signup." }, cors(req));
    }
  } else {
    await append(DATA_FILE, record);
  }

  return send(res, 202, { ok: true, message: "You are on the list." }, cors(req));
}

async function handleContact(req, res) {
  const body = await readJson(req);
  const name = clean(body.name, 100);
  const email = clean(body.email, 254).toLowerCase();
  const message = clean(body.message, 4000);

  if (!EMAIL.test(email) || message.length < 10) {
    return send(res, 400, { ok: false, error: "A valid email and a message of 10 characters or more are required." }, cors(req));
  }

  await append(CONTACT_FILE, { name, email, message, at: new Date().toISOString() });
  return send(res, 202, { ok: true, message: "Message received." }, cors(req));
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost");

  if (req.method === "OPTIONS") {
    res.writeHead(204, cors(req));
    return res.end();
  }

  if (url.pathname === "/health") {
    return send(res, 200, { ok: true });
  }

  if (url.pathname !== "/api/waitlist" && url.pathname !== "/api/contact") {
    return send(res, 404, { ok: false, error: "Not found." });
  }

  if (req.method !== "POST") {
    return send(res, 405, { ok: false, error: "Use POST." }, { Allow: "POST, OPTIONS" });
  }

  const key = req.socket.remoteAddress || "unknown";
  if (rateLimited(key)) {
    return send(res, 429, { ok: false, error: "Too many requests. Try again later." });
  }

  try {
    if (url.pathname === "/api/waitlist") return await handleWaitlist(req, res);
    return await handleContact(req, res);
  } catch (error) {
    const tooLarge = error && error.message === "too large";
    return send(res, tooLarge ? 413 : 400, {
      ok: false,
      error: tooLarge ? "The request is too large." : "Send a JSON object."
    });
  }
});

server.listen(PORT, HOST, () => {
  console.log(`HRO API on http://${HOST}:${PORT}`);
  console.log(`Waitlist target: ${WEBHOOK ? "webhook" : DATA_FILE}`);
});
