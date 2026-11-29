// capture.mjs — renders Clash Arena's three ?shot scenes in headless Chromium
// over the DevTools protocol and saves them as the shipped screenshots.
// This Chromium build will not load plain loopback pages, so every request is
// intercepted with the Fetch domain and answered from the game files on disk.
// Usage: node capture.mjs
import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { join, extname } from "node:path";

const GAME_DIR = "/home/hatch/workspace/makefun/clash-arena/game";
const OUT_DIR = "/home/hatch/workspace/makefun/clash-arena/screenshots";
const ORIGIN = "https://clash-arena-game.example";
const POLICY = "hatch-webgl-allowed-domains-v1\nclash-arena-game.example\n";
const POLICY_FILE = "/tmp/clash-webgl-policy.txt";
writeFileSync(POLICY_FILE, POLICY);
const POLICY_SHA = createHash("sha256").update(POLICY).digest("hex");
const PORT = 9341;
const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
};
const SCENES = [
  ["start", "1-start.jpg"],
  ["play", "2-play.jpg"],
  ["end", "3-end.jpg"],
];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const chrome = spawn("/opt/meta-chromium/chrome", [
  "--headless=new", "--no-sandbox", "--disable-gpu", "--disable-dev-shm-usage",
  `--remote-debugging-port=${PORT}`, `--user-data-dir=/tmp/clash-cdp-${process.pid}`,
  `--hatch-webgl-allowed-domains-file=${POLICY_FILE}`,
  `--hatch-webgl-allowed-domains-sha256=${POLICY_SHA}`,
  "--no-first-run", "--mute-audio", "--window-size=1040,920", "about:blank",
], { stdio: "ignore" });

async function waitVersion() {
  for (let i = 0; i < 80; i += 1) {
    try {
      const r = await fetch(`http://127.0.0.1:${PORT}/json/version`);
      if (r.ok) return await r.json();
    } catch { /* not up yet */ }
    await sleep(250);
  }
  throw new Error("chromium debugging port never came up");
}

const version = await waitVersion();
const ws = new WebSocket(version.webSocketDebuggerUrl);
await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });

let msgId = 0;
const pending = new Map();
const handlers = [];
ws.onmessage = (ev) => {
  const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) {
    const { res, rej } = pending.get(m.id);
    pending.delete(m.id);
    if (m.error) rej(new Error(JSON.stringify(m.error)));
    else res(m.result);
  } else if (m.method) {
    for (const fn of handlers) fn(m);
  }
};
function send(method, params = {}, sessionId) {
  const id = ++msgId;
  return new Promise((res, rej) => {
    pending.set(id, { res, rej });
    ws.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) }));
  });
}

const problems = [];
let activeSession = null;
handlers.push(async (m) => {
  if (m.method === "Fetch.requestPaused" && m.sessionId === activeSession) {
    const { requestId, request } = m.params;
    try {
      const url = new URL(request.url);
      if (url.origin !== ORIGIN) throw new Error("foreign origin");
      let rel = decodeURIComponent(url.pathname);
      if (rel.endsWith("/")) rel += "index.html";
      const body = readFileSync(join(GAME_DIR, rel));
      await send("Fetch.fulfillRequest", {
        requestId,
        responseCode: 200,
        responseHeaders: [{ name: "Content-Type", value: MIME[extname(rel)] ?? "application/octet-stream" }],
        body: body.toString("base64"),
      }, m.sessionId);
    } catch {
      await send("Fetch.fulfillRequest", { requestId, responseCode: 404, body: "" }, m.sessionId).catch(() => {});
    }
  }
  if (m.method === "Runtime.exceptionThrown" && m.sessionId === activeSession) {
    const d = m.params.exceptionDetails;
    problems.push(`exception: ${d.exception?.description ?? d.text}`);
  }
  if (m.method === "Log.entryAdded" && m.sessionId === activeSession && m.params.entry.level === "error") {
    problems.push(`log: ${m.params.entry.text}`);
  }
});

for (const [scene, file] of SCENES) {
  const { targetId } = await send("Target.createTarget", { url: "about:blank" });
  const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });
  activeSession = sessionId;
  const S = (method, params) => send(method, params, sessionId);
  await S("Page.enable");
  await S("Runtime.enable");
  await S("Log.enable");
  await S("Emulation.setDeviceMetricsOverride", { width: 1040, height: 920, deviceScaleFactor: 1, mobile: false });
  await S("Fetch.enable", { patterns: [{ urlPattern: "*" }] });
  await S("Page.navigate", { url: `${ORIGIN}/index.html?shot=${scene}&seed=1` });
  // The staged scene replaces the placeholder banner once main.js has run.
  let ready = false;
  for (let i = 0; i < 60; i += 1) {
    const r = await S("Runtime.evaluate", {
      expression: "document.getElementById('msg') && document.getElementById('msg').textContent !== 'Press ENTER to fight!'",
      returnByValue: true,
    });
    if (r.result && r.result.value) { ready = true; break; }
    await sleep(250);
  }
  if (!ready) problems.push(`${scene}: staged banner never appeared`);
  await sleep(250);
  const shot = await S("Page.captureScreenshot", { format: "jpeg", quality: 82, fromSurface: true });
  const out = join(OUT_DIR, file);
  writeFileSync(out, Buffer.from(shot.data, "base64"));
  console.log(`${scene}: wrote ${out}`);
  await send("Target.closeTarget", { targetId });
  activeSession = null;
}

chrome.kill();
if (problems.length) {
  console.error("PROBLEMS:\n" + problems.join("\n"));
  process.exitCode = 1;
} else {
  console.log("all scenes rendered cleanly");
}
