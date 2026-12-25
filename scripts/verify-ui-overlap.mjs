import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';

const ROOT = process.cwd();
const OUT_DIR = path.join(ROOT, 'qa/after-r2');
const PROFILE_DIR = path.join(ROOT, 'node_modules/.cache/chrome-r2-verify');
const CHROME_CANDIDATES = [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
];
const CHROME_PATH = CHROME_CANDIDATES.find((p) => fs.existsSync(p));
const PREVIEW_PORT = 4176;
const CDP_PORT = 9224;
const URL_TARGET = `http://127.0.0.1:${PREVIEW_PORT}/`;

if (!CHROME_PATH) {
  console.error('No local Chrome/Edge binary found.');
  process.exit(1);
}

fs.mkdirSync(OUT_DIR, { recursive: true });
fs.mkdirSync(PROFILE_DIR, { recursive: true });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function waitForHttp(url, timeoutMs = 15000) {
  const start = Date.now();
  return new Promise((resolve, reject) => {
    const tick = () => {
      const req = http.get(url, (res) => {
        res.resume();
        resolve();
      });
      req.on('error', () => {
        if (Date.now() - start > timeoutMs) reject(new Error(`Timeout waiting for ${url}`));
        else setTimeout(tick, 250);
      });
    };
    tick();
  });
}

function getJson(url) {
  return new Promise((resolve, reject) => {
    http
      .get(url, (res) => {
        let data = '';
        res.on('data', (c) => (data += c));
        res.on('end', () => resolve(JSON.parse(data)));
      })
      .on('error', reject);
  });
}

class CDP {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.id = 0;
    this.pending = new Map();
    this.ready = new Promise((res, rej) => {
      this.ws.addEventListener('open', res);
      this.ws.addEventListener('error', rej);
    });
    this.ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(JSON.stringify(msg.error)));
        else resolve(msg.result);
      }
    });
  }
  send(method, params = {}) {
    const id = ++this.id;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  async eval(expression) {
    const res = await this.send('Runtime.evaluate', {
      expression,
      returnByValue: true,
      awaitPromise: true,
    });
    if (res.exceptionDetails) {
      throw new Error(`Eval error: ${res.exceptionDetails.text}`);
    }
    return res.result?.value;
  }
  async screenshot(filePath) {
    const res = await this.send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(filePath, Buffer.from(res.data, 'base64'));
  }
  close() {
    try {
      this.ws.close();
    } catch {
      // ignore
    }
  }
}

const VIEWPORTS = [
  { width: 390, height: 844, name: '390' },
  { width: 768, height: 1024, name: '768' },
  { width: 1280, height: 720, name: '1280' },
  { width: 1440, height: 900, name: '1440' },
  { width: 1920, height: 1080, name: '1920' },
];

