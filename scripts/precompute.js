#!/usr/bin/env node
// 预计算 20 个地点坐标 + 每日驾车路线，写入 site/route-cache.js
// 用法：先在 site/config.js 填入真实高德 Web 端（JS API）Key 与安全密钥，然后：
//   node scripts/precompute.js
// 也可以把 Key 放在环境变量：AMAP_KEY / AMAP_SECURITY_CODE（优先级高于 config.js）
// 依赖本机 Chrome/Chromium；可用 CHROME_PATH 指定浏览器路径。

const fs = require('fs');
const path = require('path');
const os = require('os');
const http = require('http');
const { spawn } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const SITE = path.join(ROOT, 'site');
const OUT_FILE = path.join(SITE, 'route-cache.js');

function readConfig() {
    const cfgText = fs.readFileSync(path.join(SITE, 'config.js'), 'utf8');
    const keyMatch = cfgText.match(/key:\s*["']([^"']+)["']/);
    const secMatch = cfgText.match(/securityJsCode:\s*["']([^"']+)["']/);
    const key = process.env.AMAP_KEY || (keyMatch && keyMatch[1]);
    const sec = process.env.AMAP_SECURITY_CODE || (secMatch && secMatch[1]);
    if (!key || key === '你的高德Key' || !sec || sec === '你的安全密钥') {
        console.error('未配置高德 Key / 安全密钥：请编辑 site/config.js，或设置环境变量 AMAP_KEY / AMAP_SECURITY_CODE');
        process.exit(1);
    }
    return { key, sec };
}

function findChrome() {
    const candidates = [
        process.env.CHROME_PATH,
        'C:/Program Files/Google/Chrome/Application/chrome.exe',
        'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
        '/usr/bin/google-chrome',
        '/usr/bin/chromium',
        '/usr/bin/chromium-browser',
        '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
    ].filter(Boolean);
    const found = candidates.find(p => fs.existsSync(p));
    if (!found) {
        console.error('未找到 Chrome/Chromium，请设置环境变量 CHROME_PATH');
        process.exit(1);
    }
    return found;
}

