/* Lectures em Destaque (Página Principal)
   A fileira desliza sozinha com o dedo ou o trackpad (CSS). Aqui só as setas:
   aparecem quando há mais cards do que cabem e somem nas pontas. */
(function () {
    'use strict';

    var root = document.querySelector('.lecture-cards');
    if (!root) return;

    var track = root.querySelector('.lecture-cards__track');
    var prev = root.querySelector('[data-lcards-prev]');
    var next = root.querySelector('[data-lcards-next]');

    function update() {
        var max = track.scrollWidth - track.clientWidth;
        prev.hidden = next.hidden = max <= 1;
        prev.disabled = track.scrollLeft <= 1;
        next.disabled = track.scrollLeft >= max - 1;
    }

    function step(dir) {
        var card = track.querySelector('.lecture-cards__item');
        track.scrollBy({ left: dir * (card.offsetWidth + parseFloat(getComputedStyle(track).columnGap)) });
    }

    prev.addEventListener('click', function () { step(-1); });
    next.addEventListener('click', function () { step(1); });
    track.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    update();
})();
