// 长白山·延吉 4 日游 — 应用逻辑（高德 JS API 2.0，版式参考 Vietnam_tour）
// 预计算优先：坐标 / 路线优先读取 route-cache.js，缺失时在运行时调用高德服务兜底。

// 全局变量
let map = null;
let infoWindow = null;
let drivingService = null;
let lastMarkerClickAt = 0;
let openPoiId = null;
const markers = {};          // poiId -> AMap.Marker
const skiMarkers = {};       // 酒店周边滑雪场 id -> AMap.Marker
const coords = {};           // poiId -> [lng, lat]
const failedPois = [];
const dayLegs = {};          // day -> [leg, ...]
const routeLayers = {};      // day -> [AMap.Polyline]
let showRoutes = false;
let activeDay = 0;
let skiMode = false;
let routesPrepared = false;
let bootStarted = false;
const labelMarkers = [];
const state = { fatal: false };

// 第 1-4 天景点颜色（与 CLAUDE.md 规范一致）
const DAY_COLORS = {
    1: '#1E88E5',
    2: '#43A047',
    3: '#FB8C00',
    4: '#8E24AA'
};
const HOTEL_COLOR = '#E53935';
const AIRPORT_COLOR = '#424242';

// 系统减少动效偏好
const motionQuery = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
function prefersReducedMotion() { return !!motionQuery.matches; }

// ========== 小工具 ==========
function $(id) {
    return document.getElementById(id);
}

function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
        return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
}

function getAllPois() {
    const out = [];
    if (typeof tourData === 'undefined') return out;
    tourData.airports.forEach(function (d) { out.push({ type: 'airport', data: d }); });
    tourData.hotels.forEach(function (d) { out.push({ type: 'hotel', data: d }); });
    tourData.attractions.forEach(function (d) { out.push({ type: 'attraction', data: d }); });
    return out;
}

function getPoi(id) {
    let d = tourData.airports.find(function (x) { return x.id === id; });
    if (d) return { type: 'airport', data: d };
    d = tourData.hotels.find(function (x) { return x.id === id; });
    if (d) return { type: 'hotel', data: d };
    d = tourData.attractions.find(function (x) { return x.id === id; });
    if (d) return { type: 'attraction', data: d };
    d = (tourData.skiResorts || []).find(function (x) { return x.id === id; });
    if (d) return { type: 'ski', data: d };
    return null;
}

function getCachePoi(id) {
    if (typeof ROUTE_CACHE === 'undefined' || !ROUTE_CACHE || !ROUTE_CACHE.pois) return null;
    const c = ROUTE_CACHE.pois[id];
    if (c && typeof c.lat === 'number' && typeof c.lng === 'number') return c;
    return null;
}

function isFlightLeg(fromId, toId) {
    return (fromId === 'airport-pvg' && toId === 'airport-yinj') ||
           (fromId === 'airport-yinj' && toId === 'airport-pvg');
}

function setMapStatus(text, show) {
    const el = $('mapStatus');
    if (!el) return;
    if (!text) { el.hidden = true; return; }
    el.textContent = text;
    el.hidden = show === false;
}

function showFatal(title, detail) {
    if (state.fatal) return;
    state.fatal = true;
    $('fatalTitle').textContent = title;
    $('fatalDetail').textContent = detail;
    $('mapFatal').hidden = false;
    setMapStatus('');
}

function showMapWarn(text) {
    const el = $('mapWarn');
    if (!el) return;
    el.textContent = text;
    el.hidden = false;
}

// ========== 地图初始化 ==========
function boot() {
    if (bootStarted) return;
    bootStarted = true;
    const cfg = window.AMAP_CONFIG || {};
    const sec = (window._AMapSecurityConfig || {}).securityJsCode;
    if (!cfg.key || cfg.key === '你的高德Key' || !sec || sec === '你的安全密钥') {
        showFatal('尚未配置高德地图 Key 与安全密钥',
            '请编辑 config.js：\n\nwindow._AMapSecurityConfig = { securityJsCode: "你的安全密钥" };\nwindow.AMAP_CONFIG = { key: "你的高德Key" };\n\n填入高德开放平台「Web 端（JS API）」应用的 Key 与安全密钥后刷新页面（需同时配置域名白名单）。');
        return;
    }

    let loaded = false;
    const timer = setTimeout(function () {
        if (!loaded) showFatal('高德地图加载超时', '请检查网络连接后刷新页面；若处于离线环境，地图无法显示。');
    }, 15000);

    const s = document.createElement('script');
    s.src = 'https://webapi.amap.com/maps?v=2.0&key=' + encodeURIComponent(cfg.key) +
        '&plugin=AMap.PlaceSearch,AMap.Geocoder,AMap.Driving';
    s.onerror = function () {
        clearTimeout(timer);
        showFatal('高德地图脚本加载失败', '无法加载 webapi.amap.com，请检查网络连接后刷新页面。');
    };
    s.onload = function () {
        clearTimeout(timer);
        if (!window.AMap) {
            showFatal('高德地图初始化失败', '请确认 Key 为「Web 端（JS API）」类型且已启用。');
            return;
        }
        loaded = true;
        AMap.plugin(['AMap.PlaceSearch', 'AMap.Geocoder', 'AMap.Driving'], function () {
            initMap();
        });
    };
    document.head.appendChild(s);
}

function initMap() {
    try {
        map = new AMap.Map('map', {
            zoom: 6,
            center: [127.8, 42.8],
            mapStyle: 'amap://styles/normal',
            features: ['bg', 'road', 'building', 'point']
        });
    } catch (e) {
        showFatal('地图初始化失败', String(e && e.message || e));
        return;
    }
    infoWindow = new AMap.InfoWindow({ offset: new AMap.Pixel(0, -18) });
    if (infoWindow.on) {
        infoWindow.on('close', function () {
            openPoiId = null;
            // 关闭信息窗：滑雪场模式恢复全景路线线，其他模式清掉单条高亮线
            if (skiMode) drawSkiLines(null);
            else clearSkiLines();
        });
    }
    // 点击地图空白处关闭已打开的信息窗（不再弹出地图位置）
    map.on('click', function () {
        if (Date.now() - lastMarkerClickAt < 300) return;
        if (openPoiId) {
            infoWindow.close();
            openPoiId = null;
        }
    });
    map.on('zoomend', updateLabelVisibility);

    resolveAllCoords().then(function () {
        if (state.fatal) return;
        addMarkers();
        addSkiMarkers();
        initDayFilter();
        setMapStatus('地图已就绪 · ' + Object.keys(markers).length + ' 个地点 · ' + Object.keys(skiMarkers).length + ' 个周边滑雪场', true);
        setTimeout(function () { setMapStatus(''); }, 2500);
        prepareRoutes();
    });
}