function buildPage() {
    return `<!DOCTYPE html>
<html lang="zh-CN"><head><meta charset="UTF-8"><title>precompute</title>
<script src="/config.js"></script>
<script src="/data.js"></script>
<script>
window.__PRECOMPUTE_DONE = false;
window.__PRECOMPUTE_ERROR = null;
window.__PRECOMPUTE_RESULT = null;
window.onerror = function (msg, src, line) {
  window.__PRECOMPUTE_ERROR = String(msg) + ' @' + line;
  window.__PRECOMPUTE_DONE = true;
};
function fail(msg) { window.__PRECOMPUTE_ERROR = msg; window.__PRECOMPUTE_DONE = true; }
function infoOf(result, status) {
  if (!result) return String(status || '');
  if (typeof result === 'string') return result;
  return result.info || result.message || String(status || '');
}
function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
function isQps(info) { return /CUQPS|QPS|EXCEEDED_THE_LIMIT|REQUEST_OVER_LIMIT/i.test(String(info)); }
function placeSearchOnce(keyword, city) {
  return new Promise(function (resolve) {
    try {
      var ps = new AMap.PlaceSearch({ city: city, citylimit: true, pageSize: 5 });
      ps.search(keyword, function (status, result) {
        var info = infoOf(result, status);
        var pois = result && result.poiList && result.poiList.pois;
        if (status === 'complete' && pois && pois.length) {
          var p0 = pois[0], loc = p0.location;
          resolve({ ok: true, lat: loc.lat, lng: loc.lng, name: p0.name || keyword, address: p0.address || '', info: info });
        } else resolve({ ok: false, info: info });
      });
    } catch (e) { resolve({ ok: false, info: String(e && e.message || e) }); }
  });
}
async function placeSearch(keyword, city) {
  var r = { ok: false, info: '' };
  for (var attempt = 0; attempt < 5; attempt++) {
    r = await placeSearchOnce(keyword, city);
    if (r.ok || !isQps(r.info)) return r;
    await wait(1200 * (attempt + 1));
  }
  return r;
}
function geocodeOnce(keyword, city) {
  return new Promise(function (resolve) {
    try {
      var g = new AMap.Geocoder({ city: city });
      g.getLocation(keyword, function (status, result) {
        var info = infoOf(result, status);
        var list = result && result.geocodes;
        if (status === 'complete' && list && list.length) {
          var g0 = list[0], loc = g0.location;
          resolve({ ok: true, lat: loc.lat, lng: loc.lng, name: g0.formattedAddress || keyword, address: '', info: info });
        } else resolve({ ok: false, info: info });
      });
    } catch (e) { resolve({ ok: false, info: String(e && e.message || e) }); }
  });
}
async function geocode(keyword, city) {
  var r = { ok: false, info: '' };
  for (var attempt = 0; attempt < 5; attempt++) {
    r = await geocodeOnce(keyword, city);
    if (r.ok || !isQps(r.info)) return r;
    await wait(1200 * (attempt + 1));
  }
  return r;
}
async function resolvePoi(p) {
  var kws = (p.keywords && p.keywords.length) ? p.keywords : [p.name];
  var city = p.city || '延边朝鲜族自治州';
  var last = '';
  for (var i = 0; i < kws.length; i++) {
    var r = await placeSearch(kws[i], city);
    if (r.ok) return r;
    last = r.info || last;
  }
  var g = await geocode(kws[0], city);
  if (g.ok) return g;
  return { ok: false, info: last || g.info || '无结果' };
}
function simplifyPath(path, max) {
  if (path.length <= max) return path;
  var step = (path.length - 1) / (max - 1), out = [];
  for (var i = 0; i < max; i++) out.push(path[Math.round(i * step)]);
  return out;
}
var drivingService = null;
function driveOnce(from, to) {
  return new Promise(function (resolve) {
    try {
      if (!drivingService) {
        drivingService = new AMap.Driving({ policy: AMap.DrivingPolicy ? AMap.DrivingPolicy.LEAST_TIME : 0, hideMarkers: true });
      }
      drivingService.search(new AMap.LngLat(from[0], from[1]), new AMap.LngLat(to[0], to[1]), function (status, result) {
        var info = infoOf(result, status);
        if (status === 'complete' && result && result.routes && result.routes.length) {
          var r = result.routes[0], path = [];
          (r.steps || []).forEach(function (s) {
            (s.path || []).forEach(function (pt) { path.push([pt.lng, pt.lat]); });
          });
          if (path.length < 2) path = [from, to];
          resolve({ ok: true, distance: r.distance || 0, time: r.time || 0, path: simplifyPath(path, 300), info: info });
        } else resolve({ ok: false, info: info });
      });
    } catch (e) { resolve({ ok: false, info: String(e && e.message || e) }); }
  });
}
async function drive(from, to) {
  var r = { ok: false, info: '' };
  for (var attempt = 0; attempt < 5; attempt++) {
    r = await driveOnce(from, to);
    if (r.ok || !isQps(r.info)) return r;
    await wait(1500 * (attempt + 1));
  }
  return r;
}
function pad(n) { return String(n).padStart(2, '0'); }
function nowStr() {
  var d = new Date();
  return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + ' ' +
    pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds());
}
function isFlight(a, b) {
  return (a === 'airport-pvg' && b === 'airport-yinj') || (a === 'airport-yinj' && b === 'airport-pvg');
}
async function run() {
  var entries = [];
  tourData.airports.forEach(function (p) { entries.push(p); });
  tourData.hotels.forEach(function (p) { entries.push(p); });
  tourData.attractions.forEach(function (p) { entries.push(p); });

  var pois = {}, failures = [];
  for (var i = 0; i < entries.length; i++) {
    var p = entries[i];
    await wait(450);
    var r = await resolvePoi(p);
    if (r.ok) {
      pois[p.id] = { lat: r.lat, lng: r.lng, address: (r.name || p.name) + (r.address ? ' · ' + r.address : '') };
    } else {
      failures.push({ id: p.id, name: p.name, info: r.info });
    }
  }

  var routes = {};
  for (var di = 0; di < tourData.itinerary.length; di++) {
    var day = tourData.itinerary[di];
    var ids = day.routeIds || [];
    var legs = [];
    for (var j = 0; j < ids.length - 1; j++) {
      var fromId = ids[j], toId = ids[j + 1];
      if (isFlight(fromId, toId)) {
        legs.push({ from: fromId, to: toId, type: 'flight', ok: true });
        continue;
      }
      var a = pois[fromId], b = pois[toId];
      if (!a || !b) {
        legs.push({ from: fromId, to: toId, type: 'drive', ok: false, error: '缺少坐标' });
        continue;
      }
      await wait(800);
      var dr = await drive([a.lng, a.lat], [b.lng, b.lat]);
      if (dr.ok) {
        legs.push({ from: fromId, to: toId, type: 'drive', ok: true, distance: dr.distance, time: dr.time, path: dr.path });
      } else {
        legs.push({ from: fromId, to: toId, type: 'drive', ok: false, error: dr.info });
      }
    }
    routes[String(day.day)] = legs;
  }

  window.__PRECOMPUTE_RESULT = JSON.stringify({
    generatedAt: nowStr(),
    pois: pois,
    routes: routes,
    failures: failures
  });
  window.__PRECOMPUTE_DONE = true;
}
function loadAmapAndRun() {
  var s = document.createElement('script');
  s.src = 'https://webapi.amap.com/maps?v=2.0&key=' + encodeURIComponent(window.AMAP_CONFIG.key) +
    '&plugin=AMap.PlaceSearch,AMap.Geocoder,AMap.Driving';
  s.onerror = function () { fail('高德脚本加载失败（检查网络）'); };
  s.onload = function () {
    if (!window.AMap) { fail('高德脚本加载后 AMap 未定义，请检查 Key'); return; }
    AMap.plugin(['AMap.PlaceSearch', 'AMap.Geocoder', 'AMap.Driving'], function () {
      run().catch(function (e) { fail(String(e && e.stack || e)); });
    });
  };
  document.head.appendChild(s);
}
window.addEventListener('load', loadAmapAndRun);
</script></head><body></body></html>`;
}

