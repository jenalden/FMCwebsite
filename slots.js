// Fills each [data-slot] element with art/<slot>.(webp|png|jpg|jpeg) if that file exists.
// If none exists, the element shows a labeled placeholder (name, size, note).
(function () {
    var EXTENSIONS = ['webp', 'png', 'jpg', 'jpeg'];
    var isLocal = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);

    function tryLoad(slot, i, done) {
        if (i >= EXTENSIONS.length) return done(null);
        var url = 'art/' + slot + '.' + EXTENSIONS[i];
        var img = new Image();
        img.onload = function () { done(url); };
        img.onerror = function () { tryLoad(slot, i + 1, done); };
        img.src = url;
    }

    document.querySelectorAll('[data-slot]').forEach(function (el) {
        var slot = el.dataset.slot;
        el.classList.add('slot');

        var tag = document.createElement('span');
        tag.className = 'slot-tag';
        tag.innerHTML = '<b>' + slot + '</b><br>' + (el.dataset.size || '') +
            '<br><i>' + (el.dataset.note || '') + '</i>';
        el.appendChild(tag);

        tryLoad(slot, 0, function (url) {
            if (!url) return;
            el.classList.add('filled');
            el.style.backgroundImage = 'url("' + url + '")';
        });
    });

    // Staging-only controls.
    if (isLocal) {
        var banner = document.querySelector('.staging-banner');
        if (banner) banner.hidden = false;
        document.body.classList.add('show-placeholders');
        var toggle = document.getElementById('toggle-placeholders');
        if (toggle) toggle.addEventListener('change', function () {
            document.body.classList.toggle('show-placeholders', toggle.checked);
        });
    }
})();