// ========== 坐标解析（预计算优先，运行时兜底） ==========
function infoOf(result, status) {
    if (!result) return String(status || '');
    if (typeof result === 'string') return result;
    return result.info || result.message || String(status || '');
}

function isConfigError(info) {
    return /INVALID_USER|USERKEY|SCODE|INVALID_KEY|ILLEGAL_REQUEST_KEY/i.test(String(info));
}

function placeSearch(keyword, city) {
    return new Promise(function (resolve) {
        let done = false;
        const timer = setTimeout(function () {
            if (!done) { done = true; resolve({ ok: false, info: '请求超时' }); }
        }, 8000);
        try {
            const ps = new AMap.PlaceSearch({ city: city, citylimit: true, pageSize: 5 });
            ps.search(keyword, function (status, result) {
                if (done) return;
                done = true;
                clearTimeout(timer);
                const info = infoOf(result, status);
                const pois = result && result.poiList && result.poiList.pois;
                if (status === 'complete' && pois && pois.length) {
                    const p0 = pois[0];
                    const loc = p0.location;
                    resolve({ ok: true, lnglat: [loc.lng, loc.lat], name: p0.name || keyword, address: p0.address || '', fatal: false });
                } else {
                    resolve({ ok: false, info: info, fatal: isConfigError(info) });
                }
            });
        } catch (e) {
            done = true;
            clearTimeout(timer);
            resolve({ ok: false, info: String(e && e.message || e), fatal: false });
        }
    });
}

function geocode(keyword, city) {
    return new Promise(function (resolve) {
        let done = false;
        const timer = setTimeout(function () {
            if (!done) { done = true; resolve({ ok: false, info: '请求超时' }); }
        }, 8000);
        try {
            const geocoder = new AMap.Geocoder({ city: city });
            geocoder.getLocation(keyword, function (status, result) {
                if (done) return;
                done = true;
                clearTimeout(timer);
                const info = infoOf(result, status);
                const list = result && result.geocodes;
                if (status === 'complete' && list && list.length) {
                    const g0 = list[0];
                    const loc = g0.location;
                    resolve({ ok: true, lnglat: [loc.lng, loc.lat], name: g0.formattedAddress || keyword, address: '', fatal: false });
                } else {
                    resolve({ ok: false, info: info, fatal: isConfigError(info) });
                }
            });
        } catch (e) {
            done = true;
            clearTimeout(timer);
            resolve({ ok: false, info: String(e && e.message || e), fatal: false });
        }
    });
}

async function resolvePoi(data) {
    const keywords = data.keywords && data.keywords.length ? data.keywords : [data.name];
    const city = data.city || '延边朝鲜族自治州';
    let lastInfo = '';
    for (const kw of keywords) {
        const r = await placeSearch(kw, city);
        if (r.fatal) return { ok: false, fatal: true, info: r.info };
        if (r.ok) return r;
        lastInfo = r.info || lastInfo;
    }
    const g = await geocode(keywords[0], city);
    if (g.fatal) return { ok: false, fatal: true, info: g.info };
    if (g.ok) return g;
    return { ok: false, fatal: false, info: lastInfo || g.info || '无结果' };
}

async function resolveAllCoords() {
    const entries = getAllPois();
    const missing = [];

    entries.forEach(function (entry) {
        const data = entry.data;
        if (typeof data.lat === 'number' && typeof data.lng === 'number') {
            coords[data.id] = [data.lng, data.lat];
            return;
        }
        const cached = getCachePoi(data.id);
        if (cached) {
            data.lat = cached.lat;
            data.lng = cached.lng;
            if (cached.address) data.resolvedAddress = cached.address;
            coords[data.id] = [cached.lng, cached.lat];
            return;
        }
        missing.push(data);
    });

    if (!missing.length) return;

    setMapStatus('正在解析地点坐标… 0/' + missing.length, true);
    for (let i = 0; i < missing.length; i++) {
        if (state.fatal) return;
        const data = missing[i];
        const res = await resolvePoi(data);
        if (res.fatal) {
            showFatal('高德地图服务返回错误',
                '错误码：' + res.info + '\n请检查：\n1. config.js 中的 key 是否为「Web 端（JS API）」类型的 Key；\n2. securityJsCode 是否为对应的安全密钥；\n3. 是否已配置正确的域名白名单。');
            return;
        }
        if (res.ok) {
            data.lat = res.lnglat[1];
            data.lng = res.lnglat[0];
            data.resolvedAddress = res.name + (res.address ? ' · ' + res.address : '');
            coords[data.id] = res.lnglat;
        } else {
            failedPois.push({ id: data.id, name: data.name, info: res.info });
        }
        setMapStatus('正在解析地点坐标… ' + (i + 1) + '/' + missing.length, true);
    }

    if (failedPois.length) {
        showMapWarn('⚠️ 以下 ' + failedPois.length + ' 个地点未能解析坐标，已跳过：' +
            failedPois.map(function (f) { return f.name; }).join('、'));
    }
    if (!Object.keys(coords).length) {
        showFatal('地点坐标解析失败', '所有地点均未能解析坐标，请检查网络连接后刷新页面重试。');
    }
}

// ========== 标记 ==========
function markerDotHtml(color, size, fontSize, border, inner) {
    return '<div style="background:' + color + ';width:' + size + 'px;height:' + size + 'px;border-radius:50%;' +
        'display:flex;align-items:center;justify-content:center;color:white;font-weight:bold;' +
        'font-size:' + fontSize + 'px;border:' + border + 'px solid white;box-shadow:0 3px 12px rgba(0,0,0,0.4);' +
        'text-shadow:0 1px 2px rgba(0,0,0,0.55);">' +
        inner + '</div>';
}

function mapShortName(kind, data) {
    if (data.id === 'hotel-1') return '金水鹤温泉酒店';
    if (data.id === 'hotel-2') return '延吉星程酒店';
    if (data.id === 'airport-pvg') return '浦东 T1';
    if (data.id === 'airport-yinj') return '延吉机场';
    return data.name.split(' · ')[0].slice(0, 10);
}

function updateLabelVisibility() {
    if (!map) return;
    const z = map.getZoom();
    labelMarkers.forEach(function (item) {
        const m = markers[item.poiId];
        const hiddenByFilter = !m || m._poiHidden;
        const threshold = item.kind === 'attraction' ? 11 : 8;
        if (!skiMode && !hiddenByFilter && z >= threshold) item.el.show();
        else item.el.hide();
    });
}

