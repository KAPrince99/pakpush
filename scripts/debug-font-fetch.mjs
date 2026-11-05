import { appendFileSync } from "node:fs";
import { lookup } from "node:dns/promises";

const LOG_PATH = "c:\\Users\\BLUEWAVE COMP\\projects\\pakstudios\\.cursor\\debug-cdc46f.log";
const ENDPOINT = "http://127.0.0.1:7540/ingest/faa147ba-8f95-40d2-8986-ebadf869f56d";
const SESSION = "cdc46f";

async function log(hypothesisId, location, message, data) {
  const payload = {
    sessionId: SESSION,
    runId: "font-fetch-pre",
    hypothesisId,
    location,
    message,
    data,
    timestamp: Date.now(),
  };
  appendFileSync(LOG_PATH, `${JSON.stringify(payload)}\n`);
  await fetch(ENDPOINT, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Debug-Session-Id": SESSION,
    },
    body: JSON.stringify(payload),
  }).catch(() => {});
}

async function probe(url, timeoutMs = 8000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const started = Date.now();
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      redirect: "follow",
      headers: { "User-Agent": "pakstudios-font-debug/1.0" },
    });
    const text = await res.text();
    return {
      ok: res.ok,
      status: res.status,
      ms: Date.now() - started,
      bytes: text.length,
      snippet: text.slice(0, 120),
    };
  } catch (error) {
    return {
      ok: false,
      status: 0,
      ms: Date.now() - started,
      errorName: error?.name ?? "Error",
      errorMessage: String(error?.message ?? error),
    };
  } finally {
    clearTimeout(timer);
  }
}

const geistCss =
  "https://fonts.googleapis.com/css2?family=Geist:wght@100..900&display=swap";
const geistMonoCss =
  "https://fonts.googleapis.com/css2?family=Geist+Mono:wght@100..900&display=swap";

// #region agent log
await log("A", "debug-font-fetch.mjs:dns", "DNS lookup fonts.googleapis.com", {
  ...(await lookup("fonts.googleapis.com")
    .then((r) => ({ resolved: true, address: r.address, family: r.family }))
    .catch((e) => ({ resolved: false, errorMessage: String(e?.message ?? e) }))),
});

await log("E", "debug-font-fetch.mjs:internet", "General HTTPS probe example.com", {
  ...(await probe("https://example.com/")),
});

await log("B", "debug-font-fetch.mjs:fonts-root", "HTTPS probe fonts.googleapis.com root", {
  ...(await probe("https://fonts.googleapis.com/")),
});

await log("C", "debug-font-fetch.mjs:geist", "Fetch Geist CSS used by next/font", {
  ...(await probe(geistCss)),
});

await log("D", "debug-font-fetch.mjs:geist-mono", "Fetch Geist Mono CSS used by next/font", {
  ...(await probe(geistMonoCss)),
});
// #endregion

console.log("Font fetch diagnostics written to .cursor/debug-cdc46f.log");
