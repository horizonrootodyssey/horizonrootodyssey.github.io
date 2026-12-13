// Cloudflare Workers version of the same two routes.
// Test it first with `npx wrangler dev`; deploy with `npx wrangler deploy`.
//
// The Worker has no disk, so a signup must go to a webhook. Set the variables in
// the Workers dashboard: WAITLIST_WEBHOOK_URL (required), ALLOWED_ORIGIN.

export default {
  async fetch(request, env) {
    const allowed = env.ALLOWED_ORIGIN || "https://horizonrootodyssey.github.io";
    const url = new URL(request.url);
    const cors = {
      "Access-Control-Allow-Origin": allowed,
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      Vary: "Origin"
    };

    const json = (status, body) =>
      new Response(JSON.stringify(body), {
        status,
        headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...cors }
      });

    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
    if (url.pathname === "/health") return json(200, { ok: true });
    if (request.method !== "POST") return json(405, { ok: false, error: "Use POST." });
    if (url.pathname !== "/api/waitlist" && url.pathname !== "/api/contact") {
      return json(404, { ok: false, error: "Not found." });
    }

    let body;
    try {
      body = await request.json();
    } catch {
      return json(400, { ok: false, error: "Send a JSON object." });
    }

    const text = (value, max) =>
      typeof value === "string" ? value.replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, max) : "";
    const email = text(body.email, 254).toLowerCase();
    const valid = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);

    if (url.pathname === "/api/waitlist") {
      if (!valid) return json(400, { ok: false, error: "Enter a valid email address." });

      if (!env.WAITLIST_WEBHOOK_URL) {
        return json(503, { ok: false, error: "The waitlist has no destination configured." });
      }

      const reply = await fetch(env.WAITLIST_WEBHOOK_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: `Oasis waitlist: ${email}`, record: { email, at: new Date().toISOString() } })
      });

      if (!reply.ok) return json(502, { ok: false, error: "The waitlist service did not accept the signup." });
      return json(202, { ok: true, message: "You are on the list." });
    }

    const message = text(body.message, 4000);
    if (!valid || message.length < 10) {
      return json(400, { ok: false, error: "A valid email and a message of 10 characters or more are required." });
    }
    if (!env.WAITLIST_WEBHOOK_URL) {
      return json(503, { ok: false, error: "The contact route has no destination configured." });
    }

    const reply = await fetch(env.WAITLIST_WEBHOOK_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        text: `HRO contact from ${email}`,
        record: { name: text(body.name, 100), email, message, at: new Date().toISOString() }
      })
    });

    if (!reply.ok) return json(502, { ok: false, error: "The message service did not accept the message." });
    return json(202, { ok: true, message: "Message received." });
  }
};
