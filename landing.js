// 长白秘境 · 雪国延吉 — 入口主页交互
(function () {
    'use strict';

    document.documentElement.classList.add('js');

    var motionQuery = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
    function reduced() { return !!motionQuery.matches; }
    function $(id) { return document.getElementById(id); }

    // ===== 顶部导航滚动态 =====
    var header = $('siteHeader');
    function onScroll() {
        if (!header) return;
        header.classList.toggle('scrolled', window.scrollY > 40);
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    // ===== 移动端菜单 =====
    var menuBtn = $('menuBtn');
    var mobileNav = $('mobileNav');
    function setMenu(open) {
        if (!menuBtn || !mobileNav) return;
        menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
        mobileNav.hidden = !open;
        menuBtn.textContent = open ? '关闭' : '菜单';
    }
    if (menuBtn && mobileNav) {
        menuBtn.addEventListener('click', function () {
            setMenu(mobileNav.hidden);
        });
        mobileNav.addEventListener('click', function (e) {
            if (e.target && e.target.tagName === 'A') setMenu(false);
        });
        document.addEventListener('keydown', function (e) {
            if (e.key === 'Escape' && !mobileNav.hidden) {
                setMenu(false);
                menuBtn.focus();
            }
        });
    }

    // ===== Hero 雪景轮播 =====
    var HERO_IMAGES = [
        'assets/bg/bg-01-tianchi-snow.webp',
        'assets/bg/bg-02-tianchi-clouds.webp',
        'assets/bg/bg-03-tianchi-winter.webp',
        'assets/bg/bg-04-tianchi-blue-snow.webp'
    ];

    function initHero() {
        var a = $('heroSlideA');
        var b = $('heroSlideB');
        if (!a || !b) return;
        a.style.backgroundImage = "url('" + HERO_IMAGES[0] + "')";
        if (reduced()) {
            var canvas = $('heroSnow');
            if (canvas) canvas.style.display = 'none';
            return;
        }
        HERO_IMAGES.slice(1).forEach(function (src) {
            var img = new Image();
            img.src = src;
        });

        var idx = 0;
        var showingA = true;
        var timer = null;
        function advance() {
            if (document.hidden) return;
            idx = (idx + 1) % HERO_IMAGES.length;
            var cur = showingA ? a : b;
            var nxt = showingA ? b : a;
            nxt.style.backgroundImage = "url('" + HERO_IMAGES[idx] + "')";
            nxt.classList.add('is-active');
            cur.classList.remove('is-active');
            showingA = !showingA;
        }
        function start() {
            if (!timer) timer = setInterval(advance, 5500);
        }
        function stop() {
            if (timer) { clearInterval(timer); timer = null; }
        }
        start();
        document.addEventListener('visibilitychange', function () {
            if (document.hidden) stop(); else start();
        });

        initHeroSnow();
    }

    // ===== Hero 飘雪 =====
    function initHeroSnow() {
        var canvas = $('heroSnow');
        if (!canvas || !canvas.getContext) return;
        var ctx = canvas.getContext('2d');
        if (!ctx) return;
        var w = 0, h = 0, flakes = [], raf = null, resizeTimer = null;
        var count = 80;

        function resize() {
            var dpr = Math.min(window.devicePixelRatio || 1, 2);
            w = canvas.clientWidth || window.innerWidth;
            h = canvas.clientHeight || window.innerHeight;
            count = w < 768 ? 42 : 80;
            canvas.width = Math.floor(w * dpr);
            canvas.height = Math.floor(h * dpr);
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        }
        function makeFlakes() {
            flakes = [];
            for (var i = 0; i < count; i++) {
                var big = Math.random() < 0.3;
                flakes.push({
                    x: Math.random() * w,
                    y: Math.random() * h,
                    r: big ? 2.4 + Math.random() * 1.8 : 1 + Math.random() * 1.8,
                    speed: big ? 0.9 + Math.random() * 1.2 : 0.4 + Math.random() * 0.85,
                    drift: (Math.random() - 0.5) * 0.5,
                    alpha: big ? 0.7 + Math.random() * 0.28 : 0.4 + Math.random() * 0.45,
                    tint: Math.random() < 0.3 ? '219,236,255' : '255,255,255',
                    phase: Math.random() * Math.PI * 2
                });
            }
        }
        function draw(t) {
            ctx.clearRect(0, 0, w, h);
            for (var i = 0; i < flakes.length; i++) {
                var f = flakes[i];
                f.y += f.speed;
                f.x += f.drift + Math.sin(t / 1800 + f.phase) * 0.3;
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
            } else if (!raf && !reduced()) {
                raf = requestAnimationFrame(draw);
            }
        });
    }

    // ===== 滚动显现 =====
    function initReveal() {
        var items = Array.prototype.slice.call(document.querySelectorAll('.reveal'));
        if (!items.length) return;
        if (reduced() || !('IntersectionObserver' in window)) {
            items.forEach(function (el) { el.classList.add('is-visible'); });
            return;
        }
        var io = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (entry.isIntersecting) {
                    entry.target.classList.add('is-visible');
                    io.unobserve(entry.target);
                }
            });
        }, { threshold: 0.14, rootMargin: '0px 0px -40px 0px' });
        items.forEach(function (el) { io.observe(el); });
    }

    function init() {
        initHero();
        initReveal();
    }
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
