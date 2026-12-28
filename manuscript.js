// Four small, independent parts: the calendar, the vine, scroll motion, and the drawing vellum.
// Without JavaScript the page still reads top to bottom, with every holy day listed.
(function () {
    'use strict';
    var page = document.querySelector('.page');
    var still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    var clamp = function (n, a, b) { return Math.max(a, Math.min(b, n)); };

    /* ==================== CALENDAR ==================== */
    (function calendar() {
        var YEAR = 2027;
        var NAMES = 'January February March April May June July August September October November December'.split(' ');
        var box = document.querySelector('.almanac'), strip = box.querySelector('.months');
        var dots = box.querySelector('.month-dots'), list = document.querySelector('.holy-days');
        var quiet = list.querySelector('.quiet-month');
        var prev = box.querySelector('.prev'), next = box.querySelector('.next');
        var days = Array.from(list.querySelectorAll('.holiday')).map(function (el) {
            var p = el.dataset.date.split('-').map(Number);
            return { el: el, year: p[0], month: p[1] - 1, day: p[2] || 0, name: el.dataset.name };
        });
        var now = new Date(), current = -1;

        NAMES.forEach(function (name, m) {
            var mine = days.filter(function (d) { return d.year === YEAR && d.month === m; });
            var first = new Date(YEAR, m, 1).getDay(), count = new Date(YEAR, m + 1, 0).getDate();
            var html = '<div class="month-sheet"><h3>' + name + ' <small>' + YEAR + '</small></h3><table><thead><tr>' +
                ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'].map(function (d) {
                    return '<th scope="col" aria-label="' + d + '">' + d[0] + '</th>';
                }).join('') + '</tr></thead><tbody><tr>';
            for (var i = 0; i < first; i++) html += '<td></td>';
            for (var d = 1; d <= count; d++) {
                if (d > 1 && (first + d - 1) % 7 === 0) html += '</tr><tr>';
                var holy = mine.some(function (h) { return h.day === d; });
                var today = now.getFullYear() === YEAR && now.getMonth() === m && now.getDate() === d;
                html += '<td class="' + (holy ? 'holy ' : '') + (today ? 'today' : '') + '"><span>' + d + '</span></td>';
            }
            for (i = first + count; i % 7; i++) html += '<td></td>';
            html += '</tr></tbody></table><p class="month-note">' + mine.map(function (h) {
                return h.name + (h.day ? '' : ', day to be announced');
            }).join('; ') + '</p></div>';
            var el = document.createElement('div');
            el.className = 'month';
            el.innerHTML = html;
            strip.appendChild(el);

            var b = document.createElement('button');
            b.type = 'button'; b.textContent = name[0]; b.setAttribute('aria-label', name);
            if (mine.length) b.className = 'has';
            b.addEventListener('click', function () { go(m); });
            dots.appendChild(b);
        });

        function show(m) {
            if (m === current) return;
            current = m;
            var any = false;
            days.forEach(function (d) {
                var on = d.year === YEAR && d.month === m;
                d.el.classList.toggle('now', on);
                any = any || on;
            });
            quiet.hidden = any;
            Array.from(dots.children).forEach(function (b, i) {
                if (i === m) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current');
            });
            prev.disabled = m === 0; next.disabled = m === 11;
        }
        function go(m) {
            m = clamp(m, 0, 11);
            show(m);                              // change the words right away, so quick taps all count
            strip.scrollTo({ left: m * strip.clientWidth, behavior: still ? 'auto' : 'smooth' });
        }
        prev.addEventListener('click', function () { go(current - 1); });
        next.addEventListener('click', function () { go(current + 1); });
        strip.addEventListener('keydown', function (e) {
            if (e.key === 'ArrowLeft') { e.preventDefault(); go(current - 1); }
            if (e.key === 'ArrowRight') { e.preventDefault(); go(current + 1); }
        });
        var settle;
        strip.addEventListener('scroll', function () {
            clearTimeout(settle);
            settle = setTimeout(function () { show(Math.round(strip.scrollLeft / strip.clientWidth)); }, 90);
        }, { passive: true });
        addEventListener('resize', function () { strip.scrollLeft = current * strip.clientWidth; });

        box.hidden = false;
        list.classList.add('live');
        var start = now.getFullYear() === YEAR ? now.getMonth() : 0;
        show(start);
        strip.scrollLeft = start * strip.clientWidth;
    })();

    /* ==================== THE VINE ==================== */
    var NS = 'http://www.w3.org/2000/svg';
    var svg = document.createElement('div');
    svg.id = 'vine'; svg.setAttribute('aria-hidden', 'true');
    page.appendChild(svg);

    // Work out which side the vine is on for each block, so the text can leave room for it.
    var stops = Array.from(page.querySelectorAll('[data-vine]')), side = 'right';
    stops.forEach(function (el) {
        var v = el.dataset.vine;
        if (v === 'cross') { el._from = side; side = side === 'left' ? 'right' : 'left'; el._to = side; }
        else { side = v; el._from = el._to = v; el.dataset.side = v; }
    });

    // Flowering sprigs cut from the artwork. ax/ay: where its stem starts (0-1). tilt: which way it leans, in degrees from straight up.
    var SPRIGS = [
        { f: 'ornament-red-flower', w: 195, h: 300, ax: .24, ay: .97, tilt: 14, size: 1 },
        { f: 'vine-sprig-gold-green', w: 85, h: 112, ax: .06, ay: .94, tilt: 28, size: .72 },
        { f: 'ornament-bluebells', w: 317, h: 400, ax: .04, ay: .98, tilt: 32, size: 1.2 },
        { f: 'vine-sprig-red-flower-gold-curl', w: 125, h: 164, ax: .1, ay: .97, tilt: 18, size: .95 },
        { f: 'flower-red-blue-spray', w: 167, h: 228, ax: .51, ay: .98, tilt: 0, size: 1.1 },
        { f: 'vine-red-lily', w: 173, h: 243, ax: .39, ay: .98, tilt: 8, size: 1.1 }
    ];
    var grown = [], tip = 0;

    function make(tag, attrs, parent) {
        var e = document.createElementNS(NS, tag);
        for (var k in attrs) e.setAttribute(k, attrs[k]);
        parent.appendChild(e);
        return e;
    }

    function growVine() {
        var P = page.getBoundingClientRect(), W = P.width, HGT = page.offsetHeight;
        var gutter = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--gutter'));
        var wide = gutter > 80, xL = gutter * .46, xR = W - gutter * .46, amp = wide ? 26 : 8;
        svg.textContent = '';
        grown = [];

        // 1. The points it passes through. The first is the painted star; the last is the mouth of the vase.
        var at = function (el, fx, fy) {
            var r = el.getBoundingClientRect();
            return { x: r.left - P.left + r.width * fx, y: r.top - P.top + r.height * fy };
        };
        var start = at(document.getElementById('first-mark'), .79, .2);
        var end = at(document.getElementById('last-vase'), .505, .4);
        var pts = [start], flip = 1;
        var run = function (s, y0, y1) {          // wander down one side
            if (y1 - y0 < 90) { pts.push({ x: s === 'left' ? xL : xR, y: (y0 + y1) / 2, side: s }); return; }   // too short to wander
            var n = Math.max(1, Math.round((y1 - y0) / (wide ? 190 : 150)));
            for (var i = 0; i <= n; i++) { pts.push({ x: (s === 'left' ? xL : xR) + amp * flip, y: y0 + (y1 - y0) * i / n, side: s }); flip = -flip; }
        };
        stops.forEach(function (el, i) {
            var r = el.getBoundingClientRect(), y0 = r.top - P.top, y1 = y0 + r.height;
            if (i === 0) y0 = Math.max(y0, start.y + (wide ? 190 : 120));
            if (el._from !== el._to) {
                var pad = Math.min(r.height * .12, 60);
                if (r.height > 500) {             // a tall opaque block: hug the side, dive behind, come out opposite
                    var mid = (y0 + y1) / 2, dip = wide ? 260 : 170;
                    run(el._from, y0 + pad, mid - dip); run(el._to, mid + dip, y1 - pad);
                } else { pts.push({ x: el._from === 'left' ? xL : xR, y: y0 + pad }); pts.push({ x: el._to === 'left' ? xL : xR, y: y1 - pad }); }
            } else {
                if (i === stops.length - 1) y1 = end.y - (wide ? 230 : 150);
                if (y1 - y0 > 90) run(el._to, y0 + 40, y1 - 40);
            }
        });
        pts.push(end);

        // 2. Sample a smooth curve through them (vertical handles make the crossings lazy S-bends).
        var line = [];
        for (var i = 0; i < pts.length - 1; i++) {
            var a = pts[i], b = pts[i + 1], dy = b.y - a.y, h = dy * .5;
            var a2 = { x: a.x, y: a.y + h }, b2 = { x: b.x, y: b.y - h };
            if (i === 0) a2 = { x: a.x + (b.x - a.x) * 1.1, y: a.y + 4 };
            var steps = Math.max(6, Math.round(Math.hypot(b.x - a.x, dy) / 9));
            for (var s = i ? 1 : 0; s <= steps; s++) {
                var t = s / steps, u = 1 - t;
                line.push({
                    x: u * u * u * a.x + 3 * u * u * t * a2.x + 3 * u * t * t * b2.x + t * t * t * b.x,
                    y: u * u * u * a.y + 3 * u * u * t * a2.y + 3 * u * t * t * b2.y + t * t * t * b.y,
                    side: a.side && a.side === b.side ? a.side : null
                });
            }
        }

        // 3. Short lengths of stem, in four stacked layers like the outlines in the artwork.
        // The vine is cut into short drawings stacked down the page: growing one leaf then only repaints
        // its own piece. As a single page-long drawing it made scrolling stutter on slower phones.
        var STEP = 3, far = 0, TALL = 500, pieces = [];
        for (i = 0; i * TALL < HGT; i++) {
            var sheet = make('svg', { width: W, height: TALL, viewBox: '0 ' + i * TALL + ' ' + W + ' ' + TALL, style: 'top:' + i * TALL + 'px' }, svg);
            pieces.push({ stems: ['v-dark', 'v-stitch', 'v-green', 'v-light'].map(function (c) { return [make('g', {}, sheet), c]; }), leaves: make('g', {}, sheet), blooms: make('g', {}, sheet) });
        }
        var pieceAt = function (y) { return pieces[clamp(Math.floor(y / TALL), 0, pieces.length - 1)]; }, lastPiece = null;
        for (i = 0; i < line.length - 1; i += STEP) {
            var bit = line.slice(i, i + STEP + 1), d = 'M' + bit.map(function (p) { return p.x.toFixed(1) + ' ' + p.y.toFixed(1); }).join('L');
            far = Math.max(far, bit[bit.length - 1].y);
            var piece = pieceAt(bit[0].y), fresh = piece !== lastPiece;
            piece.stems.forEach(function (l) { grown.push({ el: make('path', { d: d, 'class': 'vs ' + l[1] + (fresh ? ' first' : '') }, l[0]), y: far }); });
            lastPiece = piece;
        }

        // 4. Leaves along the stem, and a flowering sprig now and then.
        var far0 = function (n) { return line[Math.min(line.length - 1, Math.ceil(n / STEP) * STEP)].y; };
        var dist = 0, nextLeaf = 60, nextBloom = wide ? 560 : 260, out = 1, k = 0, bk = 0;
        for (i = 1; i < line.length - 2; i++) {
            var p = line[i], q = line[i + 1];
            dist += Math.hypot(p.x - line[i - 1].x, p.y - line[i - 1].y);
            var dir = Math.atan2(q.y - p.y, q.x - p.x) * 180 / Math.PI;       // 90 = straight down
            if (dist >= nextBloom && line.length - i > 40) {
                // On a side run, stay nearly upright on phones and lean in from the page edge on wide screens.
                var sp = SPRIGS[bk++ % SPRIGS.length], open = !p.side && Math.abs(Math.cos(dir * Math.PI / 180)) > .45;
                var H = (wide ? 150 : open ? 92 : 58) * sp.size, w = H * sp.w / sp.h;
                var lean = open ? (Math.cos(dir * Math.PI / 180) > 0 ? -18 : 18) : (p.side === 'left' ? 1 : -1) * (wide ? (bk % 2 ? 14 : 24) : 3);
                var g = make('g', { transform: 'translate(' + p.x + ' ' + p.y + ') rotate(' + (lean - (lean < 0 ? -sp.tilt : sp.tilt)) + ')' + (lean < 0 ? ' scale(-1 1)' : '') }, pieceAt(p.y).blooms);
                make('image', { href: 'art/' + sp.f + '.webp', x: -w * sp.ax, y: -H * sp.ay, width: w, height: H, 'class': 'bud' }, g);
                grown.push({ el: g.firstChild, y: p.y + 20 });
                nextBloom = dist + (wide ? 430 : 520); nextLeaf = Math.max(nextLeaf, dist + 50);
            } else if (dist >= nextLeaf) {
                var size = (wide ? 1.05 : p.side ? .56 : .8) * (k % 3 === 1 ? .75 : 1), gold = k % 4 === 3;
                var lg = make('g', { transform: 'translate(' + p.x + ' ' + p.y + ') rotate(' + (dir + out * 52) + ') scale(' + size + ' ' + size * out + ')' }, pieceAt(p.y).leaves);
                var leaf = make('g', { 'class': 'bud' }, lg);
                make('path', { d: 'M0 0C8-3 9-17 24-20C30-21 33-17 40-19C38-11 34-10 35-4C28-3 28 4 19 6C10 8 5 4 0 0Z', fill: gold ? '#e6a820' : '#66822c', stroke: '#24140f', 'stroke-width': 3, 'stroke-linejoin': 'round' }, leaf);
                make('path', { d: 'M4-1C13-4 20-12 33-16', fill: 'none', stroke: gold ? '#fff0b0' : '#d9c84e', 'stroke-width': 1.7, 'stroke-linecap': 'round' }, leaf);
                grown.push({ el: leaf, y: Math.max(far0(i), p.y) + 26 });
                nextLeaf = dist + (wide ? 74 : 58) + (k * 37 % 30); out = -out; k++;
            }
        }
        grown.sort(function (a, b) { return a.y - b.y; });
        tip = 0;
        svg.classList.add('settled');             // what has already grown stays put when the page is re-measured
        advance();
        svg.getBoundingClientRect();
        requestAnimationFrame(function () { svg.classList.remove('settled'); });
    }
    var reached = 0;
    function advance() {
        // The vine keeps what it has grown; scrolling back up doesn't undo it.
        reached = Math.max(reached, scrollY - pageTop + innerHeight * .78);
        if (still || scrollY + innerHeight > document.documentElement.scrollHeight - 60) reached = still ? Infinity : Math.max(reached, page.offsetHeight);
        while (tip < grown.length && grown[tip].y <= reached) grown[tip++].el.classList.add('on');
    }

    /* ==================== SCROLL MOTION ==================== */
    var movers = [], pageTop = 0;
    var book = document.querySelector('[data-open]'), scroll = document.querySelector('[data-unroll]');
    var where = {};
    function topOf(el) { return el.getBoundingClientRect().top + scrollY; }

    function measure() {
        pageTop = topOf(page);
        movers = Array.from(document.querySelectorAll('[data-move]')).map(function (el) {
            el.style.translate = el.style.rotate = '';
            return { el: el, how: el.dataset.move, k: +el.dataset.k || 0, y: topOf(el) + el.offsetHeight / 2, r: parseFloat(getComputedStyle(el).getPropertyValue('--r')) || 0 };
        });
        where.book = topOf(book);
        where.scroll = topOf(scroll);
        where.paper = scroll.querySelector('.scroll-paper').offsetHeight;
        scroll.style.setProperty('--paper', where.paper);
    }

    function frame() {
        ticking = false;
        advance();
        if (still) return;
        var vh = innerHeight, mid = scrollY + vh / 2;
        movers.forEach(function (m) {
            var p = (m.y - mid) / vh;                 // 0 at mid-screen, + below, - above
            if (p < -1.2 || p > 1.2) return;
            var s = m.el.style;
            switch (m.how) {
                case 'drift':   s.translate = '0 ' + (p * m.k * 1.6).toFixed(1) + 'px'; break;
                case 'sway':    s.rotate = (m.r + Math.sin(p * 5) * m.k).toFixed(2) + 'deg'; break;
                case 'swing':   s.rotate = (Math.sin(p * 9) * 9).toFixed(2) + 'deg'; break;
                case 'spin':    s.rotate = (m.r - p * m.k).toFixed(1) + 'deg'; break;
                case 'roll':    s.translate = (-p * m.k).toFixed(1) + 'px 0'; s.rotate = (m.r - p * m.k * 1.9).toFixed(1) + 'deg'; break;
                case 'breathe': s.scale = (1.04 - Math.min(.16, Math.abs(p) * .2)).toFixed(3); break;
                case 'crawl':   s.translate = (-p * 90).toFixed(1) + 'px 0'; break;
                case 'walk':    s.translate = (-p * Math.max(innerWidth, 700) * .75).toFixed(1) + 'px ' + (-Math.abs(Math.sin(p * 26)) * 5).toFixed(1) + 'px'; break;
            }
        });
        // The book finishes opening, and the scroll finishes unrolling, before you need to read them.
        book.style.setProperty('--open', clamp((scrollY + vh - where.book) / (vh * .55), 0, 1).toFixed(3));
        var seen = scrollY + vh * .92 - where.scroll;
        scroll.style.setProperty('--unroll', clamp(seen / where.paper, .06, 1).toFixed(4));
    }
    var ticking = false;
    function tick() { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }

    var pending;
    function relayout() {
        clearTimeout(pending);
        pending = setTimeout(function () { measure(); growVine(); frame(); }, 120);
    }
    addEventListener('scroll', tick, { passive: true });
    new ResizeObserver(relayout).observe(page);
    measure(); growVine(); frame();
    if (document.fonts) document.fonts.ready.then(relayout);

    /* ==================== THE VELLUM ==================== */
    (function vellum() {
        var c = document.getElementById('vellum'), ctx = c.getContext('2d');
        var strokes = [], live = null, ink = '#e0a21c';

        function dab(s, i) {                          // one short length: dark outline first, color on top
            var a = s.pts[i - 1] || s.pts[i], b = s.pts[i];
            ctx.lineCap = 'round';
            ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x + .01, b.y);
            ctx.stroke();
        }
        function draw() {
            var r = c.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2);
            if (c.width !== Math.round(r.width * dpr)) { c.width = Math.round(r.width * dpr); c.height = Math.round(r.height * dpr); }
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            ctx.clearRect(0, 0, r.width, r.height);
            strokes.forEach(function (s) {
                [['#24140f', 5], [s.ink, 0], ['rgba(255,244,200,.5)', -99]].forEach(function (pass) {
                    ctx.strokeStyle = pass[0];
                    s.pts.forEach(function (p, i) { ctx.lineWidth = pass[1] === -99 ? 1.5 : p.w + pass[1]; dab(s, i); });
                });
            });
        }
        function point(e) {
            var r = c.getBoundingClientRect(), p = { x: e.clientX - r.left - c.clientLeft, y: e.clientY - r.top - c.clientTop, w: 9 };
            var last = live && live.pts[live.pts.length - 1];
            if (last) p.w = last.w * .7 + clamp(15 - Math.hypot(p.x - last.x, p.y - last.y) * .5, 4, 13) * .3;   // quick strokes thin out, like a brush
            return p;
        }
        c.addEventListener('pointerdown', function (e) {
            c.setPointerCapture(e.pointerId);
            live = { ink: ink, pts: [] }; live.pts.push(point(e)); strokes.push(live); draw();
        });
        c.addEventListener('pointermove', function (e) { if (live) { live.pts.push(point(e)); requestAnimationFrame(draw); } });
        ['pointerup', 'pointercancel'].forEach(function (n) { c.addEventListener(n, function () { live = null; }); });

        var pots = Array.from(document.querySelectorAll('.pot'));
        pots.forEach(function (b) {
            b.style.background = b.dataset.ink;
            b.addEventListener('click', function () {
                ink = b.dataset.ink;
                pots.forEach(function (o) { o.setAttribute('aria-pressed', o === b); });
            });
        });
        document.querySelector('.wipe').addEventListener('click', function () { strokes = []; draw(); });
        addEventListener('resize', draw);
    })();
})();