function createMarker(data, contentHtml, zIndex, kind) {
    const pos = coords[data.id];
    if (!pos || !map) return;
    const marker = new AMap.Marker({
        position: pos,
        content: contentHtml,
        anchor: 'center',
        title: data.name,
        zIndex: zIndex
    });
    marker.on('click', function () { lastMarkerClickAt = Date.now(); openPoiPopup(data.id, { toggle: true }); });
    map.add(marker);
    markers[data.id] = marker;
    if (kind) {
        const label = new AMap.Marker({
            position: pos,
            content: '<div class="map-label">' + esc(mapShortName(kind, data)) + '</div>',
            anchor: 'top-center',
            offset: new AMap.Pixel(0, kind === 'hotel' ? 22 : 14),
            zIndex: 90,
            bubble: false
        });
        map.add(label);
        label.hide();
        labelMarkers.push({ kind: kind, poiId: data.id, el: label });
    }
}

function addMarkers() {
    // 酒店（红色 🏨）
    tourData.hotels.forEach(function (hotel) {
        createMarker(hotel, markerDotHtml(HOTEL_COLOR, 45, 24, 4, '🏨'), 120, 'hotel');
    });
    // 景点（按天着色，显示当日序号）
    tourData.attractions.forEach(function (attr) {
        createMarker(attr, markerDotHtml(DAY_COLORS[attr.day] || '#666', 32, 14, 3, String(attr.order)), 100, 'attraction');
    });
    // 机场（深灰 ✈️）
    tourData.airports.forEach(function (airport) {
        createMarker(airport, markerDotHtml(AIRPORT_COLOR, 36, 18, 3, '✈️'), 110, 'airport');
    });
}

// 酒店周边滑雪场标记：滑雪场模式下显示精简“打车约X分钟 · Xkm”标签，点击弹出详情/再点关闭
function skiMarkerHtml(ski, showLabel) {
    if (!ski) return '';
    let label = '';
    if (showLabel) {
        const km = (ski.distance / 1000).toFixed(1);
        const mins = Math.round(ski.duration / 60);
        const idx = parseInt(String(ski.id).split('-')[1], 10) || 0;
        const pos = ['above', 'below', 'below', 'above', 'left', 'below'][(idx - 1 + 6) % 6];
        label = '<div class="ski-label compact ' + pos + '">打车约 ' + mins + ' 分钟 · ' + km + 'km</div>';
    }
    return '<div class="ski-mk"><div class="ski-dot">⛷️</div>' + label + '</div>';
}

function findSki(id) {
    return (tourData.skiResorts || []).find(function (s) { return s.id === id; });
}

function addSkiMarkers() {
    if (!map || !tourData.skiResorts) return;
    tourData.skiResorts.forEach(function (ski) {
        const pos = [ski.lng, ski.lat];
        coords[ski.id] = pos;
        const marker = new AMap.Marker({
            position: pos,
            content: skiMarkerHtml(ski, false),
            anchor: 'center',
            title: ski.name,
            zIndex: 115
        });
        marker.on('click', function () {
            lastMarkerClickAt = Date.now();
            const closing = (openPoiId === ski.id);
            openPoiPopup(ski.id, { toggle: true });
            // 点开某个滑雪场：高亮它对应酒店的路线；关闭时恢复滑雪场模式全景线
            if (closing) { if (skiMode) drawSkiLines(null); }
            else drawSkiLines(ski.id);
        });
        map.add(marker);
        skiMarkers[ski.id] = marker;
    });
}

// ========== 信息窗 ==========
// 滑雪场路线指示：酒店→滑雪场 虚线 + 方向箭头（showDir）
let skiLines = [];
function clearSkiLines() {
    if (map) skiLines.forEach(function (l) { map.remove(l); });
    skiLines = [];
}
function drawSkiLines(hotId) {
    clearSkiLines();
    if (!map || !tourData.skiResorts) return;
    tourData.skiResorts.forEach(function (ski) {
        if (hotId && ski.id !== hotId) return;
        const a = coords[ski.hotel];
        const b = coords[ski.id];
        if (!a || !b) return;
        const line = new AMap.PolyLine({
            path: [a, b],
            strokeColor: hotId ? '#ffb300' : '#4fc3f7',
            strokeWeight: hotId ? 7 : 5,
            strokeOpacity: 0.92,
            strokeStyle: 'dashed',
            showDir: true,
            zIndex: 60,
            bubble: true
        });
        map.add(line);
        skiLines.push(line);
    });
}

function buildPopup(id) {
    const info = getPoi(id);
    if (!info) return '';
    const type = info.type;
    const data = info.data;

    if (type === 'hotel') {
        return '<div class="popup-title">🏨 ' + esc(data.name) + '</div>' +
            '<div class="popup-address">📍 ' + esc(data.address || '') + '</div>' +
            (data.breakfast ? '<div class="popup-address">🍽️ 早餐：' + esc(data.breakfast) + '</div>' : '') +
            (data.spa ? '<div class="popup-address">♨️ ' + esc(data.spa) + '</div>' : '') +
            (data.gym ? '<div class="popup-address">🏋️ 健身房：' + esc(data.gym) + '</div>' : '') +
            (data.laundry ? '<div class="popup-address">🧺 ' + esc(data.laundry) + '</div>' : '') +
            '<div class="popup-desc">' + esc(data.note || '') + '</div>' +
            '<span class="popup-tag">住宿 · 第' + (data.days || []).join('/') + '天</span>';
    }

    if (type === 'ski') {
        const hotelInfo = getPoi(data.hotel);
        const hotelName = hotelInfo ? hotelInfo.data.name : '酒店';
        const km = (data.distance / 1000).toFixed(1);
        const mins = Math.round(data.duration / 60);
        const copyTxt = data.name + '｜' + (data.address || '') +
            (data.tel ? '｜电话 ' + data.tel : '') +
            '｜距' + hotelName + '约 ' + km + 'km · 打车约 ' + mins + ' 分钟';
        return '<div class="popup-title">⛷️ ' + esc(data.name) + '</div>' +
            '<div class="popup-address">🏨 距' + esc(hotelName) + '约 ' + km + ' km · 打车约 ' + mins + ' 分钟</div>' +
            '<div class="popup-desc">' + esc(data.brief || data.note || '') + '</div>' +
            (data.tel ? '<div class="popup-address">📞 ' + esc(data.tel) + '</div>' : '') +
            '<button type="button" class="popup-copy" data-copy="' + esc(copyTxt) + '">📋 一键复制</button>' +
            '<span class="popup-tag">酒店周边 · 滑雪场</span>';
    }

    if (type === 'airport') {
        return '<div class="popup-title">✈️ ' + esc(data.name) + '</div>' +
            '<div class="popup-address">📍 ' + esc(data.address || '') + '</div>' +
            '<div class="popup-address">🏷️ 机场代码：' + esc(data.code || '') + '</div>' +
            '<div class="popup-desc">' + esc(data.note || '') + '</div>' +
            '<span class="popup-tag">机场 · 第' + (data.days || []).join('/') + '天</span>';
    }

    // 景点 / 市集 / 餐饮 / 体验
    const address = data.resolvedAddress || data.address || '';
    // 信息窗只保留一句话简介（brief ≤20 字），详情去时间线/出团通知
    return '<div class="popup-title">🎯 ' + esc(data.name) + '</div>' +
        '<div class="popup-address">📍 ' + esc(address) + '</div>' +
        '<div class="popup-desc">' + esc(data.brief || data.description || '') + '</div>' +
        '<button type="button" class="popup-copy" data-copy="' + esc(data.name + '｜' + address) + '">📋 一键复制</button>' +
        '<span class="popup-tag">第' + (data.days || [data.day]).join('/') + '天</span>';
}

