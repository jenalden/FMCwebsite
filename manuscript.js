// Four small, independent parts: the calendar, the vine, scroll motion, and the drawing vellum.
// handmade.js does the actual drawing of the vine, and of the book and scroll.
// Without JavaScript the page still reads top to bottom, with every holy day listed.
(function () {
    'use strict';
    var page = document.querySelector('.page');
    var still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    var clamp = function (n, a, b) { return Math.max(a, Math.min(b, n)); };

    // Keep the ribbon in sync with the opening table of contents.
    (function bookmark() {
        var ribbon = document.querySelector('.bookmark');
        var menu = document.getElementById('quick-contents');
        if (!menu.showPopover) return;

        var links = Array.from(document.querySelectorAll('.contents a'), function (source) {
            var link = source.cloneNode(true);
            menu.insertBefore(link, menu.lastElementChild);
            return link;
        });
        menu.addEventListener('beforetoggle', function (event) {
            if (event.newState !== 'open') return;
            var current = links.filter(function (link) {
                return document.querySelector(link.hash).getBoundingClientRect().top <= innerHeight * .35;
            }).pop();
            links.forEach(function (link) {
                if (link === current) link.setAttribute('aria-current', 'location');
                else link.removeAttribute('aria-current');
            });
        });
        menu.addEventListener('click', function (event) {
            if (event.target.closest('a')) menu.hidePopover();
        });
        document.addEventListener('focusin', function (event) {
            if (!ribbon.contains(event.target) && menu.matches(':popover-open')) menu.hidePopover();
        });
        new IntersectionObserver(function (entries) {
            var opening = entries[entries.length - 1];
            ribbon.inert = opening.boundingClientRect.bottom > 0;
            if (ribbon.inert) menu.hidePopover();
        }).observe(document.querySelector('.opening'));
    })();

    /* ==================== CALENDAR ==================== */
    (function calendar() {
        var list = document.querySelector('.year-list');
        var days = Array.from(document.querySelectorAll('.holiday'));
        var compact = matchMedia('(max-width: 899px)');
        var now = new Date();
        // For testing on this computer only: http://localhost:8080/?today=2027-01-24
        var pretend = location.hostname === 'localhost' && /[?&]today=(\d+)-(\d+)-(\d+)/.exec(location.search);
        if (pretend) now = new Date(pretend[1], pretend[2] - 1, pretend[3]);
        now.setHours(0, 0, 0, 0);
        var active;

        // When a celebration falls in a given year. Without a set day, it lasts until the month ends.
        function occurrence(day, year) {
            var month = day.dataset.month - 1, sunday = Number(day.dataset.sunday);
            var on = (day.dataset.on || '').split('-').map(Number);
            var date = null;
            if (on[0] === year) date = new Date(year, on[1] - 1, on[2]);
            else if (sunday) date = new Date(year, month, 1 + (7 - new Date(year, month, 1).getDay()) % 7 + 7 * (sunday - 1));
            return {year: year, date: date, moved: on[0] === year && sunday > 0, start: date || new Date(year, month, 1), end: date || new Date(year, month + 1, 0)};
        }
        // Keep each celebration in place for two weeks after it ends, then show next year's.
        days.forEach(function (day) {
            var year = now.getFullYear() - 1, when, leaves;
            do {
                when = occurrence(day, year++);
                leaves = new Date(when.end);
                leaves.setDate(leaves.getDate() + 14);
            } while (leaves <= now);
            day.when = when;

            var line = day.querySelector('.when'), tag = line.querySelector('.tag');
            line.firstChild.data = when.start.toLocaleDateString('en-US', when.date
                ? {weekday: 'long', month: 'long', day: 'numeric', year: 'numeric'}
                : {month: 'long', year: 'numeric'}) + ' ';
            if (when.moved) tag.textContent = 'usually ' + tag.textContent;
            else if (when.date && !day.dataset.sunday) tag.remove();      // the day is set, so no "date TBD"
        });
        days.sort(function (a, b) { return a.when.start - b.when.start; });
        days.forEach(function (day) { day.parentNode.append(day); });

        var buttons = days.map(function (day) {
            var when = day.when;
            var button = document.createElement('button');
            var date = document.createElement('span');
            date.textContent = when.start.toLocaleDateString('en-US', when.date ? {month: 'short', day: 'numeric'} : {month: 'short'});
            if (when.year !== now.getFullYear()) {
                var year = document.createElement('small');
                year.textContent = ' ' + when.year;
                date.append(year);
            }
            button.type = 'button';
            button.id = 'day-' + new Date(2000, day.dataset.month - 1).toLocaleString('en-US', {month: 'long'}).toLowerCase();
            day.id = button.id + '-details';
            button.setAttribute('aria-controls', day.id);
            button.append(date, document.createTextNode(day.dataset.name));
            button.addEventListener('click', function () {
                var close = compact.matches && active === day;
                select(close ? null : day);
                history.replaceState(null, '', close ? '#holidays' : '#' + button.id);
                if (compact.matches) button.scrollIntoView({block: close ? 'nearest' : 'start', behavior: 'instant'});
            });
            return button;
        });

        function select(day) {
            if (active && active !== day) active.dispatchEvent(new Event('holidayclose'));
            active = day;
            days.forEach(function (entry, i) {
                entry.hidden = entry !== day;
                buttons[i].setAttribute('aria-expanded', entry === day);
            });
        }
        function layout() {
            list.hidden = compact.matches;
            buttons.forEach(function (button, i) {
                if (compact.matches) days[i].before(button);
                else list.append(button);
            });
            if (!active && !compact.matches) select(upcoming);
        }
        function linkedDay() {
            var index = buttons.findIndex(function (b) { return '#' + b.id === location.hash; });
            if (index < 0) return;
            select(days[index]);
            (compact.matches ? buttons[index] : list).scrollIntoView({behavior: 'instant'});
        }

        // A month without a confirmed day stays upcoming until the month ends.
        var upcoming = days.find(function (day) { return day.when.end >= now; }) || days[0];
        buttons[days.indexOf(upcoming)].classList.add('upcoming');
        select(compact.matches ? null : upcoming);
        layout();
        linkedDay();
        compact.addEventListener('change', layout);
        addEventListener('hashchange', linkedDay);
    })();

    /* ==================== THE VINE ==================== */
    var make = Hand.make;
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
        { f: 'flower-red-blue-spray', w: 167, h: 196, ax: .49, ay: .98, tilt: 0, size: .95 },
        { f: 'vine-red-lily', w: 173, h: 243, ax: .39, ay: .98, tilt: 8, size: 1.1 }
    ];
    var stems = [], buds = [], stemTip = 0, budTip = 0;      // everything on the vine, in the order it grows
    var line = [], total = 0, vaseY = 0, vine;              // the stem as points (each knows its length so far), and the brush that paints it

    // Painted leaves cut from the same artwork, lying on their side with the stalk at ax/ay.
    var LEAVES = [
        { f: 'leaf-1', w: 89, h: 52, ax: .135, ay: .462 },
        { f: 'leaf-4', w: 67, h: 32, ax: .119, ay: .625, size: 1.1 },
        { f: 'leaf-2', w: 123, h: 57, ax: .073, ay: .561, size: .82 },
        { f: 'leaf-5', w: 86, h: 35, ax: .081, ay: .657, size: 1.05 },
        { f: 'leaf-3', w: 148, h: 68, ax: .074, ay: .441, size: .74 },
        { f: 'leaf-1', w: 89, h: 52, ax: .135, ay: .462, size: .85 },
        { f: 'leaf-6', w: 107, h: 88, ax: .056, ay: .386, size: .9 }
    ];

    function growVine() {
        var P = page.getBoundingClientRect(), W = P.width, HGT = page.offsetHeight;
        var calendar = document.getElementById('holidays').getBoundingClientRect();
        document.querySelectorAll('[id^="vine-dab-"]').forEach(function (paint) {
            paint.setAttribute('y1', calendar.top - P.top + 10);
            paint.setAttribute('y2', calendar.bottom - P.top - 10);
        });
        var gutter = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--gutter'));
        var wide = gutter > 80, xL = gutter * .46, xR = W - gutter * .46, amp = wide ? 26 : 8;
        svg.textContent = '';
        stems = []; buds = []; stemTip = budTip = 0;

        // 1. The points it passes through. The first is the right edge of the painted mark, between two rays; the last is the mouth of the vase.
        var at = function (el, fx, fy) {
            var r = el.getBoundingClientRect();
            return { x: r.left - P.left + r.width * fx, y: r.top - P.top + r.height * fy };
        };
        var hand = document.getElementById('first-mark');
        var start = at(hand, .8, .212);
        var end = at(document.getElementById('last-vase'), .534, .52);
        var drop = wide ? 100 : 64;                // the last stretch falls straight into the vase
        // Loops for each crossing in turn: how far along (0-1), and how big. An empty one just meanders.
        var LOOPS = wide ? [[{ at: .56, size: 1 }], [{ at: .34, size: .8 }, { at: .62, size: 1.05 }], [], [{ at: .42, size: 1.05 }], [{ at: .6, size: .95 }], []]
                         : [[{ at: .55, size: 1 }], [{ at: .4, size: .9 }], [], [{ at: .6, size: 1.05 }], [{ at: .5, size: 1 }], []];
        var crossings = 0, zones = {};
        var pts = [start], flip = 1;
        var run = function (s, y0, y1) {          // wander down one side
            if (y1 - y0 < 90) { pts.push({ x: s === 'left' ? xL : xR, y: (y0 + y1) / 2, side: s }); return; }   // too short to wander
            var n = Math.max(1, Math.round((y1 - y0) / (wide ? 190 : 150)));
            for (var i = 0; i <= n; i++) { pts.push({ x: (s === 'left' ? xL : xR) + amp * flip, y: y0 + (y1 - y0) * i / n, side: s }); flip = -flip; }
        };
        // Extra vertical space borrowed from the margins before and after a
        // crossing. Keep the bends by the window labels and the quill tight.
        var sweeps = {
            forms: wide ? [56, 0] : [W < 360 ? 0 : 18, 0],
            narrative: wide ? [88, 42] : [34, 16],
            hearth: wide ? [0, 60] : [0, 12],
            holidays: wide ? [0, 130] : [0, 36],
            events: wide ? [128, 0] : [58, 0]
        };
        stops.forEach(function (el, i) {
            var r = el.getBoundingClientRect(), y0 = r.top - P.top, y1 = y0 + r.height;
            if (i === 0) y0 = Math.max(y0, start.y + (wide ? 190 : 120));
            if (el._from !== el._to) {
                var pad = Math.min(r.height * .12, 60);
                if (r.height > 500) {             // a tall opaque block: hug the side, dive behind, come out opposite
                    var mid = (y0 + y1) / 2, dip = wide ? 260 : 170;
                    run(el._from, y0 + pad, mid - dip); run(el._to, mid + dip, y1 - pad);
                } else {
                    var sweep = sweeps[el.previousElementSibling.id] || [0, 0];
                    pts.push({ x: el._from === 'left' ? xL : xR, y: y0, cross: LOOPS[crossings % LOOPS.length],
                        zone: ++crossings, lead: sweep[0], tail: sweep[1] });
                    pts.push({ x: el._to === 'left' ? xL : xR, y: y1 });
                }
            } else {
                if (i === stops.length - 1) y1 = end.y - drop - (wide ? 190 : 110);
                if (y1 - y0 > 90) run(el._to, y0 + 40, y1 - 40);
            }
        });
        pts.push({ x: end.x, y: end.y - drop }, end);
        vaseY = end.y;

        // Carry the side run into each bend without a last-second kink.
        pts.forEach(function (p, i) {
            if (!p.cross) return;
            var before = pts[i - 1], exit = pts[i + 1], after = pts[i + 2];
            before.x = p.x = (before.x + p.x) / 2;
            after.x = exit.x = (after.x + exit.x) / 2;
            p.lead = Math.min(p.lead, Math.max(0, before.y - pts[i - 2].y - 75));
            p.tail = Math.min(p.tail, Math.max(0, pts[i + 3].y - after.y - 75));
            before.y -= p.lead;
            p.y -= p.lead;
            exit.y += p.tail;
            after.y += p.tail;
        });

        // 2. Sample the path. A single wide, shallow cubic pinches at its ends.
        // Give the two turns their own radii and let the middle drift downhill.
        function crossing(a, b) {
            var span = Math.abs(b.x - a.x), dir = Math.sign(b.x - a.x);
            var rise = b.y - a.y, radius = Math.min((rise - a.lead - a.tail) * .37, span * .15);
            var firstY = radius * (a.zone % 2 ? .88 : 1.08) + a.lead;
            var lastY = radius * (a.zone % 3 ? 1.04 : .84) + a.tail;
            var first = Math.min(span * .33, firstY + a.lead * .55);
            var last = Math.min(span * .33, lastY + a.tail * .55);
            var middle = span - first - last, quarter = Math.PI / 2;
            var length = (first + last) * quarter + middle, count = Math.ceil(length / 4);
            var path = [];
            for (var j = 0; j <= count; j++) {
                var d = length * j / count, x, y;
                if (d < first * quarter) {
                    x = first * (1 - Math.cos(d / first));
                    y = firstY * Math.sin(d / first);
                } else if (length - d < last * quarter) {
                    var angle = (length - d) / last;
                    x = span - last * (1 - Math.cos(angle));
                    y = rise - lastY * Math.sin(angle);
                } else {
                    var t = (d - first * quarter) / middle;
                    x = first + t * middle;
                    y = firstY + (rise - firstY - lastY) * t * t * (3 - 2 * t);
                }
                path.push({ x: a.x + dir * x, y: a.y + y });
            }
            return path;
        }
        line = [];
        for (var i = 0; i < pts.length - 1; i++) {
            var a = pts[i], b = pts[i + 1], dy = b.y - a.y, h = dy * .5;
            var a2 = { x: a.x, y: a.y + h }, b2 = { x: b.x, y: b.y - h };
            if (i === 0) a2 = { x: a.x + (b.x - a.x) * 1.1, y: a.y + 4 };
            var steps = Math.max(6, Math.round(Math.hypot(b.x - a.x, dy) / 9));
            var plain = a.cross ? crossing(a, b) : [];
            for (var s = i ? 1 : 0; !a.cross && s <= steps; s++) {
                var t = s / steps, u = 1 - t;
                plain.push({
                    x: u * u * u * a.x + 3 * u * u * t * a2.x + 3 * u * t * t * b2.x + t * t * t * b.x,
                    y: u * u * u * a.y + 3 * u * u * t * a2.y + 3 * u * t * t * b2.y + t * t * t * b.y,
                    side: a.side && a.side === b.side ? a.side : null
                });
            }
            if (a.cross || i === pts.length - 3) {
                plain = Hand.flourish(plain, {
                    amp: (wide ? 17 : 8) * (a.cross ? 1 : .6), waves: a.cross ? (wide ? 2.5 : 1.5) : 1.5,
                    loops: a.cross || [], radius: wide ? 50 : 24, up: b.x > a.x ? -1 : 1
                });
                if (a.cross) {
                    zones[a.zone] = [a.y, b.y];
                    plain.forEach(function (p) { p.zone = a.zone; });
                }
            }
            line = line.concat(plain);
        }

        line = Hand.track(line);
        total = line[line.length - 1].len;
        line.forEach(function (p, i) {
            p.low = i ? Math.max(line[i - 1].low, p.y) : p.y;      // the lowest the vine has been so far
        });
        planPace();

        // 3. Lengths of stem, in layers of ink and paint like the artwork.
        // The vine is cut into short drawings stacked down the page: growing one leaf then only repaints
        // its own piece. As a single page-long drawing it made scrolling stutter on slower phones.
        vine = Hand.stem(line, total, wide ? 12.5 : 8.6);
        var SPAN = 20, TALL = 500, pieces = [];
        var addPiece = function (top, tall) {
            var sheet = make('svg', { width: W, height: tall, viewBox: '0 ' + top + ' ' + W + ' ' + tall, style: 'top:' + top + 'px' }, svg);
            return ({ stems: vine.layers.map(function (l) { return make('g', l, sheet); }), leaves: make('g', {}, sheet), blooms: make('g', {}, sheet), sheet: sheet, layers: function () {
                var first = this.leaves;
                return vine.layers.map(function (l) { return sheet.insertBefore(make('g', l), first); });
            } });
        };
        for (i = 0; i * TALL < HGT; i++) pieces.push(addPiece(i * TALL, TALL));
        // Each crossing gets a drawing of its own, so that where it loops the newer stem passes over the older.
        Object.keys(zones).forEach(function (z) { zones[z] = addPiece(Math.round(zones[z][0] - 120), Math.round(zones[z][1] - zones[z][0] + 240)); });
        var pieceAt = function (p) { return zones[p.zone] || pieces[clamp(Math.floor(p.y / TALL), 0, pieces.length - 1)]; };
        for (i = 0; i < line.length - 1; i = j) {
            var piece = pieceAt(line[i]);
            for (var j = i + 1; j < line.length - 1 && j < i + SPAN && line[j].zone === line[i].zone; j++);
            stems.push({ from: line[i].len, to: line[j].len, els: (line[i].zone ? piece.layers() : piece.stems).map(function (g) { return make('path', {}, g); }) });
        }

        // Is there room here, or is another turn of the vine in the way? (Only a loop comes back on itself.)
        var clear = function (n, x, y, r) {
            for (var m = Math.max(0, n - 130); m < Math.min(line.length, n + 130); m++) {
                if (Math.abs(m - n) > 11 && Math.hypot(line[m].x - x, line[m].y - y) < r) return false;
            }
            return true;
        };

        // Nothing may poke past the edge of the page, or out of the margin into the words: turn it just far enough to stay on, and if that isn't enough, shrink it.
        // mirror: a sprig is flipped left to right, a leaf top to bottom.
        var keepOn = function (p, turn, art, w, h, flipped, sprig) {
            var reach = gutter + (sprig ? 8 : -4), lo = p.side === 'right' ? W - reach : 5, hi = p.side === 'left' ? reach : W - 5;
            var inside = function (deg, k) {
                var c = Math.cos(deg * Math.PI / 180), s = Math.sin(deg * Math.PI / 180);
                return [[0, 0], [1, 0], [0, 1], [1, 1]].every(function (q) {
                    var x = (q[0] - art.ax) * w * k, y = (q[1] - art.ay) * h * k;
                    if (flipped) { if (sprig) x = -x; else y = -y; }
                    var at = p.x + x * c - y * s;
                    return at > lo && at < hi;
                });
            };
            for (var k = 1; k > .3; k -= .1) {
                for (var by = 0; by <= 66; by += 6) {
                    if (inside(turn + by, k)) return { turn: turn + by, size: k };
                    if (inside(turn - by, k)) return { turn: turn - by, size: k };
                }
            }
            return { turn: turn, size: .3 };
        };

        // Keep leaves and flowers clear of text, including the painted window labels.
        var words = [], range = document.createRange();
        page.querySelectorAll('h2, h3, p, li, .windows a').forEach(function (el) {
            range.selectNodeContents(el);
            Array.from(range.getClientRects()).forEach(function (r) {
                if (r.width > 1) words.push({ l: r.left - P.left - 5, r: r.right - P.left + 5, t: r.top - P.top, b: r.bottom - P.top });
            });
        });
        // Crossing flowers can reach into the moving illustrations above the gap.
        var crossingBounds = words.slice();
        page.querySelectorAll('.bit, .quill, .note img').forEach(function (el) {
            var r = el.getBoundingClientRect();
            var drift = el.dataset.move === 'drift' ? Math.abs(+el.dataset.k) * 1.6 : 0;
            crossingBounds.push({ l: r.left - P.left - 4, r: r.right - P.left + 4,
                t: r.top - P.top - drift, b: r.bottom - P.top + drift });
        });
        var onWords = function (p, turn, k, art, w, h, flipped, sprig) {
            var bounds = p.zone ? crossingBounds : words;
            var c = Math.cos(turn * Math.PI / 180), s = Math.sin(turn * Math.PI / 180), near = bounds.filter(function (r) { return r.b > p.y - 200 && r.t < p.y + 200; });
            // Allow for the space between samples on the taller crossing flowers.
            var pad = sprig && p.zone ? h * k / 8 : 0;
            return near.length > 0 && [0, .25, .5, .75, 1].some(function (u) {
                return [0, .25, .5, .75, 1].some(function (v) {
                    var x = (u - art.ax) * w * k, y = (v - art.ay) * h * k;
                    if (flipped) { if (sprig) x = -x; else y = -y; }
                    var X = p.x + x * c - y * s, Y = p.y + x * s + y * c;
                    return near.some(function (r) { return X > r.l - pad && X < r.r + pad && Y > r.t - pad && Y < r.b + pad; });
                });
            });
        };

        // 4. Leaves along the stem, and a flowering sprig now and then.
        var dist = 0, nextLeaf = 60, nextBloom = wide ? 560 : 260, out = 1, k = 0, bk = 0;
        for (i = 1; i < line.length - 2; i++) {
            var p = line[i], q = line[i + 1];
            dist += Math.hypot(p.x - line[i - 1].x, p.y - line[i - 1].y);
            var dir = Math.atan2(q.y - p.y, q.x - p.x) * 180 / Math.PI;       // 90 = straight down
            if (dist >= nextBloom && total - dist > 360 && !p.loop && (!p.zone || [.25, .5, .75, 1].every(function (h) { return clear(i, p.x, p.y - h * (wide ? 150 : 80), wide ? 62 : 50); }))) {
                // On a side run, stay nearly upright on phones and lean in from the page edge on wide screens.
                var sp = SPRIGS[bk++ % SPRIGS.length], open = !p.side && Math.abs(Math.cos(dir * Math.PI / 180)) > .45;
                var H = (wide ? 150 : open ? 92 : 58) * sp.size, w = H * sp.w / sp.h;
                var lean = open ? (Math.cos(dir * Math.PI / 180) > 0 ? -18 : 18) : (p.side === 'left' ? 1 : -1) * (wide ? (bk % 2 ? 14 : 24) : 3);
                var seatFor = function (l) { return keepOn(p, l < 0 ? l + sp.tilt : l - sp.tilt, sp, w, H, l < 0, true); };
                var fit = seatFor(lean), other = seatFor(-lean);
                if (other.size > fit.size) { fit = other; lean = -lean; }       // it fits better leaning the other way
                if (fit.size < .55) { nextBloom = dist + 50; continue; }        // too cramped to look like much; try a little further on
                while (fit.size > .5 && onWords(p, fit.turn, fit.size, sp, w, H, lean < 0, true)) fit.size -= .05;
                if (fit.size <= .5 && onWords(p, fit.turn, fit.size, sp, w, H, lean < 0, true)) { nextBloom = dist + 50; continue; }
                var g = make('g', { transform: 'translate(' + p.x + ' ' + p.y + ') rotate(' + fit.turn + ') scale(' + (lean < 0 ? -fit.size : fit.size) + ' ' + fit.size + ')' }, pieceAt(p).blooms);
                make('image', { href: 'art/' + sp.f + '.webp', x: -w * sp.ax, y: -H * sp.ay, width: w, height: H, 'class': 'bud' }, g);
                buds.push({ el: g.firstChild, len: p.len + 14 });
                nextBloom = dist + (wide ? 430 : 520); nextLeaf = Math.max(nextLeaf, dist + 50);
            } else if (dist >= nextLeaf && !p.loop && total - dist > drop + 45) {     // none beside the vase, where the faces are
                var lf = LEAVES[k % LEAVES.length], size = (wide ? .58 : p.side ? .36 : .46) * (lf.size || 1);
                if (p.zone) {                     // near a loop, turn the leaf outward, or leave it off
                    var fits = function (o) {
                        var a = (dir + o * 48) * Math.PI / 180, reach = lf.w * size;
                        return clear(i, p.x, p.y, 15) && [.5, 1].every(function (h) { return clear(i, p.x + Math.cos(a) * reach * h, p.y + Math.sin(a) * reach * h, wide ? 17 : 10); });
                    };
                    if (!fits(out)) out = -out;
                    if (!fits(out)) { nextLeaf = dist + 14; continue; }
                }
                var seat, tries = 0;
                do {                              // if it would lie on some words, try the other side of the stem, or leave it off
                    if (tries) out = -out;
                    seat = keepOn(p, dir + out * (38 + k * 29 % 22), lf, lf.w * size, lf.h * size, out < 0, false);
                } while (onWords(p, seat.turn, seat.size, lf, lf.w * size, lf.h * size, out < 0, false) && ++tries < 2);
                if (tries > 1 || (tries && p.zone && !fits(out))) { nextLeaf = dist + 14; continue; }
                size *= seat.size;
                var lg = make('g', { transform: 'translate(' + p.x + ' ' + p.y + ') rotate(' + seat.turn + ') scale(' + size + ' ' + size * out + ')' }, pieceAt(p).leaves);
                var leaf = make('image', { href: 'art/' + lf.f + '.webp', x: -lf.w * lf.ax, y: -lf.h * lf.ay, width: lf.w, height: lf.h, 'class': 'bud' }, lg);
                buds.push({ el: leaf, len: p.len + 14 });
                nextLeaf = dist + (wide ? 74 : 58) + (k * 37 % 30); out = -out; k++;
            }
        }
        svg.classList.add('settled');             // what has already grown stays put when the page is re-measured
        drawn = Math.max(0, wanted() - behind);
        draw();
        svg.getBoundingClientRect();
        requestAnimationFrame(function () { svg.classList.remove('settled'); });
    }

    /* How fast it grows. Following the scroll exactly would make the tip dash sideways at every crossing,
       where a lot of vine fits in very little height. So the length to show is averaged over most of a screen:
       the tip runs ahead (lower on screen) before a crossing, takes its time across, and catches up after. */
    var LEAD = .57, SPREAD = .39;                   // where the tip sits, and how far it may stray, in screen heights
    var pace = [], CELL = 8;                      // running sum of "vine length by this height", every CELL px
    var drawn = 0, behind = Infinity, deepest = 0, growing = false, lastTime = 0;

    function planPace() {
        var i = 0, sum = 0, cells = Math.ceil((vaseY + CELL) / CELL);
        pace = [0];
        for (var c = 0; c < cells; c++) {
            while (i < line.length - 1 && line[i + 1].low <= c * CELL) i++;
            sum += line[0].y > c * CELL ? 0 : line[i].len;
            pace.push(sum);
        }
    }
    function paceSum(y) {
        var c = y / CELL, last = pace.length - 1;
        if (c <= 0) return 0;
        if (c >= last) return pace[last] + (c - last) * total;
        var n = Math.floor(c);
        return pace[n] + (pace[n + 1] - pace[n]) * (c - n);
    }
    function lengthBy(y, spread) { return (paceSum(y + spread) - paceSum(y - spread)) * CELL / (2 * spread); }
    function wanted() {
        if (still) return total;
        // The vine keeps what it has grown; scrolling back up doesn't undo it.
        deepest = Math.max(deepest, scrollY);
        var vh = innerHeight, bottom = document.documentElement.scrollHeight - vh - 40;
        var y = deepest - pageTop + vh * LEAD;
        // Over the last screen and a half, ease ahead so it reaches the vase just before the page runs out.
        var short = Math.max(0, vaseY + vh * SPREAD + CELL * 2 - (bottom - pageTop + vh * LEAD));
        var t = clamp((deepest - bottom) / (vh * 1.5) + 1, 0, 1);
        return Math.min(total, lengthBy(y + short * t * t * (3 - 2 * t), vh * SPREAD));
    }
    function draw() {
        for (var i = stemTip; i < stems.length && stems[i].from < drawn; i++) {
            var s = stems[i], d = vine.draw(s.from, s.to, drawn);
            s.els.forEach(function (e, k) { e.setAttribute('d', d[k]); });
            if (i === stemTip && drawn >= s.to + vine.reach) stemTip++;       // finished; the rest are redrawn next time
        }
        while (budTip < buds.length && buds[budTip].len <= drawn) buds[budTip++].el.classList.add('on');
    }
    function grow(now) {
        var want = wanted(), dt = clamp(now - lastTime, 0, 50);
        lastTime = now;
        drawn = Math.max(drawn, Math.min(want, lengthBy(scrollY - pageTop - 80, CELL)));     // don't make anyone wait for vine they've scrolled past
        drawn += (want - drawn) * (1 - Math.exp(-dt / 90));       // glide, so wheel clicks don't show as jerks
        if (still || want - drawn < .3) drawn = Math.max(drawn, want);
        behind = Math.max(0, want - drawn);
        draw();
        growing = behind > 0;
        if (growing) requestAnimationFrame(grow);
    }
    function advance() {
        if (growing) return;
        growing = true; lastTime = performance.now();
        requestAnimationFrame(grow);
    }

    /* ==================== SCROLL MOTION ==================== */
    var movers = [], pageTop = 0;
    var book = document.querySelector('[data-open]'), scroll = document.querySelector('[data-unroll]');
    var roll = scroll.querySelector('.roller.bottom'), turned = -1;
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
        where.roll = roll.offsetHeight;
        where.start = where.scroll + roll.parentNode.offsetTop;       // where the bottom roll rests
        where.paper = roll.parentNode.offsetHeight - where.roll;      // how far the bottom roll has to travel
        where.gap = parseFloat(getComputedStyle(roll).bottom) || 0;
    }

    // Both gears turn from one angle, so they can't slip: 16 teeth drive 8, which goes twice as fast the other way.
    var gears = { el: document.querySelector('.gears'), scroll: 0, spun: 0 };
    function turnGears() {
        if (still) return;
        var a = gears.scroll + gears.spun;
        gears.el.children[0].style.rotate = (135 + a).toFixed(2) + 'deg';
        gears.el.children[1].style.rotate = (157.5 - 2 * a).toFixed(2) + 'deg';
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
                case 'mesh':    gears.scroll = -p * m.k; turnGears(); break;
                case 'roll':    s.translate = (-p * m.k).toFixed(1) + 'px 0'; s.rotate = (m.r - p * m.k * 1.9).toFixed(1) + 'deg'; break;
                case 'breathe': s.scale = (1.04 - Math.min(.16, Math.abs(p) * .2)).toFixed(3); break;
                case 'crawl':   s.translate = (-p * 90).toFixed(1) + 'px 0'; break;
                case 'walk':    s.translate = (-p * Math.max(innerWidth, 700) * .75).toFixed(1) + 'px ' + (-Math.abs(Math.sin(p * 26)) * 5).toFixed(1) + 'px'; break;
            }
        });
        // The book is already partway open, and moving, when it first comes into view.
        book.style.setProperty('--open', clamp((scrollY + vh * 1.35 - where.book) / (vh * .9), 0, 1).toFixed(3));
        // The bottom roll moves by itself (see .unroll in the CSS). Here we only turn it by as much paper as has come off.
        var down = clamp(scrollY + vh - where.gap - where.roll - where.start, 0, where.paper);
        if (down !== turned) { turned = down; Hand.turnRoll(down); }
    }
    var ticking = false;
    function tick() { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }

    function relayout() {
        Hand.dress();
        turned = -1;
        measure();
        growVine();
        frame();
    }
    addEventListener('scroll', tick, { passive: true });
    Hand.palette();
    relayout();

    // Match height changes (especially mobile disclosures) before paint.
    // Only debounce continuous horizontal resizing of the browser window.
    var pending, width = page.offsetWidth, height = page.offsetHeight;
    new ResizeObserver(function () {
        if (page.offsetWidth === width && page.offsetHeight === height) return;
        clearTimeout(pending);
        if (page.offsetWidth !== width) pending = setTimeout(relayout, 120);
        else relayout();
        width = page.offsetWidth;
        height = page.offsetHeight;
    }).observe(page);

    /* ==================== THE WALKERS ==================== */
    // Press one and it hops: a little crouch, up, and a soft landing.
    document.querySelectorAll('.walkers img').forEach(function (el) {
        var hop = null;
        el.addEventListener('click', function () {
            if (still || (hop && hop.playState === 'running')) return;
            hop = el.animate([
                { transform: 'none', easing: 'ease-out' },
                { transform: 'scale(1.06, .9)', offset: .16, easing: 'cubic-bezier(.2, .7, .4, 1)' },
                { transform: 'translateY(-20%) scale(.97, 1.04) rotate(2deg)', offset: .46, easing: 'cubic-bezier(.6, 0, .8, .4)' },
                { transform: 'translateY(0) scale(.98, 1.03)', offset: .7, easing: 'ease-out' },
                { transform: 'scale(1.05, .93)', offset: .8, easing: 'ease-in-out' },
                { transform: 'scale(.99, 1.015)', offset: .91, easing: 'ease-in-out' },
                { transform: 'none' }
            ], { duration: 680 });
        });
    });

    /* ==================== THE INSTRUMENTS ==================== */
    // Each illustration has its own playback and dance, including the festival rabbit.
    (function instruments() {
        var bits = document.querySelector('#narrative .bits');
        bits.removeAttribute('aria-hidden');
        [
            { art: 'misc-lyre', name: 'Pluck the lyre', file: 'lyre-', count: 8 },              // the next chord of Pachelbel's Canon each press
            { art: 'large-guitar', name: 'Strum the guitar', file: 'guitar-', count: 8 },      // the next chord each press
            { art: 'character-rabbit-trumpeter', name: 'Hear the rabbit’s horn', file: 'horn-', count: 3, jig: true }
        ].forEach(function (it) {
            document.querySelectorAll('#narrative .bits img, .holiday-pic').forEach(function (el) {
                if (el.getAttribute('src') === 'art/' + it.art + '.webp') wireInstrument(el, it);
            });
        });
        function wireInstrument(el, it) {
            var sounds = [], turn = 0, live = null;
            var load = function (n) {
                if (!sounds[n]) { sounds[n] = new Audio('audio/' + it.file + (n + 1) + '.mp3'); sounds[n].preload = 'auto'; }
                return sounds[n];
            };
            var ahead = function () { for (var n = 0; n < Math.min(4, it.count - 1); n++) load((turn + n) % it.count); };     // ready for quick pressing
            var hush = function (a, ms) {         // fade out rather than cut off
                var from = a.volume, t0 = performance.now();
                a.fading = true;
                (function step(now) {
                    if (!a.fading) return;
                    var v = 1 - (now - t0) / ms;
                    if (v > 0) { a.volume = Math.min(1, from * v); requestAnimationFrame(step); } else { a.pause(); a.fading = false; }
                })(t0);
            };
            // While it sounds: strings shiver and settle, and the rabbit bobs from foot to foot.
            var moving = null, dance = function () {
                if (moving) moving.cancel();
                if (still) return;
                if (it.jig) {
                    var step = function (deg) { return [{ transform: 'rotate(' + deg + 'deg)', easing: 'ease-out' }, { transform: 'translateY(-4%) rotate(0deg) scale(.985, 1.02)', easing: 'ease-in' }]; };
                    var hops = step(0).concat(step(5), step(-5), step(5), step(-5), step(5), step(-3), [{ transform: 'none' }]);
                    moving = el.animate(hops, { duration: 2900 });
                } else {
                    var sway = [];
                    for (var k = 0; k <= 48; k++) sway.push({ transform: 'rotate(' + (3.2 * Math.exp(-k / 14) * Math.sin(k / 48 * Math.PI * 12)).toFixed(2) + 'deg)' });
                    moving = el.animate(sway, { duration: 1700 });
                }
            };
            var play = function () {
                if (live && !live.paused) hush(live, 260);
                live = load(turn);
                turn = (turn + 1) % it.count;
                ahead();
                live.fading = false; live.volume = 1; live.currentTime = 0;
                live.play().catch(function () {});
                dance();
            };
            el.classList.add('plays');
            el.alt = it.name; el.tabIndex = 0; el.setAttribute('role', 'button');
            el.addEventListener('click', play);
            el.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (!e.repeat) play(); } });
            var holiday = el.closest('.holiday');
            if (holiday) holiday.addEventListener('holidayclose', function () {
                if (live && !live.paused) hush(live, 260);
                if (moving) moving.cancel();
            });
            new IntersectionObserver(function (seen) {
                if (seen[0].isIntersecting) ahead();
                else if (live && !live.paused) hush(live, 1200);       // scrolled away: let it fade
            }, { rootMargin: '150px' }).observe(el);
        }
    })();

    /* ==================== THE GEARS ==================== */
    // Press them for a good spin that winds down. Press again for more.
    (function spinGears() {
        var el = gears.el, PUSH = 820, FASTEST = 1500, speed = 0, last = 0, going = false;     // degrees a second
        function step(now) {
            var dt = Math.min(.05, (now - last) / 1000);
            last = now;
            gears.spun += speed * dt;
            speed -= (speed / 1.1 + 25) * dt;      // air and rubbing
            turnGears();
            if (speed > 0) requestAnimationFrame(step); else { speed = 0; going = false; gears.spun %= 360; }
        }
        function push() {
            if (still) return;
            speed = Math.min(FASTEST, speed + PUSH);
            if (!going) { going = true; last = performance.now(); requestAnimationFrame(step); }
        }
        el.parentNode.removeAttribute('aria-hidden');
        el.classList.add('plays');
        el.tabIndex = 0; el.setAttribute('role', 'button'); el.setAttribute('aria-label', 'Spin the gears');
        el.addEventListener('click', push);
        el.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (!e.repeat) push(); } });
    })();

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
