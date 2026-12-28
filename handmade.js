// The hand that draws the vine, the book and the scroll. It copies how the painted artwork is made:
// a dark line of uneven weight with dabs of brown in it, patchy paint, and tapering highlights.
// Everything is seeded, so the same thing is drawn the same way every time.
var Hand = (function () {
    'use strict';
    var INK = '#21130d', BROWNS = ['#a06a3c', '#8a6a3c'], STEP = 4, ids = 0;

    function random(seed) {                       // a repeatable Math.random
        return function () {
            seed = seed + 0x6D2B79F5 | 0;
            var t = Math.imul(seed ^ seed >>> 15, 1 | seed);
            t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
            return ((t ^ t >>> 14) >>> 0) / 4294967296;
        };
    }
    function hash(n, s) { var v = Math.sin(n * 127.1 + s * 311.7) * 43758.5453; return (v - Math.floor(v)) * 2 - 1; }
    function wobble(x, s) {                       // smooth wandering between -1 and 1
        var i = Math.floor(x), t = x - i;
        t = t * t * (3 - 2 * t);
        return hash(i, s) * (1 - t) + hash(i + 1, s) * t;
    }
    function make(tag, attrs, parent) {
        var e = document.createElementNS('http://www.w3.org/2000/svg', tag);
        for (var k in attrs) e.setAttribute(k, attrs[k]);
        if (parent) parent.appendChild(e);
        return e;
    }

    /* A track is a line with evenly spaced points, each knowing its length so far and which way is sideways. */
    function track(pts) {
        var out = [], left = 0, len = 0;
        for (var i = 1; i < pts.length; i++) {
            var a = pts[i - 1], b = pts[i], d = Math.hypot(b.x - a.x, b.y - a.y);
            for (; left < d; left += STEP) out.push({ x: a.x + (b.x - a.x) * left / d, y: a.y + (b.y - a.y) * left / d, side: b.side, zone: b.zone, loop: b.loop, len: STEP * len++ });
            left -= d;
        }
        out.forEach(function (p, i) {
            var a = out[Math.max(0, i - 1)], b = out[Math.min(out.length - 1, i + 1)], d = Math.hypot(b.x - a.x, b.y - a.y) || 1;
            p.nx = -(b.y - a.y) / d; p.ny = (b.x - a.x) / d;
        });
        return out;
    }
    /* Take a plain line and let it wander, with a full loop at each of the given places (0-1 along it).
       up: 1 or -1, whichever sideways is up the page. */
    function flourish(pts, o) {
        var T = track(pts), L = (T.length - 1) * STEP, out = [], R = o.radius;
        for (var s = 0; s <= L; s += 2) {
            var t = s / L, i = Math.min(T.length - 2, Math.floor(s / STEP)), f = s / STEP - i, a = T[i], b = T[i + 1];
            var nx = a.nx, ny = a.ny, fade = Math.sin(Math.PI * t), inLoop = false, off = o.amp * Math.sqrt(fade) * fade * Math.sin(Math.PI * 2 * o.waves * t), on = 0;
            o.loops.forEach(function (c) {
                var size = R * c.size, span = size * 3.1, u = (s - c.at * L) / span + .5;
                if (u <= 0 || u >= 1) return;
                var turn = 2 * Math.PI * u * u * u * (u * (6 * u - 15) + 10);          // eases into the turn and out again
                inLoop = inLoop || (u > .1 && u < .9);
                on += size * Math.sin(turn);
                off += o.up * size * (1 - Math.cos(turn));
            });
            out.push({ loop: inLoop, x: a.x + (b.x - a.x) * f + ny * on + nx * off, y: a.y + (b.y - a.y) * f - nx * on + ny * off });
        }
        return out;
    }
    function spot(T, len, off) {
        var f = Math.max(0, Math.min(T.length - 1.001, len / STEP)), i = Math.floor(f), t = f - i, a = T[i], b = T[i + 1];
        return (a.x + (b.x - a.x) * t + (a.nx + (b.nx - a.nx) * t) * off).toFixed(1) + ' ' + (a.y + (b.y - a.y) * t + (a.ny + (b.ny - a.ny) * t) * off).toFixed(1);
    }
    /* The area between two offsets from a track. slant pushes one side along, so ends aren't cut square. */
    function band(T, from, to, f, g, slant) {
        if (to <= from) return '';
        var there = [], back = [], n = Math.max(1, Math.ceil((to - from) / STEP));
        for (var i = 0; i <= n; i++) {
            var l = from + (to - from) * i / n;
            there.push(spot(T, l, f(l)));
            back.push(spot(T, l + (slant || 0), g(l)));
        }
        return 'M' + there.join('L') + 'L' + back.reverse().join('L') + 'Z';
    }

    /* ---------- the vine's stem ---------- */
    function stem(T, total, width) {
        var rnd = random(11), rim = width * .235, marks = [[], [], [], []], l;
        // marks: brown dabs (two shades), shadow strokes, highlights
        [-1, 1].forEach(function (s) {
            for (l = rnd() * 10; l < total;) {
                var d = 4 + rnd() * 6.5;
                marks[rnd() < .6 ? 0 : 1].push({ a: l, b: l + d, s: s, slant: (rnd() - .5) * 3 });
                l += d + 5 + rnd() * rnd() * 22;
            }
        });
        for (l = 10; l < total; l += 14 + rnd() * 46) marks[2].push({ a: l, b: l + 14 + rnd() * 36, o: (rnd() < .75 ? .45 : -.4), w: .3 + rnd() * .3 });
        for (l = 20; l < total;) { var n = 12 + rnd() * rnd() * 52; marks[3].push({ a: l, b: l + n, o: -.42 + rnd() * .5, w: .2 + rnd() * .26 }); l += n + 6 + rnd() * 34; }

        var half = function (l, s, tip) {
            var q = Math.max(0, Math.min(1, (tip - l) / 46));              // narrows to a soft point at the growing end
            return (width / 2 * (1 + .15 * wobble(l / 55, s + 3) + .07 * wobble(l / 13, s + 8))) * Math.sqrt(q * (2 - q));
        };
        return {
            layers: [{ fill: INK }, { fill: 'url(#vine-dab-0)' }, { fill: 'url(#vine-dab-1)' }, { fill: 'url(#paint-green)' }, { fill: '#46591a', opacity: .75 }, { fill: '#efe08a' }],
            reach: 60,                             // marks may run this far past the length they start in
            draw: function (from, to, tip) {
                var end = Math.min(to, tip), inner = function (l, s) { return Math.max(0, half(l, s, tip) - rim * (1 + .22 * wobble(l / 19, s + 21))); };
                var out = [
                    band(T, Math.max(0, from - 1), end, function (l) { return half(l, 1, tip); }, function (l) { return -half(l, -1, tip); }), '', '',
                    band(T, Math.max(0, from - 1), end, function (l) { return inner(l, 1); }, function (l) { return -inner(l, -1); }), '', ''
                ];
                marks.forEach(function (list, k) {
                    list.forEach(function (m) {
                        if (m.a < from || m.a >= to || m.a >= tip) return;
                        var b = Math.min(m.b, tip);
                        out[k < 2 ? k + 1 : k + 2] += k < 2
                            ? band(T, m.a, b, function (l) { return m.s * (half(l, m.s, tip) + .3); }, function (l) { return m.s * Math.max(0, half(l, m.s, tip) - rim * 1.15); }, m.slant)
                            : band(T, m.a, b, function (l) { return at(l, m, 1); }, function (l) { return at(l, m, -1); });
                    });
                });
                function at(l, m, s) {             // a brush stroke: thin, thick, thin
                    var t = (l - m.a) / (m.b - m.a), r = Math.max(0, half(l, 1, tip) - rim);
                    return r * (m.o + .12 * wobble(l / 16, 40)) + s * r * m.w * Math.pow(Math.sin(Math.PI * Math.min(1, t)), .7);
                }
                return out;
            }
        };
    }

    /* ---------- outlines and shapes ---------- */
    function ink(svg, pts, width, seed, clean) {
        var T = track(pts), end = T.length * STEP - STEP, rnd = random(seed * 97 + 5), brown = '';
        var w = function (l) { return width / 2 * (1 + .34 * wobble(l / 24, seed)); };
        make('path', { d: band(T, 0, end, w, function (l) { return -w(l); }), fill: INK }, svg);
        for (var l = rnd() * 20; l < end; l += 9 + rnd() * 26) {
            var d = Math.min(end - l, 5 + rnd() * 10);
            brown += band(T, l, l + d, function (l) { return w(l) + .2; }, function (l) { return -w(l) - .2; }, (rnd() - .5) * 3);
            l += d;
        }
        if (!clean) make('path', { d: brown, fill: BROWNS[0] }, svg);
    }
    /* A rectangle nobody ruled. rough: how far the edges wander. torn: chance of a nick. */
    function sheet(x, y, w, h, o) {
        var rnd = random(o.seed * 31 + 1), r = o.round || 3, pts = [], c = [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
        c.forEach(function (a, i) {
            var b = c[(i + 1) % 4], d = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / d, uy = (b[1] - a[1]) / d;
            var calm = o.calm === i, nick = 0;
            for (var l = r; l <= d - r; l += 5) {
                if (!calm && rnd() < (o.torn || 0)) nick = 3 + rnd() * 7;
                var into = calm ? 0 : o.rough * (.6 + .6 * wobble(l / 46, o.seed + i) + (o.soft ? .1 : .35) * wobble(l / (o.soft ? 17 : 11), o.seed + i + 9)) + nick;
                nick *= .35;
                pts.push({ x: a[0] + ux * l - uy * into, y: a[1] + uy * l + ux * into });
            }
        });
        pts.push(pts[0]);
        return pts;
    }
    function outline(pts) { return 'M' + pts.map(function (p) { return p.x.toFixed(1) + ' ' + p.y.toFixed(1); }).join('L') + 'Z'; }
    function clip(svg, d) {
        var id = 'hand-' + ++ids;
        make('path', { d: d }, make('clipPath', { id: id }, svg));
        return make('g', { 'clip-path': 'url(#' + id + ')' }, svg);
    }
    /* Browning that creeps in from the edges, as a few uneven washes. */
    function age(g, x, y, w, h, seed, depth, color) {
        [1, .66, .4, .2].forEach(function (k, i) {
            var inner = sheet(x + depth * k * .5, y + depth * k * .5, w - depth * k, h - depth * k, { seed: seed + i * 7, rough: depth * k * .6, round: 12, soft: true });
            make('path', { d: 'M' + (x - 9) + ' ' + (y - 9) + 'h' + (w + 18) + 'v' + (h + 18) + 'h' + -(w + 18) + 'Z' + outline(inner), 'fill-rule': 'evenodd', fill: color || '#8f4f1c', opacity: .085 + i * .035 }, g);
        });
    }
    function canvas(el, name) {                   // the drawing that sits behind an element's words
        var old = Array.from(el.children).find(function (c) { return c.classList.contains(name); });
        if (old) old.remove();
        var svg = make('svg', { 'class': 'drawn ' + name, 'aria-hidden': 'true' });
        el.insertBefore(svg, el.firstChild);
        return svg;
    }

    /* ---------- the old book ---------- */
    function cover(book, wide) {
        var svg = canvas(book, 'drawn-cover'), W = book.offsetWidth, H = book.offsetHeight, rnd = random(3);
        var edge = sheet(0, 0, W, H, { seed: 4, rough: 2.6, torn: .006, round: 9 }), d = outline(edge);
        make('path', { d: d, fill: 'url(#paint-leather)' }, svg);
        var g = clip(svg, d);
        age(g, 0, 0, W, H, 60, 22, '#1c0806');
        // gold tooling, rubbed away in places
        var rule = track(sheet(8, 8, W - 16, H - 16, { seed: 9, rough: .9, round: 5 })), end = rule.length * STEP - STEP, gold = '';
        for (var l = 0; l < end; l += 5 + rnd() * rnd() * 40) {
            var n = Math.min(end - l, 20 + rnd() * 150);
            gold += band(rule, l, l + n, function (l) { return 1 + .5 * wobble(l / 9, 2); }, function (l) { return -1 - .5 * wobble(l / 11, 3); });
            l += n;
        }
        make('path', { d: gold, fill: '#d9a032', opacity: .9 }, g);
        // scuffs along the edges, where hands and shelves have worn through the dye
        var rim = track(edge), scuff = '';
        for (l = 0; l < rim.length * STEP - 60; l += 30 + rnd() * 130) {
            (function (a, n, deep) {
                scuff += band(rim, a, a + n, function () { return 0; }, function (l) { return deep * Math.sin(Math.PI * (l - a) / n) * (1 + .5 * wobble(l / 6, 5)); });
            })(l, 14 + rnd() * 46, 2.5 + rnd() * 4.5);
        }
        make('path', { d: scuff, fill: '#cf9a68', opacity: .8 }, g);
        if (wide) {                                // the spine, seen above and below the pages
            [0, H].forEach(function (y) { make('path', { d: 'M' + (W / 2 - 26) + ' ' + (y - 30) + 'h52v60h-52Z', fill: '#3d110d', opacity: .6 }, g); });
            [-26, 26].forEach(function (x, i) { ink(g, [{ x: W / 2 + x, y: -4 }, { x: W / 2 + x + 1, y: H + 4 }], 2.4, 70 + i); });
        }
        ink(svg, edge, 4.6, 6);
        // brass corners, a little knocked about
        var S = wide ? 62 : 40;
        [[0, 0, 1, 1], [W, 0, -1, 1], [W, H, -1, -1], [0, H, 1, -1]].forEach(function (c, i) {
            var P = function (x, y) { return { x: c[0] + c[2] * (x + 1.6 * wobble(x / 7 + i * 5, 80)), y: c[1] + c[3] * (y + 1.6 * wobble(y / 7 + i * 5, 81)) }; };
            var pts = [], k;
            for (k = 0; k <= S; k += 4) pts.push(P(k, -3));
            for (k = 0; k <= 12; k++) { var t = k / 12 * Math.PI / 2; pts.push(P(S - (S - 13) * Math.sin(t), 13 + (S - 13) * (1 - Math.cos(t)))); }
            for (k = S; k >= 0; k -= 4) pts.push(P(-3, k));
            pts.push(pts[0]);
            make('path', { d: outline(pts), fill: ['#c8922c', '#d09b35', '#bd8526', '#c8922c'][i] }, svg);
            var b = clip(svg, outline(pts));
            make('path', { d: outline([P(2, S), P(2, 3), P(S, 3), P(S * .5, 8), P(8, 9), P(7, S * .6)]), fill: '#f3d27a', opacity: .75 }, b);
            [0, 1, 2, 3].forEach(function (j) { var q = P(6 + rnd() * S * .7, 4 + rnd() * 12); make('ellipse', { cx: q.x, cy: q.y, rx: 2 + rnd() * 5, ry: 1 + rnd() * 2, fill: '#6b4412', opacity: .4 }, b); });
            ink(svg, pts, 3, 90 + i);
        });
    }
    function page(leaf, left, wide) {
        var svg = canvas(leaf, 'drawn-page'), W = leaf.offsetWidth, H = leaf.offsetHeight, seed = left ? 21 : 34, rnd = random(seed);
        var gutter = wide ? (left ? 1 : 3) : -1, out = left ? -1 : 1;
        // the pages underneath, never quite lined up
        for (var k = 4; k > 0; k--) {
            var under = sheet((wide ? Math.min(0, out * k * 2.6) : 0) + rnd() * 1.5, k * 2.7, W + (wide ? k * 2.6 : 0), H - 1, { seed: seed + k, rough: 2.8, torn: .015, calm: gutter, round: 5 });
            make('path', { d: outline(under), fill: k % 2 ? '#d9b87e' : '#ecd4a0' }, svg);
            ink(svg, under, 1.3, seed + k, true);
        }
        var edge = sheet(0, 0, W, H, { seed: seed, rough: 3.4, torn: .022, calm: gutter, round: 6 }), d = outline(edge);
        make('path', { d: d, fill: 'url(#paint-paper)' }, svg);
        var g = clip(svg, d);
        age(g, wide && !left ? -60 : 0, 0, W + (wide ? 60 : 0), H, seed + 50, wide ? 62 : 40);
        if (wide) {                                // the dip toward the binding: a soft wash, then pen strokes
            make('rect', { x: left ? W - 90 : 0, y: 0, width: 90, height: H, fill: 'url(#' + (left ? 'fold-left' : 'fold-right') + ')' }, g);
            var lines = '';
            for (var y = 14; y < H; y += 5 + rnd() * 7) {
                var n = 7 + rnd() * 20, x = left ? W : 0, T = track([{ x: x, y: y }, { x: x + (left ? -n : n), y: y + 1 + rnd() * 3 }, { x: x + (left ? -n : n) * 1.3, y: y + 3 }]);
                (function (T, L) { lines += band(T, 0, L, function (l) { return .75 * (1 - l / L); }, function (l) { return -.75 * (1 - l / L); }); })(T, T.length * STEP - STEP);
            }
            make('path', { d: lines, fill: '#5d3315', opacity: .28 }, g);
        }
        ink(svg, edge, 2.8, seed + 3);
        if (!left) {                               // one corner has been folded down to keep a place
            var s = wide ? 40 : 30, a = { x: W + 1, y: H - s - 2 }, b = { x: W - s - 4, y: H + 1 }, c = { x: W - s * .8, y: H - s * .72 };
            make('path', { d: 'M' + a.x + ' ' + a.y + 'L' + (W + 3) + ' ' + (H + 3) + 'L' + b.x + ' ' + b.y + 'Z', fill: '#d9b87e' }, svg);
            var fold = [a, { x: (a.x + c.x) / 2 - 1, y: (a.y + c.y) / 2 - 3 }, c, { x: (b.x + c.x) / 2 - 3, y: (b.y + c.y) / 2 }, b, a];
            make('path', { d: outline(fold), fill: '#e9cd96' }, svg);
            ink(svg, fold, 2.2, 47);
        }
    }

    /* ---------- the scroll ---------- */
    function scrollSheet(box) {
        var svg = canvas(box, 'drawn-page'), W = box.offsetWidth, H = box.offsetHeight;
        var edge = sheet(0, -12, W, H + 24, { seed: 58, rough: 4.2, torn: .02 }), d = outline(edge);
        make('path', { d: d, fill: 'url(#paint-paper)' }, svg);
        age(clip(svg, d), 0, -40, W, H + 80, 71, W > 500 ? 70 : 44);
        ink(svg, edge, 3, 59);
    }
    function roller(el, top) {
        var svg = canvas(el, 'drawn-roll'), W = el.offsetWidth, H = el.offsetHeight, seed = top ? 5 : 8, rnd = random(seed), m = H / 2, k, t;
        // its shadow on the paper
        make('rect', { x: 15, y: top ? H - 4 : -20, width: W - 30, height: 24, fill: 'url(#' + (top ? 'under-roll' : 'over-roll') + ')' }, svg);
        // the rolled paper: straight-ish long sides, bulging ends
        var pts = [], e = 9;
        for (k = 6 + e; k <= W - 6 - e; k += 8) pts.push({ x: k, y: 1.5 + 1.3 * wobble(k / 60, seed) });
        for (k = 1; k < 12; k++) { t = -Math.PI / 2 + k / 12 * Math.PI; pts.push({ x: W - 6 - e + e * Math.cos(t), y: m + (m - 1.5) * Math.sin(t) }); }
        for (k = W - 6 - e; k >= 6 + e; k -= 8) pts.push({ x: k, y: H - 1.5 + 1.3 * wobble(k / 60, seed + 1) });
        for (k = 1; k < 12; k++) { t = Math.PI / 2 + k / 12 * Math.PI; pts.push({ x: 6 + e + e * Math.cos(t), y: m + (m - 1.5) * Math.sin(t) }); }
        pts.push(pts[0]);
        var d = outline(pts);
        make('path', { d: d, fill: 'url(#paint-paper)' }, svg);
        var g = clip(svg, d), under = make('g', {}, g);
        var wash = function (y0, y1, fill, o, s) {
            var T = track([{ x: 0, y: (y0 + y1) / 2 * H }, { x: W, y: (y0 + y1) / 2 * H }]), h = (y1 - y0) / 2 * H;
            make('path', { d: band(T, 0, W - STEP, function (l) { return h + 1.8 * wobble(l / 50, s); }, function (l) { return -h - 1.8 * wobble(l / 37, s + 1); }), fill: fill, opacity: o }, g);
        };
        wash(.5, 1.1, '#9a5a22', .2, 1); wash(.68, 1.1, '#8a4a1a', .24, 3); wash(.85, 1.1, '#5d2f10', .3, 5);
        wash(-.1, .1, '#8a4a1a', .22, 7); wash(.2, .34, '#fff6dc', .4, 9);
        ink(svg, pts, 3.4, seed + 60);

        /* What is painted on the roll's surface. Each mark sits at an angle around the roll and is drawn flat around y = 0;
           turning the roll slides it over the front and squeezes it near the top and bottom, as on a real cylinder. */
        var marks = [];
        var mark = function (angle, d, fill, o) { marks.push({ a: angle, el: make('path', { d: d, fill: fill, opacity: o }, under) }); };
        var stroke = function (x, n, thick, s) {
            var T = track([{ x: x, y: 0 }, { x: Math.min(W - 12, x + n), y: (rnd() - .5) * 1.5 }]), L = T.length * STEP - STEP;
            var w = function (l) { return thick * Math.pow(Math.sin(Math.PI * Math.min(1, l / L)), .5) * (1 + .4 * wobble(l / 13, s)); };
            return L > 0 ? band(T, 0, L, w, function (l) { return -w(l); }) : '';
        };
        for (k = 0; k < 11; k++) {                 // pen lines and browning, evenly spread round the roll
            var lines = '', angle = (k + rnd() * .5) / 11 * Math.PI * 2;
            for (var x = 16 + rnd() * 60; x < W - 40; x += 60 + rnd() * 190) lines += stroke(x, 24 + rnd() * 90, .7 + rnd() * .5, k);
            mark(angle, lines, '#5d3315', .62);
            if (k % 3 === 0) mark(angle + .3, stroke(20 + rnd() * W * .5, 90 + rnd() * W * .3, 5 + rnd() * 3, k + 40), '#9a5a22', .2);
        }
        var curls = [0, 1].map(function (right) {  // the coil you see in each end
            make('ellipse', { cx: right ? W - 15 : 15, cy: m, rx: 8.5, ry: m - 3, fill: '#c89a5c' }, svg);
            ink(svg, Array.from({ length: 25 }, function (_, k) { var a = k / 24 * Math.PI * 2; return { x: (right ? W - 15 : 15) + 8.5 * Math.cos(a), y: m + (m - 3) * Math.sin(a) }; }), 1.8, 130 + right);
            return make('path', { fill: INK }, svg);
        });
        function turn(by) {                        // by: how much paper has come off the roll, in px
            var spin = by / m;
            marks.forEach(function (q) {
                var a = q.a + spin, c = Math.cos(a);
                q.el.style.display = c > .04 ? '' : 'none';
                if (c > .04) q.el.setAttribute('transform', 'translate(0 ' + (m + (m - 1) * Math.sin(a)).toFixed(2) + ') scale(1 ' + c.toFixed(3) + ')');
            });
            curls.forEach(function (el, right) {
                // Always the same 90 points along the coil, so both of its tips glide round as it turns.
                var way = right ? -1 : 1, N = 90, one = [], two = [];
                var at = function (k) { var a = way * (k / N * Math.PI * 4.4 + spin), r = .94 - k / N * .8; return { x: (right ? W - 15 : 15) + 8.5 * r * Math.cos(a), y: m + (m - 3) * r * Math.sin(a) }; };
                for (k = 0; k <= N; k++) {
                    var p = at(k), p0 = at(k - .5), p1 = at(k + .5), dx = p1.x - p0.x, dy = p1.y - p0.y, n = Math.hypot(dx, dy);
                    var w = (.95 + .3 * wobble(k / 9, 6 + right)) * Math.sqrt(Math.min(1, (Math.min(k, N - k) + .3) / 5));
                    dx *= w / n; dy *= w / n;
                    one.push((p.x - dy).toFixed(2) + ' ' + (p.y + dx).toFixed(2));
                    two.unshift((p.x + dy).toFixed(2) + ' ' + (p.y - dx).toFixed(2));
                }
                el.setAttribute('d', 'M' + one.concat(two).join('L') + 'Z');
            });
        }
        turn(0);
        return turn;
    }

    /* Paints shared by everything above. */
    function palette() {
        var svg = make('svg', { width: 0, height: 0, 'aria-hidden': 'true', style: 'position:absolute' }, document.body), defs = make('defs', {}, svg);
        // All stem pieces use page coordinates. Paired stops keep the change
        // of ink exactly at the two edges of the purple vellum.
        ['#59372b', '#513225'].forEach(function (muted, i) {
            var g = make('linearGradient', { id: 'vine-dab-' + i, gradientUnits: 'userSpaceOnUse', x1: 0, x2: 0 }, defs);
            [BROWNS[i], muted, muted, BROWNS[i]].forEach(function (color, j) {
                make('stop', { offset: j < 2 ? 0 : 1, 'stop-color': color }, g);
            });
        });
        [['paint-green', 'paint-green', 96], ['paint-paper', 'paper-old', 640], ['paint-leather', 'leather-old', 300]].forEach(function (p) {
            make('image', { href: 'art/' + p[1] + '.webp', width: p[2], height: p[2] }, make('pattern', { id: p[0], width: p[2], height: p[2], patternUnits: 'userSpaceOnUse' }, defs));
        });
        [['fold-left', 1, 0, 0, 0, .55], ['fold-right', 0, 0, 1, 0, .55], ['under-roll', 0, 0, 0, 1, .6], ['over-roll', 0, 1, 0, 0, .5]].forEach(function (f) {
            var g = make('linearGradient', { id: f[0], x1: f[1], y1: f[2], x2: f[3], y2: f[4] }, defs);
            [[0, f[5]], [.3, f[5] * .42], [1, 0]].forEach(function (s) { make('stop', { offset: s[0], 'stop-color': '#4a240e', 'stop-opacity': s[1] }, g); });
        });
        document.documentElement.classList.add('handmade');
    }
    var last = '', turnRoll = function () {};
    function dress() {                             // draw the book and scroll to fit; skip it if nothing changed size
        var book = document.querySelector('.book'), text = document.querySelector('.scroll-text'), wide = innerWidth >= 900;
        var size = [wide, book.offsetWidth, book.offsetHeight, text.offsetWidth, text.offsetHeight].join();
        if (size === last) return;
        last = size;
        cover(book, wide);
        page(book.querySelector('.leaf-left'), true, wide);
        page(book.querySelector('.leaf-right'), false, wide);
        scrollSheet(text);
        roller(document.querySelector('.roller.top'), true);
        turnRoll = roller(document.querySelector('.roller.bottom'), false);
    }
    return { make: make, track: track, flourish: flourish, stem: stem, palette: palette, dress: dress, turnRoll: function (by) { turnRoll(by); }, STEP: STEP };
})();