// 信息窗"一键复制"：InfoWindow 内容为动态注入，用 document 级事件委托
document.addEventListener('click', function (e) {
    const btn = e.target && e.target.closest ? e.target.closest('.popup-copy') : null;
    if (!btn) return;
    const text = btn.getAttribute('data-copy') || '';
    if (window.CBMTracker && window.CBMTracker.copyText) window.CBMTracker.copyText(text, '已复制，可直接粘贴发群里');
});

function openPoiPopup(id, opts) {
    opts = opts || {};
    const c = coords[id];
    if (!map || !c) return;
    if (opts.toggle && openPoiId === id) {
        infoWindow.close();
        openPoiId = null;
        return;
    }
    infoWindow.setContent(buildPopup(id));
    infoWindow.open(map, c);
    openPoiId = id;
}

// ========== 路线规划 ==========
function drive(from, to) {
    return new Promise(function (resolve) {
        let done = false;
        const timer = setTimeout(function () {
            if (!done) { done = true; resolve({ ok: false, info: '请求超时' }); }
        }, 10000);
        try {
            if (!drivingService) {
                const opts = { hideMarkers: true };
                if (AMap.DrivingPolicy && AMap.DrivingPolicy.LEAST_TIME != null) opts.policy = AMap.DrivingPolicy.LEAST_TIME;
                drivingService = new AMap.Driving(opts);
            }
            drivingService.search(
                new AMap.LngLat(from[0], from[1]),
                new AMap.LngLat(to[0], to[1]),
                function (status, result) {
                    if (done) return;
                    done = true;
                    clearTimeout(timer);
                    const info = infoOf(result, status);
                    if (status === 'complete' && result && result.routes && result.routes.length) {
                        const r = result.routes[0];
                        const path = [];
                        (r.steps || []).forEach(function (s) {
                            (s.path || []).forEach(function (p) { path.push([p.lng, p.lat]); });
                        });
                        if (path.length < 2) path.push([from[0], from[1]], [to[0], to[1]]);
                        resolve({ ok: true, distance: r.distance || 0, time: r.time || 0, path: path });
                    } else {
                        resolve({ ok: false, info: info });
                    }
                }
            );
        } catch (e) {
            done = true;
            clearTimeout(timer);
            resolve({ ok: false, info: String(e && e.message || e) });
        }
    });
}

function nameOf(id) {
    const info = getPoi(id);
    return info ? info.data.name : id;
}

async function prepareRoutes() {
    if (routesPrepared) return;
    routesPrepared = true;

    for (const day of tourData.itinerary) {
        const ids = day.routeIds || [];
        const cached = (typeof ROUTE_CACHE !== 'undefined' && ROUTE_CACHE && ROUTE_CACHE.routes && ROUTE_CACHE.routes[day.day]) || [];
        const legs = [];

        for (let i = 0; i < ids.length - 1; i++) {
            if (state.fatal) return;
            const fromId = ids[i];
            const toId = ids[i + 1];
            if (isFlightLeg(fromId, toId)) {
                legs.push({ type: 'flight', ok: true, from: fromId, to: toId });
                continue;
            }
            const cLeg = cached[i];
            if (cLeg && cLeg.from === fromId && cLeg.to === toId) {
                if (cLeg.ok && Array.isArray(cLeg.path) && cLeg.path.length >= 2) {
                    legs.push(cLeg);
                    continue;
                }
                if (!cLeg.ok) {
                    legs.push(cLeg);
                    continue;
                }
            }
            const from = coords[fromId];
            const to = coords[toId];
            if (!from || !to) {
                legs.push({ type: 'drive', ok: false, error: '缺少坐标', from: fromId, to: toId });
                continue;
            }
            const r = await drive(from, to);
            if (r.ok) {
                legs.push({ type: 'drive', ok: true, distance: r.distance, time: r.time, path: r.path, from: fromId, to: toId });
            } else {
                console.warn('[路线规划失败] 第' + day.day + '天 ' + nameOf(fromId) + ' → ' + nameOf(toId) + '：' + r.info + '，改用直线示意');
                legs.push({ type: 'drive', ok: false, error: r.info, from: fromId, to: toId });
            }
        }
        dayLegs[day.day] = legs;
    }

    if (showRoutes) drawAllRoutes();
}

function arcPath(a, b) {
    const x1 = a[0], y1 = a[1], x2 = b[0], y2 = b[1];
    const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
    const dx = x2 - x1, dy = y2 - y1;
    const cx = mx - dy * 0.22, cy = my + dx * 0.22;
    const pts = [];
    for (let i = 0; i <= 40; i++) {
        const t = i / 40, u = 1 - t;
        pts.push([u * u * x1 + 2 * u * t * cx + t * t * x2, u * u * y1 + 2 * u * t * cy + t * t * y2]);
    }
    return pts;
}

function clearRouteLayers() {
    if (!map) return;
    Object.keys(routeLayers).forEach(function (day) {
        routeLayers[day].forEach(function (line) { map.remove(line); });
        routeLayers[day] = [];
    });
}

function drawAllRoutes() {
    clearRouteLayers();
    if (!showRoutes || !map) return;

    tourData.itinerary.forEach(function (day) {
        if (activeDay && day.day !== activeDay) return;
        const ids = day.routeIds || [];
        const legs = dayLegs[day.day] || [];
        const color = DAY_COLORS[day.day] || '#666';
        routeLayers[day.day] = routeLayers[day.day] || [];

        legs.forEach(function (leg, i) {
            const from = coords[ids[i]];
            const to = coords[ids[i + 1]];
            if (!from || !to) return;
            let line;
            if (leg.type === 'flight') {
                line = new AMap.Polyline({
                    path: arcPath(from, to),
                    strokeColor: color, strokeWeight: 3, strokeOpacity: 0.85,
                    strokeStyle: 'dashed', strokeDasharray: [10, 8],
                    geodesic: true, zIndex: 40
                });
            } else if (leg.ok && leg.path && leg.path.length >= 2) {
                line = new AMap.Polyline({
                    path: leg.path,
                    strokeColor: color, strokeWeight: 5, strokeOpacity: 0.75,
                    lineJoin: 'round', lineCap: 'round', showDir: true, zIndex: 40
                });
            } else if (leg.type === 'drive' && !leg.ok && leg.error !== '缺少坐标') {
                line = new AMap.Polyline({
                    path: [from, to],
                    strokeColor: color, strokeWeight: 3, strokeOpacity: 0.55,
                    strokeStyle: 'dashed', strokeDasharray: [6, 6], zIndex: 35
                });
            } else {
                return;
            }
            map.add(line);
            routeLayers[day.day].push(line);
        });
    });
}

