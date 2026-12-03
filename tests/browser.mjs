import { createServer } from "node:http";
import { spawn } from "node:child_process";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, extname } from "node:path";
import assert from "node:assert/strict";
const profile = await mkdtemp(join(tmpdir(), "camera-browser-"));
const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url, "http://localhost");
    if (!url.pathname.startsWith("/camera-practice/")) throw Error();
    const path = "dist/" + (url.pathname.slice(17) || "index.html");
    const data = await readFile(path);
    res.setHeader(
      "content-type",
      {
        ".js": "application/javascript",
        ".html": "text/html; charset=utf-8",
        ".css": "text/css",
      }[extname(path)] ?? "application/octet-stream",
    );
    res.end(data);
  } catch {
    res.writeHead(404);
    res.end();
  }
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const base = "http://127.0.0.1:" + server.address().port + "/camera-practice/";
const browser = spawn(
  process.env.BROWSER_PATH ??
    "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  [
    "--headless",
    "--disable-gpu",
    "--no-sandbox",
    "--disable-software-rasterizer",
    "--no-first-run",
    "--disable-background-networking",
    "--remote-debugging-port=0",
    "--user-data-dir=" + profile,
    "about:blank",
  ],
  { stdio: "ignore", windowsHide: true },
);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let ws;
try {
  let port;
  for (let i = 0; i < 100 && !port; i++) {
    try {
      port = parseInt(
        await readFile(join(profile, "DevToolsActivePort"), "utf8"),
      );
    } catch {
      await sleep(100);
    }
  }
  const tabs = await (
    await fetch("http://127.0.0.1:" + port + "/json/list")
  ).json();
  ws = new WebSocket(tabs.find((t) => t.type === "page").webSocketDebuggerUrl);
  await new Promise((r) => (ws.onopen = r));
  let id = 0;
  const requests = new Map(),
    errors = [];
  ws.onmessage = (e) => {
    const d = JSON.parse(e.data);
    if (d.id) {
      requests.get(d.id)?.(d);
      requests.delete(d.id);
    }
    if (d.method === "Runtime.exceptionThrown")
      errors.push(d.params.exceptionDetails.exception?.description);
  };
  const call = (method, params = {}) =>
    new Promise((r, j) => {
      requests.set(++id, (d) =>
        d.error ? j(Error(d.error.message)) : r(d.result),
      );
      ws.send(JSON.stringify({ id, method, params }));
    });
  const test = async (expression) =>
    (await call("Runtime.evaluate", { expression, returnByValue: true })).result
      .value;
  async function until(expression) {
    for (let i = 0; i < 90; i++) {
      if (await test("Boolean(" + expression + ")")) return;
      await sleep(100);
    }
    throw Error(expression + " " + errors);
  }
  await call("Runtime.enable");
  await call("Page.navigate", { url: base });
  await until("document.querySelector('h1')?.innerText==='학습 대시보드'");
  for (const [page, title] of [
    ["learn/basics", "카메라의 기본 원리"],
    ["camera", "가상 카메라 스튜디오"],
    ["gallery", "촬영 갤러리"],
    ["compare", "비교 실험실"],
    ["editor", "사진 보정실"],
    ["tools", "촬영 계산기"],
    ["missions", "실전 미션"],
  ]) {
    await test("location.hash=" + JSON.stringify("/" + page));
    await until(
      "document.querySelector('h1')?.innerText===" + JSON.stringify(title),
    );
    if (page === "camera") {
      await test(
        "[...document.querySelectorAll('button')].find(b=>b.textContent.includes('●')).click()",
      );
      await until(
        "document.querySelector('[role=status]')?.textContent.includes('저장했습니다')",
      );
    }
    if (page === "gallery")
      await until("document.querySelector('.thumbs img')");
    if (page === "editor") {
      await until("document.querySelector('canvas')?.width===800");
      await test(
        `(()=>{const c=document.createElement('canvas');c.width=12;c.height=8;c.toBlob(b=>{const dt=new DataTransfer();dt.items.add(new File([b],'fixture.png',{type:'image/png'}));const input=document.querySelector('input[type=file]');input.files=dt.files;input.dispatchEvent(new Event('change',{bubbles:true}))});return true})()`,
      );
      await until("document.querySelector('canvas').width===12");
      await test(
        `(()=>{HTMLAnchorElement.prototype.click=function(){window.exported=this.href};[...document.querySelectorAll('button')].find(b=>b.textContent.includes('PNG 내보내기')).click()})()`,
      );
      await until("window.exported?.startsWith('data:image/png;base64,')");
    }
  }
  await call("Emulation.setDeviceMetricsOverride", {
    width: 390,
    height: 844,
    mobile: true,
    deviceScaleFactor: 1,
  });
  await test("location.hash='/home'");
  await until("document.querySelector('.hero')");
  assert.ok(await test("document.documentElement.scrollWidth<=innerWidth"));
  assert.deepEqual(errors, []);
  console.log(
    "PASS: Pages subpath, seven routes, capture, saved gallery, sample editor and mobile dashboard",
  );
} finally {
  ws?.close();
  browser.kill();
  server.close();
  await sleep(500);
  await rm(profile, { recursive: true, force: true, maxRetries: 4 }).catch(
    () => {},
  );
}
