import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve, extname } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';

const root = process.cwd(), port = 34927, debugPort = 9393;
const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png' };
const server = createServer(async (req, res) => {
  try {
    const rel = decodeURIComponent(new URL(req.url, 'http://local').pathname).replace(/^\//, '') || 'index.html';
    const path = resolve(root, rel);
    if (!path.startsWith(root)) throw new Error('invalid path');
    res.setHeader('content-type', types[extname(path)] || 'application/octet-stream');
    res.end(await readFile(path));
  } catch { res.statusCode = 404; res.end(); }
});
await new Promise((done) => server.listen(port, '127.0.0.1', done));
const edge = spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', [
  '--headless=new', '--disable-gpu', '--disable-features=RendererAppContainer',
  `--remote-debugging-port=${debugPort}`, `--user-data-dir=${process.env.TEMP}\\lb-cycle-${Date.now()}`, 'about:blank'
], { stdio: 'ignore', windowsHide: true });
edge.on('error', (error) => process.stderr.write(`Edge launch error: ${error.message}\n`));
edge.on('exit', (code, signal) => process.stderr.write(`Edge exited: ${code} ${signal}\n`));
let ws;
try {
  let tabs;
  for (let i = 0; i < 50; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${debugPort}/json`)).json(); break; } catch { await sleep(200); } }
  const pageTarget = tabs?.find((tab) => tab.type === 'page');
  if (!pageTarget) throw new Error(`No browser page target. Targets: ${JSON.stringify(tabs)}`);
  ws = new WebSocket(pageTarget.webSocketDebuggerUrl);
  await new Promise((resolveOpen, rejectOpen) => { ws.onopen = resolveOpen; ws.onerror = rejectOpen; });
  let id = 0; const pending = new Map(); const errors = [];
  ws.onmessage = ({ data }) => { const m = JSON.parse(data); if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.text); if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.reject(new Error(m.error.message)) : p.resolve(m.result); } };
  const send = (method, params = {}) => new Promise((resolveCall, rejectCall) => { const n = ++id; pending.set(n, { resolve: resolveCall, reject: rejectCall }); ws.send(JSON.stringify({ id: n, method, params })); setTimeout(() => { if (pending.delete(n)) rejectCall(new Error(`timeout ${method}`)); }, 10000); });
  const ev = async (expression) => (await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })).result.value;
  await send('Page.enable'); await send('Runtime.enable');
  const url = `http://127.0.0.1:${port}/index.html`;
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url }); await sleep(1000);
  await ev("window.scrollTo({top:document.querySelector('#proyectos').offsetTop+180,behavior:'instant'})"); await sleep(300);
  const startedAt = Date.now();
  const geometry = await ev("(()=>{const title=document.querySelector('.projects-title').getBoundingClientRect(),card=document.querySelector('[data-project-card]').getBoundingClientRect(),image=document.querySelector('[data-project-card] .project-art').getBoundingClientRect(),prev=document.querySelector('[data-carousel-previous]').getBoundingClientRect(),next=document.querySelector('[data-carousel-next]');return {titleAligned:Math.abs(title.left-card.left)<1,titleX:Math.round(title.left),cardX:Math.round(card.left),arrowImageCentered:Math.abs(prev.top+prev.height/2-image.top-image.height/2)<1,arrowGap:Math.round(card.left-prev.right),arrowSquare:getComputedStyle(document.querySelector('[data-carousel-previous]')).borderRadius,arrowsEnabled:!document.querySelector('[data-carousel-previous]').disabled&&!next.disabled};})()");
  const observations = [];
  await sleep(6300); observations.push({ atSeconds: 6.3, scrollLeft: await ev("Math.round(document.querySelector('[data-project-track]').scrollLeft)") });
  await sleep(7000); observations.push({ atSeconds: 13.3, scrollLeft: await ev("Math.round(document.querySelector('[data-project-track]').scrollLeft)") });
  const nextPoint = await ev("(()=>{const r=document.querySelector('[data-carousel-next]').getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}})()");
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: nextPoint.x, y: nextPoint.y });
  await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: nextPoint.x, y: nextPoint.y, button: 'left', clickCount: 1 });
  await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: nextPoint.x, y: nextPoint.y, button: 'left', clickCount: 1 });
  await sleep(700); observations.push({ afterManualNext: await ev("Math.round(document.querySelector('[data-project-track]').scrollLeft)") });
  await sleep(7400); observations.push({ afterManualAutoLoop: await ev("Math.round(document.querySelector('[data-project-track]').scrollLeft)") });
  await sleep(6600); observations.push({ continuesAfterManual: await ev("Math.round(document.querySelector('[data-project-track]').scrollLeft)") });
  await sleep(6600); observations.push({ loopsAgain: await ev("Math.round(document.querySelector('[data-project-track]').scrollLeft)") });
  const watchedSeconds = Math.round((Date.now() - startedAt) / 1000);
  const desktopScreenshot = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
  await writeFile(resolve(root, 'project-autoplay-30s.png'), Buffer.from(desktopScreenshot.data, 'base64'));
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await send('Page.navigate', { url }); await sleep(1000);
  await ev("window.scrollTo({top:document.querySelector('#proyectos').offsetTop+180,behavior:'instant'})"); await sleep(250);
  const mobile = await ev("(()=>{const t=document.querySelector('[data-project-track]'),c=document.querySelector('[data-project-card]').getBoundingClientRect(),p=document.querySelector('[data-carousel-previous]').getBoundingClientRect(),i=document.querySelector('[data-project-card] .project-art').getBoundingClientRect();return {visibleCards:Math.round(t.clientWidth/(c.width+24)),arrowImageCentered:Math.abs(p.top+p.height/2-i.top-i.height/2)<1,controlsVisible:!document.querySelector('[data-carousel-controls]').hidden,arrowsEnabled:!document.querySelector('[data-carousel-next]').disabled&&!document.querySelector('[data-carousel-previous]').disabled,indicators:document.querySelectorAll('[data-carousel-indicators] button').length,horizontalOverflow:document.documentElement.scrollWidth>innerWidth};})()");
  const mobileScreenshot = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
  await writeFile(resolve(root, 'project-autoplay-mobile.png'), Buffer.from(mobileScreenshot.data, 'base64'));
  console.log(JSON.stringify({ geometry, observations, watchedSeconds, mobile, errors }));
} finally { ws?.close(); edge.kill(); server.closeAllConnections?.(); server.close(); }