function updateRouteToggleBtn() {
    const btn = $('routeToggleBtn');
    if (btn) btn.textContent = showRoutes ? '🛤️ 隐藏游览路线' : '🛤️ 显示游览路线';
}

function toggleDayRoute() {
    showRoutes = !showRoutes;
    updateRouteToggleBtn();
    drawAllRoutes();
}

// ========== 顶部按天筛选（全部 / DAY 1-4） ==========
function initDayFilter() {
    const bar = $('dayFilter');
    if (bar) {
        bar.addEventListener('click', function (e) {
            const btn = e.target.closest('.day-filter-btn');
            if (!btn) return;
            if (btn.dataset.day === 'ski') selectSkiMode();
            else {
                selectDay(Number(btn.dataset.day), { fit: true });
                if (window.CBMTracker && Number(btn.dataset.day) > 0) window.CBMTracker.track('day_filter', 'DAY ' + btn.dataset.day);
            }
        });
    }
    selectDay(0, { fit: true });
}

function dayMarkerIds(day) {
    const d = tourData.itinerary.find(function (x) { return x.day === day; });
    if (!d) return [];
    const ids = (d.routeIds && d.routeIds.length ? d.routeIds : (d.attractionIds || [])).slice();
    return ids.filter(function (id, i) { return ids.indexOf(id) === i; });
}

