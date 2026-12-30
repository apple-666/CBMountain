// 冬日旅行记 · 访问统计 / 点赞 / 事件记录（前端）
// 调用同源 PHP API：./api?action=visit|set_gender|like|event|stats
(function () {
    'use strict';

    var API = window.CBM_STATS_ENABLED ? 'api' : '';
    var LS_VID = 'cbm_vid';
    var LS_GENDER = 'cbm_gender';
    var LS_FROM = 'cbm_from';

    function lsGet(k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }
    function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }

    function makeVid() {
        var rand = '';
        if (window.crypto && window.crypto.getRandomValues) {
            var arr = new Uint8Array(8);
            window.crypto.getRandomValues(arr);
            for (var i = 0; i < arr.length; i++) rand += ('0' + arr[i].toString(16)).slice(-2);
        } else {
            for (var j = 0; j < 16; j++) rand += Math.floor(Math.random() * 16).toString(16);
        }
        return 'cbm-' + Date.now().toString(36) + '-' + rand;
    }

    var vid = lsGet(LS_VID);
    if (!/^[A-Za-z0-9_-]{8,64}$/.test(vid)) {
        vid = makeVid();
        lsSet(LS_VID, vid);
    }
    var gender = lsGet(LS_GENDER) === '男' || lsGet(LS_GENDER) === '女' ? lsGet(LS_GENDER) : '';

    // 渠道参数：?from=wechat 或 ?utm_source=xxx（首次进入后记住）
    try {
        var sp = new URLSearchParams(location.search);
        var from = sp.get('from') || sp.get('utm_source') || '';
        if (from) lsSet(LS_FROM, from.slice(0, 50));
    } catch (e) {}
    var fromChannel = lsGet(LS_FROM);

    var state = { views: 0, likes: 0, visitors: 0, liked: false };
    var likeBusy = false;

    function apiGet(action, extra) {
        if (!API) return Promise.resolve(state);
        var url = API + '?action=' + encodeURIComponent(action) + (extra || '');
        return fetch(url, { cache: 'no-store' }).then(function (r) { return r.json(); }).catch(function () { return null; });
    }
    function apiPost(action, payload) {
        if (!API) {
            if (action === 'like') state.likes++;
            return Promise.resolve({ok:true, views:1, visitors:1, likes:state.likes});
        }
        return fetch(API + '?action=' + encodeURIComponent(action), {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        }).then(function (r) { return r.json(); }).catch(function () { return null; });
    }

    function updateUI() {
        var v = document.getElementById('viewCount');
        if (v) v.textContent = String(state.views);
        var l = document.getElementById('likeCount');
        if (l) l.textContent = String(state.likes);
        var hv = document.getElementById('homeViews');
        if (hv) hv.textContent = String(state.views);
        var hl = document.getElementById('homeLikes');
        if (hl) hl.textContent = String(state.likes);
        var hv2 = document.getElementById('homeVisitors');
        if (hv2) hv2.textContent = String(state.visitors);
        ['likeBtn', 'homeLikeBtn'].forEach(function (id) {
            var btn = document.getElementById(id);
            if (!btn) return;
            btn.classList.toggle('liked', state.liked);
            btn.setAttribute('aria-pressed', state.liked ? 'true' : 'false');
        });
    }

    function refreshStats() {
        return apiGet('stats', '&vid=' + encodeURIComponent(vid)).then(function (res) {
            if (res && res.ok) {
                state.views = res.views || 0;
                state.likes = res.likes || 0;
                state.visitors = res.visitors || 0;
                state.liked = !!res.liked;
                updateUI();
            }
        });
    }

    function track(event, meta) {
        apiPost('event', { vid: vid, event: event, path: location.pathname, meta: meta == null ? '' : String(meta).slice(0, 200) });
    }

    function toggleLike() {
        // 每人可无限次点赞：每次点击都新增一次点赞
        if (likeBusy) return;
        likeBusy = true;
        apiPost('like', { vid: vid }).then(function (res) {
            likeBusy = false;
            if (res && res.ok) {
                state.liked = true;
                state.likes = res.likes || 0;
                updateUI();
            }
        });
    }

    // 分享按钮：优先系统分享面板（手机唤起微信/系统分享），不支持或失败时回退复制链接
    function shareToast(msg) {
        var old = document.getElementById('cbmShareToast');
        if (old && old.parentNode) old.parentNode.removeChild(old);
        var t = document.createElement('div');
        t.id = 'cbmShareToast';
        t.setAttribute('role', 'status');
        t.textContent = msg;
        t.setAttribute('style', 'position:fixed;left:50%;bottom:34px;transform:translateX(-50%);' +
            'background:rgba(8,37,57,.94);color:#f4fbff;padding:10px 20px;border-radius:999px;' +
            'font-size:14px;line-height:1.4;z-index:99999;box-shadow:0 8px 24px rgba(0,0,0,.28);pointer-events:none');
        document.body.appendChild(t);
        window.setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, 2200);
    }

    // 通用复制：安全上下文走 clipboard API，http 环境回退 execCommand
    function copyText(text, okMsg) {
        function done(ok) {
            shareToast(ok ? (okMsg || '已复制') : '复制失败，请长按手动复制');
        }
        function legacy() {
            var ta = document.createElement('textarea');
            ta.value = text;
            ta.setAttribute('readonly', '');
            ta.style.position = 'fixed';
            ta.style.opacity = '0';
            document.body.appendChild(ta);
            ta.select();
            var ok = false;
            try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
            document.body.removeChild(ta);
            done(ok);
        }
        if (navigator.clipboard && window.isSecureContext) {
            navigator.clipboard.writeText(text).then(function () { done(true); }, legacy);
        } else {
            legacy();
        }
    }

    function copyShareLink(url) {
        copyText(url, '链接已复制，去微信/朋友圈粘贴分享');
    }

    function shareUrl() { return location.href.split('#')[0]; }

    // 分享弹窗：展示海报图片（<img> 保证微信长按可保存/转发）+ 保存海报/复制链接/系统分享
    function buildShareModal() {
        var exist = document.getElementById('cbmShareMask');
        if (exist) return exist;
        var mask = document.createElement('div');
        mask.id = 'cbmShareMask';
        mask.className = 'cbm-share-mask';
        mask.setAttribute('role', 'dialog');
        mask.setAttribute('aria-modal', 'true');
        mask.setAttribute('aria-labelledby', 'cbmShareTitle');
        mask.hidden = true;
        mask.innerHTML =
            '<div class="cbm-share-card">' +
                '<button type="button" class="cbm-share-close" aria-label="关闭分享弹窗">✕</button>' +
                '<h3 id="cbmShareTitle">分享长白山秘境</h3>' +
                '<p class="cbm-share-tip">长按图片可保存或转发到朋友圈/微信，也可用下面按钮保存海报、复制链接</p>' +
                '<img class="cbm-share-img" src="assets/timeline-poster.png" alt="长白山秘境·延吉 4 日游分享海报" width="1680" height="1880">' +
                '<div class="cbm-share-actions">' +
                    '<a class="cbm-share-btn" href="assets/timeline-poster.png" download="长白山秘境分享海报.png">💾 保存海报</a>' +
                    '<button type="button" class="cbm-share-btn" data-share-copy>🔗 复制链接</button>' +
                    '<button type="button" class="cbm-share-btn" data-share-native hidden>📤 系统分享</button>' +
                '</div>' +
                '<p class="cbm-share-url"></p>' +
            '</div>';
        document.body.appendChild(mask);
        mask.addEventListener('click', function (e) {
            if (e.target === mask || e.target.closest('.cbm-share-close')) closeShareModal();
        });
        var copyBtn = mask.querySelector('[data-share-copy]');
        if (copyBtn) copyBtn.addEventListener('click', function () { copyShareLink(shareUrl()); });
        var nativeBtn = mask.querySelector('[data-share-native]');
        if (nativeBtn) nativeBtn.addEventListener('click', function () {
            track('share_native', shareUrl());
            navigator.share({ title: document.title, text: document.title, url: shareUrl() }).catch(function () {});
        });
        return mask;
    }

    function openShareModal() {
        var mask = buildShareModal();
        var url = shareUrl();
        var urlEl = mask.querySelector('.cbm-share-url');
        if (urlEl) urlEl.textContent = url;
        var nativeBtn = mask.querySelector('[data-share-native]');
        if (nativeBtn) nativeBtn.hidden = !navigator.share;
        mask.hidden = false;
        var closeBtn = mask.querySelector('.cbm-share-close');
        if (closeBtn) closeBtn.focus();
        track('share_open', url);
    }

    function closeShareModal() {
        var mask = document.getElementById('cbmShareMask');
        if (mask) mask.hidden = true;
    }

    function handleShare(e) {
        e.preventDefault();
        openShareModal();
    }

    function initShare() {
        var nodes = document.querySelectorAll('[data-share-btn]');
        Array.prototype.forEach.call(nodes, function (el) {
            el.addEventListener('click', handleShare);
            if (el.getAttribute('role') === 'button') {
                el.addEventListener('keydown', function (e) {
                    if (e.key === ' ' || e.key === 'Spacebar') { e.preventDefault(); handleShare(e); }
                });
            }
        });
        document.addEventListener('keydown', function (e) {
            if (e.key === 'Escape') closeShareModal();
        });
    }

    // 性别选择弹窗（首次访问，无登录、不收集姓名）
    function showGenderModal() {
        if (document.getElementById('cbmGenderMask')) return;
        var mask = document.createElement('div');
        mask.id = 'cbmGenderMask';
        mask.className = 'cbm-gender-mask';
        mask.setAttribute('role', 'dialog');
        mask.setAttribute('aria-modal', 'true');
        mask.setAttribute('aria-labelledby', 'cbmGenderTitle');
        mask.innerHTML =
            '<div class="cbm-gender-card">' +
                '<div class="cbm-gender-icon" aria-hidden="true">❄</div>' +
                '<h3 id="cbmGenderTitle">欢迎参加冬日旅行记</h3>' +
                '<p>请选择性别，仅用于访问统计（无需登录，不收集姓名）</p>' +
                '<div class="cbm-gender-actions">' +
                    '<button type="button" class="cbm-gender-btn" data-gender="男">♂ 男</button>' +
                    '<button type="button" class="cbm-gender-btn" data-gender="女">♀ 女</button>' +
                '</div>' +
            '</div>';
        document.body.appendChild(mask);
        var firstBtn = mask.querySelector('.cbm-gender-btn');
        if (firstBtn) firstBtn.focus();
        mask.addEventListener('click', function (e) {
            var btn = e.target.closest('.cbm-gender-btn');
            if (!btn) return;
            var g = btn.getAttribute('data-gender');
            if (g !== '男' && g !== '女') return;
            gender = g;
            lsSet(LS_GENDER, g);
            mask.parentNode.removeChild(mask);
            apiPost('set_gender', { vid: vid, gender: g });
        });
    }

    function init() {
        // 点赞按钮
        ['likeBtn', 'homeLikeBtn'].forEach(function (id) {
            var btn = document.getElementById(id);
            if (!btn) return;
            btn.addEventListener('click', function (e) {
                e.preventDefault();
                toggleLike();
            });
            if (btn.getAttribute('role') === 'button') {
                btn.addEventListener('keydown', function (e) {
                    if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        toggleLike();
                    }
                });
            }
        });

        // 分享按钮
        initShare();

        // 链接/CTA 事件追踪
        document.addEventListener('click', function (e) {
            var a = e.target && e.target.closest ? e.target.closest('a') : null;
            if (!a) return;
            var href = a.getAttribute('href') || '';
            if (/timeline\.pdf(\?|$)/i.test(href)) track('timeline_pdf', href);
            else if (/\.pdf(\?|$)/i.test(href)) track('pdf_download', href);
            else if (/map\.html/.test(href)) track('open_map', href);
            else if (/share-poster\.png/.test(href)) track('poster_save', href);
            else if (/timeline\.html/.test(href)) track('timeline_open', href);
            else if (href === '#itinerary') track('cta_itinerary');
            else if (href === '#timeline') track('cta_timeline');
            else if (href === '#gallery') track('cta_gallery');
        });

        // 上报访问
        apiPost('visit', {
            vid: vid,
            gender: gender || null,
            path: location.pathname,
            referrer: document.referrer || '',
            from: fromChannel || ''
        }).then(function (res) {
            if (res && res.ok) {
                state.views = res.views || 0;
                state.likes = res.likes || 0;
                state.visitors = res.visitors || 0;
                state.liked = !!res.liked;
                updateUI();
            } else {
                refreshStats();
            }
        });

        if (API && !gender) showGenderModal();
    }

    window.CBMTracker = {
        track: track,
        toggleLike: toggleLike,
        refresh: refreshStats,
        copyText: copyText,
        getVid: function () { return vid; }
    };

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
})();