const TYPE_CONTRAST_FN = `(() => {
  const parse = (s) => {
    const m = s?.match(/rgba?\\(\\s*([\\d.]+)[,\\s]+([\\d.]+)[,\\s]+([\\d.]+)(?:[,\\/\\s]+([\\d.]+))?\\s*\\)/i);
    return m ? { r: +m[1], g: +m[2], b: +m[3], a: m[4] === undefined ? 1 : +m[4] } : null;
  };
  const blend = (f, b) => {
    const a = f.a + b.a * (1 - f.a);
    return a === 0 ? { r: 7, g: 8, b: 11, a: 1 } : { r: (f.r * f.a + b.r * b.a * (1 - f.a)) / a, g: (f.g * f.a + b.g * b.a * (1 - f.a)) / a, b: (f.b * f.a + b.b * b.a * (1 - f.a)) / a, a };
  };
  const lum = (c) => {
    const ch = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
    return 0.2126 * ch(c.r) + 0.7152 * ch(c.g) + 0.0722 * ch(c.b);
  };
  const ratio = (c1, c2) => (Math.max(lum(c1), lum(c2)) + 0.05) / (Math.min(lum(c1), lum(c2)) + 0.05);
  const bgOf = (el) => {
    const stack = [];
    for (let cur = el; cur && cur.nodeType === 1; cur = cur.parentElement) {
      const col = parse(getComputedStyle(cur).backgroundColor);
      if (col && col.a > 0) stack.push(col);
    }
    let bg = { r: 7, g: 8, b: 11, a: 1 };
    for (let i = stack.length - 1; i >= 0; i--) bg = blend(stack[i], bg);
    return bg;
  };
  const vis = (el) => {
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) < 0.08) return false;
    const r = el.getBoundingClientRect();
    return r.width >= 1 && r.height >= 1;
  };

  const smallText = [];
  const lowContrast = [];
  const placeholders = [];
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_ELEMENT);
  let n;
  while ((n = w.nextNode())) {
    if (!vis(n)) continue;
    const tag = n.tagName.toLowerCase();
    if (tag === 'script' || tag === 'style' || tag === 'noscript') continue;
    const hasTxt = Array.from(n.childNodes).some((c) => c.nodeType === 3 && c.textContent.trim().length > 0);
    const isSvgTxt = tag === 'text' || tag === 'tspan';
    if (!hasTxt && !isSvgTxt) continue;
    if (n.closest('[aria-hidden="true"]') && !isSvgTxt) continue;
    const cs = getComputedStyle(n);
    const fsPx = parseFloat(cs.fontSize);
    const text = n.textContent.trim().replace(/\\s+/g, ' ').slice(0, 48);
    if (fsPx < 11.95) smallText.push({ sel: tag + '.' + (n.className?.toString?.() || '').split(' ')[0], fs: Math.round(fsPx * 100) / 100, text });
    const fgRaw = parse(isSvgTxt ? (cs.fill || cs.color) : cs.color);
    if (!fgRaw) continue;
    let op = 1;
    for (let cur = n; cur && cur.nodeType === 1; cur = cur.parentElement) op *= parseFloat(getComputedStyle(cur).opacity) || 1;
    const bg = bgOf(n);
    const fg = blend({ ...fgRaw, a: fgRaw.a * op }, bg);
    const r = ratio(fg, bg);
    const minR = fsPx >= 24 || (fsPx >= 18.66 && parseInt(cs.fontWeight, 10) >= 700) ? 3.0 : 4.5;
    if (r < minR) lowContrast.push({ sel: tag + (n.id ? '#' + n.id : '') + '.' + (n.className?.toString?.() || '').split(' ')[0], ratio: Math.round(r * 100) / 100, text });
  }
  for (const inp of document.querySelectorAll('input, textarea')) {
    if (!vis(inp) || !inp.placeholder) continue;
    const fg = parse(getComputedStyle(inp, '::placeholder').color);
    const bg = bgOf(inp);
    if (fg) placeholders.push({ id: inp.id, ratio: Math.round(ratio(blend(fg, bg), bg) * 100) / 100 });
  }
  return { smallText, lowContrast, placeholders };
})()`;