function selectDay(day, opts) {
    opts = opts || {};
    skiMode = false;
    clearSkiLines();
    activeDay = day < 0 || day > 4 ? 0 : day;

    document.querySelectorAll('.day-filter-btn').forEach(function (btn) {
        const on = btn.dataset.day === String(activeDay);
        btn.classList.toggle('is-active', on);
        btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    document.querySelectorAll('.day-item').forEach(function (item) {
        item.classList.toggle('active', activeDay > 0 && item.id === 'day-' + activeDay);
    });

    if (!map) return;

    const visibleSet = activeDay > 0 ? dayMarkerIds(activeDay) : null;
    Object.keys(markers).forEach(function (id) {
        const m = markers[id];
        if (!m) return;
        const visible = !visibleSet || visibleSet.indexOf(id) >= 0;
        if (visible) { m.show ? m.show() : m.setMap(map); m._poiHidden = false; }
        else { m.hide ? m.hide() : m.setMap(null); m._poiHidden = true; }
    });
    // 滑雪场标记：仅在「全部」显示普通圆点，DAY 1-4 隐藏
    Object.keys(skiMarkers).forEach(function (id) {
        const m = skiMarkers[id];
        if (!m) return;
        m.setContent(skiMarkerHtml(findSki(id), false));
        if (activeDay === 0) { m.show ? m.show() : m.setMap(map); m._poiHidden = false; }
        else { m.hide ? m.hide() : m.setMap(null); m._poiHidden = true; }
    });

    // 选定某一天时自动展示当天路线
    if (activeDay > 0 && !showRoutes) {
        showRoutes = true;
        updateRouteToggleBtn();
    }
    drawAllRoutes();
    updateLabelVisibility();

    if (opts.fit !== false) {
        let list;
        if (activeDay > 0) {
            list = dayMarkerIds(activeDay).map(function (id) { return markers[id]; }).filter(Boolean);
        } else {
            list = Object.keys(markers).map(function (id) { return markers[id]; }).filter(Boolean)
                .concat(Object.keys(skiMarkers).map(function (id) { return skiMarkers[id]; }));
        }
        if (list.length) map.setFitView(list, false, [60, 84, 60, 60], activeDay > 0 ? 13 : 14);
    }
}

// 滑雪场模式：显示两个酒店周边滑雪场，并标注打车时间/距离
function selectSkiMode() {
    skiMode = true;
    activeDay = 0;
    if (window.CBMTracker) window.CBMTracker.track('ski_mode');
    document.querySelectorAll('.day-filter-btn').forEach(function (btn) {
        const on = btn.dataset.day === 'ski';
        btn.classList.toggle('is-active', on);
        btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    document.querySelectorAll('.day-item').forEach(function (item) { item.classList.remove('active'); });
    if (!map) return;

    Object.keys(markers).forEach(function (id) {
        const m = markers[id];
        if (!m) return;
        const keep = (id === 'hotel-1' || id === 'hotel-2');
        if (keep) { m.show ? m.show() : m.setMap(map); m._poiHidden = false; }
        else { m.hide ? m.hide() : m.setMap(null); m._poiHidden = true; }
    });
    Object.keys(skiMarkers).forEach(function (id) {
        const m = skiMarkers[id];
        if (!m) return;
        m.setContent(skiMarkerHtml(findSki(id), true));
        m.show ? m.show() : m.setMap(map);
        m._poiHidden = false;
    });
    if (showRoutes) {
        showRoutes = false;
        updateRouteToggleBtn();
    }
    drawAllRoutes();
    drawSkiLines(null);
    updateLabelVisibility();

    const list = Object.keys(skiMarkers).map(function (id) { return skiMarkers[id]; })
        .concat([markers['hotel-1'], markers['hotel-2']]).filter(Boolean);
    if (list.length) map.setFitView(list, false, [60, 90, 60, 70], 10);
}

// ========== 侧栏渲染 ==========
function renderItinerary() {
    const itineraryList = $('itineraryList');
    if (!itineraryList) return;
    itineraryList.innerHTML = '';

    tourData.itinerary.forEach(function (day) {
        const dayItem = document.createElement('div');
        dayItem.className = 'day-item';
        dayItem.id = 'day-' + day.day;
        dayItem.setAttribute('role', 'button');
        dayItem.setAttribute('tabindex', '0');
        dayItem.setAttribute('aria-label', '查看' + day.title + '并定位地图');
        dayItem.onclick = function () { showDayRoute(day.day); };

        const places = (day.attractionIds || []).map(function (id) {
            const attr = tourData.attractions.find(function (a) { return a.id === id; });
            return attr ? attr.name : '';
        }).filter(Boolean).join('、');

        dayItem.innerHTML =
            '<div class="day-header">' +
                '<span>' + esc(day.title) + '</span>' +
                '<span class="day-date">' + esc(day.date) + '</span>' +
            '</div>' +
            (day.meals ? '<div class="day-meals">🍽️ ' +
                esc(day.meals.breakfast || '自理') + '早餐 | ' +
                esc(day.meals.lunch || '自理') + '午餐 | ' +
                esc(day.meals.dinner || '自理') + '晚餐</div>' : '') +
            '<div class="day-places">' + esc(places || '（行程结束）') + '</div>';

        itineraryList.appendChild(dayItem);
    });
}

function renderSkiList() {
    const box = $('skiList');
    if (!box || !tourData.skiResorts) return;
    box.innerHTML = tourData.skiResorts.map(function (s) {
        const km = (s.distance / 1000).toFixed(1);
        const mins = Math.round(s.duration / 60);
        const hotelShort = s.hotel === 'hotel-1' ? '金水鹤酒店' : '星程酒店';
        return '<button type="button" class="ski-item" data-ski="' + s.id + '">' +
            '<span class="ski-item-name">⛷ ' + esc(s.name) + '</span>' +
            '<span class="ski-item-meta">距' + hotelShort + ' ' + km + ' km · 打车约 ' + mins + ' 分钟</span>' +
            '</button>';
    }).join('');
    box.addEventListener('click', function (e) {
        const btn = e.target.closest('.ski-item');
        if (!btn) return;
        selectSkiMode();
        focusLocation('ski-' + btn.dataset.ski);
    });
}

function renderTips() {
    const tipsList = $('tipsList');
    if (!tipsList) return;
    tipsList.innerHTML = '';
    tourData.tips.forEach(function (tip) {
        const tipItem = document.createElement('div');
        tipItem.className = 'tip-item ' + tip.category;
        tipItem.innerHTML = '<span class="tip-icon">' + esc(tip.icon) + '</span><span>' + esc(tip.text) + '</span>';
        tipsList.appendChild(tipItem);
    });
}

function renderFlightInfo() {
    const flightInfo = $('flightInfo');
    if (!flightInfo) return;
    const departure = tourData.flights && tourData.flights.departure;
    const returnFlight = tourData.flights && tourData.flights.return;
    let html = '<div class="flight-info">';

    if (departure) {
        html += '<div class="flight-item">' +
            '<div class="flight-direction">去程 ✈️</div>' +
            '<div class="flight-detail"><strong>' + esc(departure.flightNo) + '</strong> ' + esc(departure.airline) + '<br>' + esc(departure.date) + '</div>' +
            '<div class="flight-time">' + esc(departure.departTime) + ' ' + esc(departure.departLocation) + ' →<br>' +
            esc(departure.arriveTime) + ' ' + esc(departure.arriveLocation) + '</div>' +
            '</div>';
    }
    if (returnFlight) {
        html += '<div class="flight-item">' +
            '<div class="flight-direction">返程 ✈️</div>' +
            '<div class="flight-detail"><strong>' + esc(returnFlight.flightNo) + '</strong> ' + esc(returnFlight.airline) + '<br>' + esc(returnFlight.date) + '</div>' +
            '<div class="flight-time">' + esc(returnFlight.departTime) + ' ' + esc(returnFlight.departLocation) + ' →<br>' +
            esc(returnFlight.arriveTime) + ' ' + esc(returnFlight.arriveLocation) + '</div>' +
            '</div>';
    }
    html += '</div>';
    flightInfo.innerHTML = html;
}

function renderHotelList() {
    const hotelList = $('hotelList');
    if (!hotelList) return;
    let html = '<div class="hotel-list">';
    tourData.hotels.forEach(function (hotel) {
        html += '<div class="hotel-item">' +
            '<div class="hotel-name">' + esc(hotel.name) + '</div>' +
            '<div class="hotel-address">📍 ' + esc(hotel.address || '') + '</div>' +
            (hotel.phone ? '<div class="hotel-phone">📞 ' + esc(hotel.phone) + '</div>' : '') +
            (hotel.breakfast ? '<div class="hotel-address">🍽️ 早餐：' + esc(hotel.breakfast) + '</div>' : '') +
            (hotel.spa ? '<div class="hotel-address">♨️ ' + esc(hotel.spa) + '</div>' : '') +
            (hotel.gym ? '<div class="hotel-address">🏋️ ' + esc(hotel.gym) + '</div>' : '') +
            (hotel.laundry ? '<div class="hotel-address">🧺 ' + esc(hotel.laundry) + '</div>' : '') +
            (hotel.rating ? '<div class="hotel-rating">⭐ ' + esc(hotel.rating) + '/5</div>' : '') +
            '<div class="hotel-address">🛏️ ' + esc(hotel.note || '') + '</div>' +
            '</div>';
    });
    html += '</div>';
    hotelList.innerHTML = html;
}

function renderDetailSchedule() {
    const detailSchedule = $('detailSchedule');
    if (!detailSchedule) return;
    let html = '<div class="detail-schedule">';
    tourData.itinerary.forEach(function (day) {
        html += '<div class="day-schedule">' +
            '<div class="day-schedule-header" id="schedule-header-' + day.day + '" role="button" tabindex="0" aria-expanded="false" aria-controls="schedule-day-' + day.day + '" onclick="toggleDaySchedule(' + day.day + ')">' +
                '<span>' + esc(day.title) + '</span>' +
                '<a class="schedule-jump" href="timeline.html#day' + day.day + '" target="_blank" rel="noopener" title="跳转到超详细时间线对应天（新标签）" onclick="event.stopPropagation()">超详细 ↗</a>' +
                '<span class="toggle-icon">▼</span>' +
            '</div>' +
            '<div class="day-schedule-content" id="schedule-day-' + day.day + '">';
        (day.activities || []).forEach(function (activity) {
            html += '<div class="activity-item">' +
                '<span class="activity-time">' + esc(activity.time) + '</span>' +
                '<span class="activity-desc">' + esc(activity.activity) + '</span>' +
                '<span class="activity-location">@' + esc(activity.location || '') + '</span>' +
                '</div>';
        });
        html += '</div></div>';
    });
    html += '</div>';
    detailSchedule.innerHTML = html;
}

function toggleDaySchedule(day) {
    const content = $('schedule-day-' + day);
    const header = $('schedule-header-' + day);
    const expanded = content ? !content.classList.contains('expanded') : false;
    if (content) content.classList.toggle('expanded', expanded);
    if (header) {
        header.classList.toggle('expanded', expanded);
        header.setAttribute('aria-expanded', expanded ? 'true' : 'false');
    }
}

function renderEmergencyContacts() {
    const emergencyContacts = $('emergencyContacts');
    if (!emergencyContacts) return;
    let html = '<div class="emergency-contacts">';
    tourData.emergencyContacts.forEach(function (contact) {
        html += '<div class="contact-item">' +
            '<div class="contact-name">' + esc(contact.name) + '</div>' +
            '<div class="contact-phone">📞 ' + esc(contact.phone) + '</div>' +
            '</div>';
    });
    html += '</div>';
    emergencyContacts.innerHTML = html;
}

function renderDataVersion() {
    const dataVersion = $('dataVersion');
    if (!dataVersion) return;
    let cacheNote = '';
    if (typeof ROUTE_CACHE !== 'undefined' && ROUTE_CACHE && ROUTE_CACHE.generatedAt) {
        cacheNote = ' · 路线缓存: ' + ROUTE_CACHE.generatedAt;
    }
    dataVersion.innerHTML =
        '<div class="version-info">📊 数据版本: v' + esc(DATA_VERSION) + ' | 更新时间: ' + esc(DATA_LAST_UPDATED) + esc(cacheNote) + '</div>' +
        '<div class="refresh-hint">💡 数据更新后请刷新页面 (F5 或 Ctrl+R)</div>';
}

function updatePageTitle() {
    const info = tourData.info || {};
    const tourNo = $('tourNo');
    const tripDates = $('tripDates');
    if (tourNo && info.tourNo) tourNo.textContent = info.tourNo;
    if (tripDates && info.dates) tripDates.textContent = info.dates;
}

// ========== 快速定位 ==========
function populateLocationSelect() {
    const select = $('locationSelect');
    if (!select) return;
    select.innerHTML = '<option value="">-- 选择要查看的地点 --</option>';

    let airportGroup = '<optgroup label="✈️ 机场">';
    tourData.airports.forEach(function (airport) {
        airportGroup += '<option value="airport-' + airport.id + '">🛫 ' + esc(airport.name) + ' (' + esc(airport.code) + ')</option>';
    });
    airportGroup += '</optgroup>';
    select.innerHTML += airportGroup;

    let hotelGroup = '<optgroup label="🏨 酒店">';
    tourData.hotels.forEach(function (hotel) {
        hotelGroup += '<option value="hotel-' + hotel.id + '">🏨 ' + esc(hotel.name) + '</option>';
    });
    hotelGroup += '</optgroup>';
    select.innerHTML += hotelGroup;

    let attractionGroup = '<optgroup label="🎯 主要景点">';
    tourData.attractions.filter(function (attr) { return attr.duration; }).forEach(function (attr) {
        attractionGroup += '<option value="attraction-' + attr.id + '">📍 ' + esc(attr.name) + ' (' + esc(attr.duration) + ')</option>';
    });
    attractionGroup += '</optgroup>';
    select.innerHTML += attractionGroup;

    let allAttractionGroup = '<optgroup label="📍 所有景点 / 地点">';
    tourData.attractions.forEach(function (attr) {
        allAttractionGroup += '<option value="attraction-' + attr.id + '">D' + attr.day + ' - ' + esc(attr.name) + '</option>';
    });
    allAttractionGroup += '</optgroup>';
    select.innerHTML += allAttractionGroup;

    let skiGroup = '<optgroup label="⛷ 酒店周边滑雪场">';
    (tourData.skiResorts || []).forEach(function (ski) {
        const km = (ski.distance / 1000).toFixed(1);
        const mins = Math.round(ski.duration / 60);
        skiGroup += '<option value="ski-' + ski.id + '">⛷ ' + esc(ski.name) + '（' + km + ' km / 约' + mins + '分钟）</option>';
    });
    skiGroup += '</optgroup>';
    select.innerHTML += skiGroup;
}

function focusLocation(value) {
    if (!value) return;
    const idx = value.indexOf('-');
    const type = value.slice(0, idx);
    const id = value.slice(idx + 1);

    let target = null;
    let zoom = 15;
    if (type === 'airport') {
        target = tourData.airports.find(function (a) { return a.id === id; });
        zoom = 13;
    } else if (type === 'hotel') {
        target = tourData.hotels.find(function (h) { return h.id === id; });
        zoom = 15;
    } else if (type === 'attraction') {
        target = tourData.attractions.find(function (a) { return a.id === id; });
        zoom = 15;
    } else if (type === 'ski') {
        target = (tourData.skiResorts || []).find(function (s) { return s.id === id; });
        zoom = 14;
    }
    if (!target) return;

    const c = coords[target.id];
    if (map && c) {
        // 瞬时完成缩放定位，避免动画被信息窗打断导致地图停在半路
        map.setZoomAndCenter(zoom, new AMap.LngLat(c[0], c[1]), true);
        setTimeout(function () { openPoiPopup(target.id); }, 120);
    }
}



function showDayRoute(day) {
    if (window.CBMTracker) window.CBMTracker.track('day_filter', '侧栏 DAY ' + day);
    selectDay(day, { fit: true });
}

function fitAllMarkers() {
    selectDay(0, { fit: true });
}

// ========== 浏览量和点赞 ==========
function safeLocalStorage(action, key, value) {
    try {
        if (typeof localStorage === 'undefined') return null;
        const testKey = '__localStorage_test__';
        localStorage.setItem(testKey, 'test');
        localStorage.removeItem(testKey);
        switch (action) {
            case 'get': return localStorage.getItem(key);
            case 'set': localStorage.setItem(key, value); return true;
            case 'remove': localStorage.removeItem(key); return true;
            default: return null;
        }
    } catch (error) {
        console.error('localStorage 操作失败:', error.message);
        return null;
    }
}

function formatNumber(num) {
    return String(num).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

function initStats() {
    // 优先由 track.js 使用服务器数据库统计；仅在后端不可用时才退回本地计数
    if (window.CBMTracker) return;
    // 浏览量：每打开一次页面 +1（本机 localStorage 统计，无后端）
    let views = parseInt(safeLocalStorage('get', 'cbmountain_views') || '0', 10);
    if (isNaN(views) || views < 0) views = 0;
    views += 1;
    safeLocalStorage('set', 'cbmountain_views', String(views));

    let likes = parseInt(safeLocalStorage('get', 'cbmountain_likes') || '0', 10);
    if (isNaN(likes) || likes < 0) likes = 0;

    updateStatsDisplay(views, likes);

    const likeBtn = $('likeBtn');
    if (likeBtn) {
        likeBtn.addEventListener('click', function () { handleLike(); });
        likeBtn.addEventListener('keydown', function (e) {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                handleLike();
            }
        });
    }
}

function updateStatsDisplay(views, likes) {
    const viewCountEl = $('viewCount');
    const likeCountEl = $('likeCount');
    if (viewCountEl) viewCountEl.textContent = formatNumber(views);
    if (likeCountEl) likeCountEl.textContent = formatNumber(likes);
}

function handleLike() {
    let likes = parseInt(safeLocalStorage('get', 'cbmountain_likes') || '0', 10);
    if (isNaN(likes) || likes < 0) likes = 0;
    likes += 1;
    safeLocalStorage('set', 'cbmountain_likes', String(likes));

    const likeCountEl = $('likeCount');
    if (likeCountEl) {
        likeCountEl.style.transform = 'scale(1.3)';
        setTimeout(function () {
            likeCountEl.textContent = formatNumber(likes);
            likeCountEl.style.transform = 'scale(1)';
        }, 150);
    }

    createFloatingStars();

    const likeBtn = $('likeBtn');
    if (likeBtn) {
        likeBtn.classList.add('liked');
        setTimeout(function () { likeBtn.classList.remove('liked'); }, 300);
    }
}

function createFloatingStars() {
    if (prefersReducedMotion()) return;
    const likeBtn = $('likeBtn');
    if (!likeBtn) return;
    const starCount = Math.floor(Math.random() * 5) + 8;
    for (let i = 0; i < starCount; i++) {
        setTimeout(function () {
            const star = document.createElement('div');
            star.className = 'floating-star';
            star.innerHTML = '⭐';
            const btnRect = likeBtn.getBoundingClientRect();
            const startX = btnRect.left + btnRect.width / 2;
            const startY = btnRect.top + btnRect.height / 2;
            const angle = (Math.random() * 360) * (Math.PI / 180);
            const distance = 50 + Math.random() * 80;
            const endX = startX + Math.cos(angle) * distance;
            const endY = startY - Math.sin(angle) * distance - 50;
            const size = 12 + Math.random() * 12;

            star.style.cssText =
                'position:fixed;left:' + startX + 'px;top:' + startY + 'px;font-size:' + size + 'px;' +
                'pointer-events:none;z-index:10000;opacity:1;' +
                'transform:translate(-50%,-50%) scale(0);' +
                'transition:all 1s cubic-bezier(0.25,0.46,0.45,0.94);';
            document.body.appendChild(star);

            requestAnimationFrame(function () {
                star.style.transform = 'translate(' + (endX - startX) + 'px,' + (endY - startY) + 'px) scale(1.5) rotate(' + Math.floor(Math.random() * 360) + 'deg)';
                star.style.opacity = '0';
            });

            setTimeout(function () {
                if (star.parentNode) star.parentNode.removeChild(star);
            }, 1000);
        }, i * 50);
    }
}

// ========== 雪景动态背景 / 飘雪 ==========
const BG_IMAGES = [
    'assets/bg/bg-01-tianchi-snow.webp',
    'assets/bg/bg-02-tianchi-clouds.webp',
    'assets/bg/bg-03-tianchi-winter.webp',
    'assets/bg/bg-04-tianchi-blue-snow.webp'
];
let bgIndex = 0;
let bgShowingA = true;
let bgTimer = null;

function initBackground() {
    const a = $('bgSlideA');
    const b = $('bgSlideB');
    if (!a || !b) return;
    a.style.backgroundImage = "url('" + BG_IMAGES[0] + "')";
    if (prefersReducedMotion()) {
        // 静态显示第一张雪景，不轮播、不飘雪
        const canvas = $('snowCanvas');
        if (canvas) canvas.style.display = 'none';
        return;
    }
    // 空闲时预加载其余背景图
    BG_IMAGES.slice(1).forEach(function (src) {
        const img = new Image();
        img.src = src;
    });
    const advance = function () {
        if (document.hidden) return;
        bgIndex = (bgIndex + 1) % BG_IMAGES.length;
        const cur = bgShowingA ? a : b;
        const nxt = bgShowingA ? b : a;
        nxt.style.backgroundImage = "url('" + BG_IMAGES[bgIndex] + "')";
        nxt.classList.add('is-active');
        cur.classList.remove('is-active');
        bgShowingA = !bgShowingA;
    };
    bgTimer = setInterval(advance, 5500);
    document.addEventListener('visibilitychange', function () {
        if (document.hidden) {
            clearInterval(bgTimer);
            bgTimer = null;
        } else if (!bgTimer) {
            bgTimer = setInterval(advance, 5500);
        }
    });
    initSnow();
}

function initSnow() {
    const canvas = $('snowCanvas');
    if (!canvas || !canvas.getContext) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    let w = 0, h = 0, flakes = [], raf = null, resizeTimer = null;
    let count = window.innerWidth < 768 ? 55 : 110;

    function resize() {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        w = window.innerWidth;
        h = window.innerHeight;
        count = w < 768 ? 55 : 110;
        canvas.width = Math.floor(w * dpr);
        canvas.height = Math.floor(h * dpr);
        canvas.style.width = w + 'px';
        canvas.style.height = h + 'px';
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    function makeFlakes() {
        flakes = [];
        for (let i = 0; i < count; i++) {
            const big = Math.random() < 0.28;
            flakes.push({
                x: Math.random() * w,
                y: Math.random() * h,
                r: big ? 2.6 + Math.random() * 1.8 : 1.1 + Math.random() * 1.8,
                speed: big ? 0.9 + Math.random() * 1.3 : 0.45 + Math.random() * 0.85,
                drift: (Math.random() - 0.5) * 0.55,
                alpha: big ? 0.7 + Math.random() * 0.28 : 0.4 + Math.random() * 0.45,
                tint: Math.random() < 0.35 ? '219,236,255' : '255,255,255',
                phase: Math.random() * Math.PI * 2
            });
        }
    }
    function draw(t) {
        ctx.clearRect(0, 0, w, h);
        for (let i = 0; i < flakes.length; i++) {
            const f = flakes[i];
            f.y += f.speed;
            f.x += f.drift + Math.sin(t / 1800 + f.phase) * 0.32;
            if (f.y > h + 10) { f.y = -10; f.x = Math.random() * w; }
            if (f.x < -10) f.x = w + 10;
            else if (f.x > w + 10) f.x = -10;
            ctx.beginPath();
            ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(' + f.tint + ',' + f.alpha + ')';
            ctx.fill();
        }
        raf = requestAnimationFrame(draw);
    }
    resize();
    makeFlakes();
    raf = requestAnimationFrame(draw);
    window.addEventListener('resize', function () {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(function () { resize(); makeFlakes(); }, 150);
    });
    document.addEventListener('visibilitychange', function () {
        if (document.hidden) {
            if (raf) { cancelAnimationFrame(raf); raf = null; }
        } else if (!raf && !prefersReducedMotion()) {
            raf = requestAnimationFrame(draw);
        }
    });
}

// ========== 启动 ==========
document.addEventListener('DOMContentLoaded', function () {
    if (typeof tourData === 'undefined') return;
    updatePageTitle();
    renderDataVersion();
    renderFlightInfo();
    renderHotelList();
    renderItinerary();
    renderDetailSchedule();
    renderTips();
    renderEmergencyContacts();
    populateLocationSelect();
    renderSkiList();
    initStats();
    initBackground();
    boot();

    // Enter / Space 触发可点击的行程项与手风琴头
    document.addEventListener('keydown', function (e) {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        const target = e.target;
        if (!target || !target.closest) return;
        const el = target.closest('.day-item, .day-schedule-header');
        if (!el) return;
        e.preventDefault();
        el.click();
    });
});

window.addEventListener('load', function () {
    if (typeof tourData === 'undefined') {
        showFatal('数据加载失败', '请刷新页面重试。');
        return;
    }
    boot();
});
