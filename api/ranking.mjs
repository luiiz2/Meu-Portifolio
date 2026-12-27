import { createHmac, timingSafeEqual } from "node:crypto";
import { BlobPreconditionFailedError, get, put } from "@vercel/blob";

const file = process.env.PIGEON_RANKING_SCOPE === "production"
  ? "pegue-o-pombo/ranking-v1.json"
  : "pegue-o-pombo/preview-v1.json";
const playerPattern = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;
const namePattern = /^[\p{L}\p{N}][\p{L}\p{M}\p{N} ._'’-]{0,19}$/u;
const limit = 100;

function respond(body, status = 200) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

function sign(secret, player, started) {
  return createHmac("sha256", secret).update(`${file}:${player}:${started}`).digest("hex");
}

function sessionStart(secret, player, ticket) {
  if (typeof ticket !== "string" || !/^\d{13}\.[a-f0-9]{64}$/.test(ticket)) return null;
  const [timestamp, signature] = ticket.split(".");
  const started = Number(timestamp);
  const age = Date.now() - started;
  if (age < 0 || age > 24 * 60 * 60 * 1000) return null;
  const expected = sign(secret, player, started);
  return timingSafeEqual(Buffer.from(signature, "hex"), Buffer.from(expected, "hex")) ? started : null;
}

// Repete as regras de pontuação e as transições de revoada de script.js.
export function scoreMatch(events, elapsedMs) {
  if (typeof events !== "string" || !/^[cmt]{3,2048}$/.test(events)) return null;
  let round = 1;
  let remaining = 1;
  let lives = 3;
  let hits = 0;
  let combo = 0;
  let score = 0;
  let minimumMs = 0;
  let durationMs = 5200;

  for (const event of events) {
    if (!lives) return null;
    if (event === "c") {
      score += 100 * Math.min(5, 1 + Math.floor(combo / 3));
      hits++;
      combo++;
      remaining--;
      if (remaining) continue;
      minimumMs += 360;
    } else {
      lives--;
      combo = 0;
      if (event === "t") minimumMs += durationMs;
      if (!lives) continue;
      if (event === "m") continue;
      minimumMs += 660;
    }
    round++;
    remaining = round <= 3 ? 2 : 3;
    durationMs = (5.2 - 3.25 * (1 - Math.exp(-hits / 22)) + (remaining - 1) * .92) * 1000;
  }

  if (lives) return null;
  return minimumMs <= elapsedMs + 2500 && score > 0 ? score : null;
}

async function readBoard() {
  const blob = await get(file, { access: "private", useCache: false });
  if (!blob) return { entries: [], etag: null };
  const entries = await new Response(blob.stream).json();
  return { entries, etag: blob.blob.etag };
}

async function record(entry) {
  for (let attempt = 0; attempt < 5; attempt++) {
    const { entries, etag } = await readBoard();
    const previous = entries.find(row => row.player === entry.player);
    if (previous?.score >= entry.score) return "unchanged";
    const ordered = entries.filter(row => row.player !== entry.player);
    ordered.push(entry);
    ordered.sort((a, b) => b.score - a.score || a.saved - b.saved);
    const top = ordered.slice(0, limit);
    if (!top.includes(entry)) return "below";
    try {
      await put(file, JSON.stringify(top), {
        access: "private",
        contentType: "application/json",
        addRandomSuffix: false,
        allowOverwrite: Boolean(etag),
        ...(etag && { ifMatch: etag })
      });
      return "saved";
    } catch (error) {
      if (error instanceof BlobPreconditionFailedError) continue;
      if (!etag && (await readBoard()).etag) continue;
      throw error;
    }
  }
  throw new Error("Ranking ocupado");
}

export default {
  async fetch(request) {
    if (!["GET", "POST"].includes(request.method)) {
      return new Response(null, { status: 405, headers: { Allow: "GET, POST" } });
    }
    const secret = process.env.PIGEON_RANKING_SECRET;
    const storageConfigured = process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID;
    if (!secret || !storageConfigured) return respond({ error: "unavailable" }, 503);
    try {
      if (request.method === "GET") {
        const { entries } = await readBoard();
        return respond({ entries: entries.map(({ name, score }) => ({ name, score })) });
      }
      const origin = request.headers.get("origin");
      if (origin && origin !== new URL(request.url).origin) return respond({ error: "origin" }, 403);
      if (!request.headers.get("content-type")?.startsWith("application/json")) {
        return respond({ error: "format" }, 415);
      }
      if (Number(request.headers.get("content-length")) > 4096) return respond({ error: "size" }, 413);
      const json = await request.text();
      if (json.length > 4096) return respond({ error: "size" }, 413);
      let body;
      try { body = JSON.parse(json); } catch { return respond({ error: "format" }, 400); }
      if (typeof body?.player !== "string" || !playerPattern.test(body.player)) {
        return respond({ error: "player" }, 400);
      }
      if (body.action === "start") {
        const started = Date.now();
        return respond({ ticket: `${started}.${sign(secret, body.player, started)}` });
      }
      const name = typeof body.name === "string" ? body.name.normalize("NFC").trim() : "";
      if (!namePattern.test(name)) return respond({ error: "name" }, 400);
      const started = sessionStart(secret, body.player, body.ticket);
      const score = started && scoreMatch(body.events, Date.now() - started);
      if (!score) return respond({ error: "match" }, 422);
      const result = await record({ player: body.player, name, score, saved: Date.now() });
      return respond({ result });
    } catch (error) {
      console.error("Falha no ranking", error.name);
      return respond({ error: "unavailable" }, 503);
    }
  }
};