async function main() {
  const preview = spawn(
    process.execPath,
    [
      path.join(ROOT, 'node_modules/vite/bin/vite.js'),
      'preview',
      '--port',
      String(PREVIEW_PORT),
      '--strictPort',
      '--host',
      '127.0.0.1',
      '--bypass-lock',
    ],
    { cwd: ROOT, stdio: 'ignore' },
  );
  let chrome = null;
  let cdp = null;
  try {
    await waitForHttp(URL_TARGET, 15000);
    chrome = spawn(
      CHROME_PATH,
      [
        '--headless=new',
        `--remote-debugging-port=${CDP_PORT}`,
        `--user-data-dir=${PROFILE_DIR}`,
        '--no-first-run',
        '--no-default-browser-check',
        '--disable-gpu-sandbox',
        '--window-size=1280,720',
        'about:blank',
      ],
      { stdio: 'ignore' },
    );
    await waitForHttp(`http://127.0.0.1:${CDP_PORT}/json/version`, 15000);
    const targets = await getJson(`http://127.0.0.1:${CDP_PORT}/json/list`);
    cdp = new CDP((targets.find((t) => t.type === 'page') || targets[0]).webSocketDebuggerUrl);
    await cdp.ready;
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');

    const errors = [];
    cdp.ws.addEventListener('message', (ev) => {
      const m = JSON.parse(ev.data);
      if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails?.text);
    });

    const summary = { capturedAt: new Date().toISOString(), errors, viewports: {} };

    for (const vp of VIEWPORTS) {
      await cdp.send('Emulation.setDeviceMetricsOverride', {
        width: vp.width,
        height: vp.height,
        deviceScaleFactor: 1,
        mobile: vp.width < 600,
      });
      await cdp.send('Page.navigate', { url: URL_TARGET });
      await sleep(1000);

      // Board the train reliably and wait for full journey mount
      for (let i = 0; i < 40; i++) {
        const ready = await cdp.eval(`(() => {
          if (document.getElementById('act-2') && document.documentElement.scrollHeight > window.innerHeight + 200) {
            return 'ready';
          }
          const btn = Array.from(document.querySelectorAll('button')).find((b) => /board/i.test(b.textContent || ''));
          if (btn && !btn.disabled && getComputedStyle(btn).visibility !== 'hidden') {
            btn.click();
            return 'clicked';
          }
          return 'wait';
        })()`);
        if (ready === 'ready') break;
        await sleep(ready === 'clicked' ? 600 : 300);
      }
      await sleep(800);

      const layout = await cdp.eval(`(() => {
        const ids = ['prologue', 'act-1', 'act-2', 'act-3', 'concourse', 'moments', 'epilogue'];
        const sections = {};
        for (const id of ids) {
          const el = document.getElementById(id);
          if (el) {
            const r = el.getBoundingClientRect();
            sections[id] = { top: Math.round(r.top + window.scrollY), height: Math.round(r.height) };
          }
        }
        return { overflowX: document.documentElement.scrollWidth > window.innerWidth, scrollHeight: document.documentElement.scrollHeight, sections };
      })()`);

      const stops = [
        { id: 'prologue', name: '02-home-base', mode: 'top' },
        { id: 'act-1', name: '03-ride', mode: 'mid' },
        { id: 'act-2', name: '04-workshop', mode: 'top' },
        { id: 'act-3', name: '06-control-cabin', mode: 'top' },
        { id: 'concourse', name: '07-concourse', mode: 'top' },
        { id: 'moments', name: '08-gallery', mode: 'top' },
        { id: 'epilogue', name: '09-departure', mode: 'bottom' },
      ];

      for (const s of stops) {
        const info = layout.sections[s.id];
        if (!info) continue;
        const y =
          s.mode === 'bottom'
            ? Math.max(0, layout.scrollHeight - vp.height)
            : s.mode === 'mid'
              ? Math.round(info.top + Math.max(0, (info.height - vp.height) * 0.45))
              : info.top;
        await cdp.eval(`window.scrollTo({ top: ${y}, behavior: 'instant' })`);
        await sleep(650);
        await cdp.screenshot(path.join(OUT_DIR, `${s.name}-${vp.name}.png`));
      }

      // Open NeuroSpeak modal and check stacking, blur, scroll lock, SVG text >= 12px
      let modalAudit = null;
      if (layout.sections['act-2']) {
        await cdp.eval(
          `window.scrollTo({ top: ${layout.sections['act-2'].top}, behavior: 'instant' })`,
        );
        await sleep(500);
        await cdp.eval(`document.querySelector('[data-hotspot-id="neurospeak"]')?.click()`);
        await sleep(1650);
        await cdp.screenshot(path.join(OUT_DIR, `05-workshop-modal-${vp.name}.png`));
        if (vp.name === '1280' || vp.name === '390') {
          modalAudit = await cdp.eval(`(() => {
            const p = document.querySelector('.arch-panel');
            const d = document.querySelector('.workshop-dimmer');
            const svg = p?.querySelector('svg');
            const svgMinFs = svg ? Math.min(...Array.from(svg.querySelectorAll('text')).map((t) => parseFloat(getComputedStyle(t).fontSize) || 99)) : null;
            return {
              portaledToBody: p?.parentElement === document.body,
              bodyOverflow: getComputedStyle(document.body).overflow,
              backdropFilter: d ? getComputedStyle(d).backdropFilter : null,
              panelZ: p ? getComputedStyle(p).zIndex : null,
              svgMinFs,
            };
          })()`);
        }
        await cdp.send('Input.dispatchKeyEvent', {
          type: 'keyDown',
          key: 'Escape',
          code: 'Escape',
        });
        await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape' });
        await sleep(600);
      }

      const vpResult = {
        overflowX: layout.overflowX,
        scrollHeight: layout.scrollHeight,
        modalAudit,
      };

      if (vp.name === '1280' || vp.name === '390') {
        const small = new Map();
        const contrast = new Map();
        const placeholders = new Map();
        const restingOverlaps = [];
        for (const s of stops) {
          const info = layout.sections[s.id];
          if (!info) continue;
          const y =
            s.mode === 'bottom'
              ? Math.max(0, layout.scrollHeight - vp.height)
              : s.mode === 'mid'
                ? Math.round(info.top + Math.max(0, (info.height - vp.height) * 0.45))
                : info.top;
          await cdp.eval(`window.scrollTo({ top: ${y}, behavior: 'instant' })`);
          await sleep(500);
          const aud = await cdp.eval(TYPE_CONTRAST_FN);
          for (const it of aud.smallText) small.set(it.sel + '|' + it.text, it);
          for (const it of aud.lowContrast) contrast.set(it.sel + '|' + it.text, it);
          for (const it of aud.placeholders) placeholders.set(it.id, it);

          const ov = await cdp.eval(`(() => {
            const hud = document.querySelector('.r1-chrome')?.getBoundingClientRect();
            const rail = document.querySelector('.r1-rail')?.getBoundingClientRect();
            const sec = document.getElementById('${s.id}');
            if (!sec || !hud || !rail) return [];
            const hits = [];
            for (const el of sec.querySelectorAll('h1,h2,h3,button,input,textarea,label,.workshop-plaque,.concourse-stall__trigger,.hoarding__caption,.epilogue__contact-kicker')) {
              const cs = getComputedStyle(el);
              if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) < 0.1) continue;
              const r = el.getBoundingClientRect();
              if (r.width < 2 || r.height < 2) continue;
              if (r.top < hud.bottom - 1 && r.bottom > hud.top + 1) hits.push({ chrome: 'HUD', text: el.textContent?.trim().slice(0, 30) || el.tagName });
              if (r.top < rail.bottom - 1 && r.bottom > rail.top + 1) hits.push({ chrome: 'RAIL', text: el.textContent?.trim().slice(0, 30) || el.tagName });
            }
            return hits;
          })()`);
          if (ov.length) restingOverlaps.push({ section: s.id, hits: ov });
        }

        // Scroll-lock restored check after modal close
        vpResult.bodyOverflowAfterClose = await cdp.eval(
          `getComputedStyle(document.body).overflow`,
        );
        vpResult.smallText = Array.from(small.values());
        vpResult.lowContrast = Array.from(contrast.values());
        vpResult.placeholders = Array.from(placeholders.values());
        vpResult.restingOverlaps = restingOverlaps;
      }

      summary.viewports[vp.name] = vpResult;
      console.log(
        `[${vp.name}] overflowX=${vpResult.overflowX}` +
          (vpResult.smallText
            ? `, smallText=${vpResult.smallText.length}, lowContrast=${vpResult.lowContrast.length}, restingOverlapSections=${vpResult.restingOverlaps.length}`
            : ''),
      );
    }

    fs.writeFileSync(path.join(OUT_DIR, 'audit-after-r2.json'), JSON.stringify(summary, null, 2));
    if (errors.length) {
      console.error('Runtime exceptions:', errors);
      process.exitCode = 1;
    }
  } finally {
    if (cdp) cdp.close();
    if (chrome) chrome.kill('SIGKILL');
    preview.kill('SIGKILL');
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