class CDP {
    constructor(ws) {
        this.ws = ws; this.id = 0; this.pending = new Map(); this.exceptions = [];
        ws.addEventListener('message', ev => {
            const m = JSON.parse(ev.data);
            if (m.id) {
                const p = this.pending.get(m.id);
                if (p) { this.pending.delete(m.id); m.error ? p.reject(new Error(JSON.stringify(m.error))) : p.resolve(m.result); }
            } else if (m.method === 'Runtime.exceptionThrown') {
                this.exceptions.push(JSON.stringify(m.params.exceptionDetails).slice(0, 500));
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
    async eval(expr) {
        const r = await this.send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
        if (r.exceptionDetails) throw new Error('页面脚本错误: ' + JSON.stringify(r.exceptionDetails).slice(0, 400));
        return r.result.value;
    }
}

async function main() {
    const { key, sec } = readConfig();
    const chromePath = findChrome();
    const pageHtml = buildPage();

    // 本地静态服务：页面 + site/config.js + site/data.js
    const server = http.createServer((req, res) => {
        const u = req.url.split('?')[0];
        if (u === '/' || u === '/precompute.html') {
            res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
            res.end(pageHtml);
        } else if (u === '/config.js' || u === '/data.js') {
            const file = path.join(SITE, u.slice(1));
            res.writeHead(200, { 'Content-Type': 'application/javascript; charset=utf-8' });
            res.end(fs.readFileSync(file));
        } else { res.writeHead(404); res.end('not found'); }
    });
    await new Promise(resolve => server.listen(0, 'localhost', resolve));
    const port = server.address().port;
    const dbgPort = 9336;

    const profileDir = path.join(os.tmpdir(), 'cbm-precompute-profile-' + Date.now());
    const chrome = spawn(chromePath, [
        '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
        '--remote-debugging-port=' + dbgPort, '--user-data-dir=' + profileDir, 'about:blank'
    ], { stdio: 'ignore' });

    const cleanup = () => {
        try { chrome.kill(); } catch (e) {}
        try { server.close(); } catch (e) {}
        try { fs.rmSync(profileDir, { recursive: true, force: true }); } catch (e) {}
    };

    let version = null;
    for (let i = 0; i < 40 && !version; i++) {
        try { version = await (await fetch('http://localhost:' + dbgPort + '/json/version')).json(); }
        catch (e) { await new Promise(r => setTimeout(r, 250)); }
    }
    if (!version) throw new Error('Chrome 启动失败');

    let pageTarget;
    for (let i = 0; i < 20 && !pageTarget; i++) {
        const list = await (await fetch('http://localhost:' + dbgPort + '/json/list')).json();
        pageTarget = list.find(t => t.type === 'page');
        if (!pageTarget) await new Promise(r => setTimeout(r, 200));
    }
    const ws = new WebSocket(pageTarget.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => { ws.addEventListener('open', resolve); ws.addEventListener('error', reject); });
    const cdp = new CDP(ws);
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Page.navigate', { url: 'http://localhost:' + port + '/precompute.html' });

    console.log('正在调用高德 JS API 预计算（20 个地点 + 每日路线）…');
    const t0 = Date.now();
    let done = false;
    while (Date.now() - t0 < 240000) {
        try {
            const res = await cdp.eval('({ done: !!window.__PRECOMPUTE_DONE, err: window.__PRECOMPUTE_ERROR || null })');
            if (res.done) {
                if (res.err) throw new Error('预计算失败：' + res.err);
                done = true;
                break;
            }
        } catch (e) {
            if (e.message.includes('预计算失败')) throw e;
        }
        await new Promise(r => setTimeout(r, 300));
    }
    if (!done) throw new Error('预计算超时（240s）' + (cdp.exceptions.length ? '：' + cdp.exceptions.join(' | ') : ''));

    const resultStr = await cdp.eval('window.__PRECOMPUTE_RESULT');
    const data = JSON.parse(resultStr);
    const out = '// 预计算缓存：由 scripts/precompute.js 自动生成（请勿手改）\n' +
        '// 生成时间: ' + data.generatedAt + '\n' +
        'const ROUTE_CACHE = ' + JSON.stringify(data, null, 2) + ';\n';
    fs.writeFileSync(OUT_FILE, out, 'utf8');

    ws.close();
    cleanup();

    const poiIds = Object.keys(data.pois);
    console.log('已写入 ' + OUT_FILE + '（' + out.length + ' 字符）');
    console.log('地点坐标解析：' + poiIds.length + '/20 成功' + (data.failures.length ? '，失败 ' + data.failures.length + ' 个：' : ''));
    data.failures.forEach(f => console.log('  ✗ ' + f.name + '（' + f.id + '）: ' + f.info));

    let total = 0, ok = 0, failed = [];
    Object.keys(data.routes).forEach(d => {
        data.routes[d].forEach(leg => {
            total++;
            if (leg.type === 'flight') { ok++; return; }
            if (leg.ok) ok++; else failed.push('D' + d + ' ' + leg.from + '→' + leg.to + ' (' + (leg.error || '未知') + ')');
        });
    });
    console.log('路线段：' + ok + '/' + total + ' 成功（含 2 段航空）');
    failed.forEach(x => console.log('  ✗ ' + x));
}

main().catch(err => {
    console.error(err && err.stack || err);
    process.exit(1);
});
